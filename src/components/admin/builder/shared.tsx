"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

/** The Control Room's own field styles, so the builder reads like the rest. */
export const label = "typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]";
export const input =
  "typewriter mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[14px] text-[var(--th-ink)] focus:border-[var(--th-danger)] focus:outline-none";
export const area =
  "dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none";
export const select =
  "typewriter mt-1 w-full border border-[var(--th-brass)]/70 bg-[var(--th-field)] px-2 py-1.5 text-[12px] text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none";

export type ModuleId = "files" | "locks" | "devices" | "scenes";

/** One thing in a case, from story_items (schema-v65). */
export type Item = { id: string; module_id: ModuleId; kind: string; title: string; sort_order: number };

export type Slide = {
  id: string;
  storyline_id: string;
  sort_order: number;
  title: string;
  narration: string | null;
  trigger_kind: "start" | "ready" | "lock_solved" | "elapsed" | "accusation_revealed";
  trigger_minutes: number | null;
  trigger_lock_id: string | null;
  opens_accusation: boolean;
  advances_interview_round: boolean;
  grants_interviews: number | null;
};

export type Request = {
  id: string;
  storyline_id: string;
  label: string;
  is_granted: boolean;
  response: string | null;
  available_from_beat_id: string | null;
  requires_request_id: string | null;
  interview_folder_id: string | null;
  counts_as: string | null;
  sort_order: number;
};

export type Person = { id: string; name: string; is_suspect: boolean };

export const MODULE_NAMES: Record<ModuleId, string> = {
  files: "FILES",
  locks: "LOCKS",
  devices: "DEVICES",
  scenes: "SCENES",
};

/**
 * Everything the builder's sections read about one case, loaded together and
 * read again after any section saves.
 */
export function useStory(storyId: string) {
  const [items, setItems] = useState<Item[]>([]);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    if (!storyId) return;
    const [i, s, r, p] = await Promise.all([
      supabase.from("story_items").select("id, module_id, kind, title, sort_order").eq("story_id", storyId).order("sort_order"),
      supabase.from("storyline_beats").select("*").eq("storyline_id", storyId).order("sort_order"),
      supabase.from("storyline_requests").select("*").eq("storyline_id", storyId).order("sort_order"),
      supabase.from("characters").select("id, name, is_suspect").eq("story_id", storyId).order("sort_order"),
    ]);
    const failure = i.error ?? s.error ?? r.error ?? p.error;
    setError(failure ? failure.message : null);
    setItems((i.data ?? []) as Item[]);
    setSlides((s.data ?? []) as Slide[]);
    setRequests((r.data ?? []) as Request[]);
    setPeople((p.data ?? []) as Person[]);
    setLoaded(true);
  }, [storyId]);

  useEffect(() => {
    void Promise.resolve().then(reload);
  }, [reload]);

  return { items, slides, requests, people, error, loaded, reload };
}

/** A red box with what went wrong, as every Control Room tab shows it. */
export function Problem({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p className="mb-4 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 font-mono text-[12px] text-[var(--th-err)]">
      {text}
    </p>
  );
}

/**
 * Tick the things one slide or one request hands out. Each tick saves at
 * once, to the table that kind of thing is released through.
 */
export function ItemTicks({
  items,
  chosen,
  onToggle,
  modules = ["files", "locks", "devices", "scenes"],
}: {
  items: Item[];
  chosen: Set<string>;
  onToggle: (item: Item, on: boolean) => void;
  modules?: ModuleId[];
}) {
  return (
    <div className="mt-2 grid gap-3 sm:grid-cols-2">
      {modules.map((m) => {
        const list = items.filter((i) => i.module_id === m);
        if (!list.length) return null;
        return (
          <div key={m}>
            <p className={label}>{MODULE_NAMES[m]}</p>
            {list.map((i) => (
              <label key={i.id} className="mt-1 flex items-center gap-2 text-[13px] text-[var(--th-ink)]">
                <input type="checkbox" checked={chosen.has(i.id)} onChange={(e) => onToggle(i, e.target.checked)} />
                {i.title}
              </label>
            ))}
          </div>
        );
      })}
    </div>
  );
}
