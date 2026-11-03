"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import {
  area, input, ItemTicks, label, Problem, select,
  type Item, type ModuleId, type Person, type Request, type Slide,
} from "./shared";

/** A request can hand out files, locks and devices; not scenes. */
const RELEASE: Partial<Record<ModuleId, { table: string; column: string }>> = {
  files: { table: "request_folder_releases", column: "folder_id" },
  locks: { table: "request_lock_releases", column: "lock_id" },
  devices: { table: "request_device_releases", column: "device_id" },
};
const KINDS = Object.keys(RELEASE) as ModuleId[];

/**
 * What a team can ask the request desk for: when it becomes askable, whether
 * it is granted, what the answer says, and what it hands out. An interview
 * request puts a person in the interview room instead.
 */
export default function RequestsSection({
  storyId,
  requests,
  slides,
  items,
  people,
  reload,
}: {
  storyId: string;
  requests: Request[];
  slides: Slide[];
  items: Item[];
  people: Person[];
  reload: () => Promise<void>;
}) {
  const [drafts, setDrafts] = useState<Record<string, Request>>({});
  const [given, setGiven] = useState<Record<string, Set<string>>>({});
  const [error, setError] = useState<string | null>(null);

  const loadGiven = useCallback(async () => {
    const ids = requests.map((r) => r.id);
    if (!ids.length) return setGiven({});
    const results = await Promise.all(
      KINDS.map((m) => supabase.from(RELEASE[m]!.table).select(`request_id, ${RELEASE[m]!.column}`).in("request_id", ids)),
    );
    const next: Record<string, Set<string>> = {};
    KINDS.forEach((m, n) => {
      for (const row of (results[n].data ?? []) as unknown as Record<string, string>[]) {
        (next[row.request_id] ??= new Set()).add(row[RELEASE[m]!.column]);
      }
    });
    setGiven(next);
  }, [requests]);

  useEffect(() => {
    void Promise.resolve().then(loadGiven);
  }, [loadGiven]);

  const draft = (r: Request) => drafts[r.id] ?? r;
  const edit = (r: Request, patch: Partial<Request>) =>
    setDrafts((d) => ({ ...d, [r.id]: { ...draft(r), ...patch } }));

  async function save(r: Request) {
    const d = draft(r);
    const { error: e } = await supabase.from("storyline_requests").update({
      label: d.label,
      is_granted: d.is_granted,
      response: d.response,
      available_from_beat_id: d.available_from_beat_id,
      requires_request_id: d.requires_request_id,
      interview_folder_id: d.interview_folder_id,
      counts_as: d.counts_as,
      sort_order: d.sort_order,
    }).eq("id", r.id);
    setError(e ? e.message : null);
    if (!e) {
      setDrafts((all) => { const rest = { ...all }; delete rest[r.id]; return rest; });
      await reload();
    }
  }

  async function add() {
    const { error: e } = await supabase.from("storyline_requests").insert({
      storyline_id: storyId,
      label: "New request",
      is_granted: true,
      sort_order: (requests.at(-1)?.sort_order ?? 0) + 1,
    });
    setError(e ? e.message : null);
    await reload();
  }

  async function remove(r: Request) {
    if (!window.confirm(`Delete the request "${r.label}"?`)) return;
    const { error: e } = await supabase.from("storyline_requests").delete().eq("id", r.id);
    setError(e ? e.message : null);
    await reload();
  }

  async function toggle(r: Request, item: Item, on: boolean) {
    const target = RELEASE[item.module_id];
    if (!target) return;
    const { error: e } = on
      ? await supabase.from(target.table).insert({ request_id: r.id, [target.column]: item.id })
      : await supabase.from(target.table).delete().eq("request_id", r.id).eq(target.column, item.id);
    setError(e ? e.message : null);
    await loadGiven();
  }

  return (
    <div>
      <Problem text={error} />
      <div className="grid gap-4 xl:grid-cols-2">
        {requests.map((r) => {
          const d = draft(r);
          return (
            <article key={r.id} className="paper grain p-5">
              <div className="relative z-10">
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <p className={label}>WHAT THEY ASK FOR</p>
                    <input className={input} value={d.label} onChange={(e) => edit(r, { label: e.target.value })} />
                  </div>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => void remove(r)}>DELETE</button>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className={label}>ASKABLE FROM</p>
                    <select className={select} value={d.available_from_beat_id ?? ""}
                      onChange={(e) => edit(r, { available_from_beat_id: e.target.value || null })}>
                      <option value="">The start</option>
                      {slides.map((s) => <option key={s.id} value={s.id}>Slide {s.sort_order}: {s.title}</option>)}
                    </select>
                  </div>
                  <div>
                    <p className={label}>ONLY AFTER</p>
                    <select className={select} value={d.requires_request_id ?? ""}
                      onChange={(e) => edit(r, { requires_request_id: e.target.value || null })}>
                      <option value="">Nothing else</option>
                      {requests.filter((o) => o.id !== r.id).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <p className={label}>AN INTERVIEW WITH</p>
                    <select className={select} value={d.interview_folder_id ?? ""}
                      onChange={(e) => edit(r, { interview_folder_id: e.target.value || null })}>
                      <option value="">Nobody: it is a file or a search</option>
                      {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <label className="mt-5 flex items-center gap-2 text-[13px] text-[var(--th-ink)]">
                    <input type="checkbox" checked={d.is_granted} onChange={(e) => edit(r, { is_granted: e.target.checked })} />
                    Granted
                  </label>
                </div>

                <p className={`${label} mt-3`}>THE ANSWER</p>
                <textarea rows={3} className={area} value={d.response ?? ""}
                  onChange={(e) => edit(r, { response: e.target.value })} />

                {!d.interview_folder_id && (
                  <>
                    <p className={`${label} mt-3`}>IT HANDS OUT</p>
                    <ItemTicks items={items} modules={KINDS} chosen={given[r.id] ?? new Set()}
                      onToggle={(i, on) => void toggle(r, i, on)} />
                  </>
                )}

                {drafts[r.id] && (
                  <button type="button" className="btn btn-go btn-sm mt-4" onClick={() => void save(r)}>SAVE</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <button type="button" className="btn btn-primary mt-4" onClick={() => void add()}>ADD A REQUEST</button>
    </div>
  );
}
