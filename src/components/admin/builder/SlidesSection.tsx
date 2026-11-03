"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { area, input, ItemTicks, label, Problem, select, type Item, type ModuleId, type Slide } from "./shared";

/** Where each kind of thing a slide hands out is written. */
const RELEASE: Record<ModuleId, { table: string; column: string }> = {
  files: { table: "beat_folder_releases", column: "folder_id" },
  locks: { table: "beat_lock_releases", column: "lock_id" },
  devices: { table: "beat_device_releases", column: "device_id" },
  scenes: { table: "beat_plan_releases", column: "floor_plan_id" },
};

const WHEN: { value: Slide["trigger_kind"]; text: string }[] = [
  { value: "start", text: "When the room starts" },
  { value: "ready", text: "When everyone presses READY" },
  { value: "lock_solved", text: "When a lock is opened" },
  { value: "elapsed", text: "After a number of minutes" },
  { value: "accusation_revealed", text: "When the accusations are revealed" },
];

/**
 * The slides of a case, in order, and what each one hands out. Saving a
 * slide or ticking a release remakes the case's rules at once
 * (rules_from_story, schema-v68), so a room playing it sees the change on
 * its next step.
 */
export default function SlidesSection({
  storyId,
  slides,
  items,
  reload,
}: {
  storyId: string;
  slides: Slide[];
  items: Item[];
  reload: () => Promise<void>;
}) {
  const [drafts, setDrafts] = useState<Record<string, Slide>>({});
  const [given, setGiven] = useState<Record<string, Set<string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const locks = items.filter((i) => i.module_id === "locks");

  const loadGiven = useCallback(async () => {
    const ids = slides.map((s) => s.id);
    if (!ids.length) return setGiven({});
    const results = await Promise.all(
      (Object.keys(RELEASE) as ModuleId[]).map((m) =>
        supabase.from(RELEASE[m].table).select(`beat_id, ${RELEASE[m].column}`).in("beat_id", ids),
      ),
    );
    const next: Record<string, Set<string>> = {};
    (Object.keys(RELEASE) as ModuleId[]).forEach((m, n) => {
      for (const row of (results[n].data ?? []) as unknown as Record<string, string>[]) {
        (next[row.beat_id] ??= new Set()).add(row[RELEASE[m].column]);
      }
    });
    setGiven(next);
  }, [slides]);

  useEffect(() => {
    void Promise.resolve().then(loadGiven);
  }, [loadGiven]);

  const draft = (s: Slide) => drafts[s.id] ?? s;
  const edit = (s: Slide, patch: Partial<Slide>) =>
    setDrafts((d) => ({ ...d, [s.id]: { ...draft(s), ...patch } }));

  async function save(s: Slide) {
    const d = draft(s);
    setBusy(s.id);
    const { error: e } = await supabase
      .from("storyline_beats")
      .update({
        title: d.title,
        narration: d.narration,
        sort_order: d.sort_order,
        trigger_kind: d.trigger_kind,
        trigger_minutes: d.trigger_kind === "elapsed" ? d.trigger_minutes ?? 0 : null,
        trigger_lock_id: d.trigger_kind === "lock_solved" ? d.trigger_lock_id : null,
        opens_accusation: d.opens_accusation,
        advances_interview_round: d.advances_interview_round,
        grants_interviews: d.advances_interview_round ? d.grants_interviews : null,
      })
      .eq("id", s.id);
    setError(e ? e.message : null);
    setBusy(null);
    if (!e) {
      setDrafts((all) => {
        const rest = { ...all };
        delete rest[s.id];
        return rest;
      });
      await reload();
    }
  }

  async function add() {
    const next = (slides.at(-1)?.sort_order ?? 0) + 1;
    const { error: e } = await supabase.from("storyline_beats").insert({
      storyline_id: storyId,
      sort_order: next,
      title: "New slide",
      trigger_kind: slides.length ? "ready" : "start",
    });
    setError(e ? e.message : null);
    await reload();
  }

  async function remove(s: Slide) {
    if (!window.confirm(`Delete slide ${s.sort_order}, "${s.title}"? Rooms that have seen it keep nothing it gave them.`)) return;
    const { error: e } = await supabase.from("storyline_beats").delete().eq("id", s.id);
    setError(e ? e.message : null);
    await reload();
  }

  async function toggle(s: Slide, item: Item, on: boolean) {
    const { table, column } = RELEASE[item.module_id];
    const { error: e } = on
      ? await supabase.from(table).insert({ beat_id: s.id, [column]: item.id })
      : await supabase.from(table).delete().eq("beat_id", s.id).eq(column, item.id);
    setError(e ? e.message : null);
    await loadGiven();
  }

  return (
    <div>
      <Problem text={error} />
      <div className="grid gap-4">
        {slides.map((s) => {
          const d = draft(s);
          const changed = drafts[s.id] !== undefined;
          return (
            <article key={s.id} className="paper grain p-5">
              <div className="relative z-10">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-16">
                    <p className={label}>NO.</p>
                    <input type="number" className={input} value={d.sort_order}
                      onChange={(e) => edit(s, { sort_order: Number(e.target.value) })} />
                  </div>
                  <div className="min-w-[12rem] flex-1">
                    <p className={label}>TITLE</p>
                    <input className={input} value={d.title} onChange={(e) => edit(s, { title: e.target.value })} />
                  </div>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => void remove(s)}>DELETE</button>
                </div>

                <p className={`${label} mt-4`}>WHAT IT SAYS</p>
                <textarea rows={4} className={area} value={d.narration ?? ""}
                  onChange={(e) => edit(s, { narration: e.target.value })} />

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className={label}>IT SHOWS</p>
                    <select className={select} value={d.trigger_kind}
                      onChange={(e) => edit(s, { trigger_kind: e.target.value as Slide["trigger_kind"] })}>
                      {WHEN.map((w) => <option key={w.value} value={w.value}>{w.text}</option>)}
                    </select>
                  </div>
                  {d.trigger_kind === "lock_solved" && (
                    <div>
                      <p className={label}>WHICH LOCK</p>
                      <select className={select} value={d.trigger_lock_id ?? ""}
                        onChange={(e) => edit(s, { trigger_lock_id: e.target.value || null })}>
                        <option value="">Choose a lock</option>
                        {locks.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                      </select>
                    </div>
                  )}
                  {d.trigger_kind === "elapsed" && (
                    <div>
                      <p className={label}>MINUTES AFTER THE START</p>
                      <input type="number" min={0} className={input} value={d.trigger_minutes ?? 0}
                        onChange={(e) => edit(s, { trigger_minutes: Number(e.target.value) })} />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-5 text-[13px] text-[var(--th-ink)]">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={d.opens_accusation}
                      onChange={(e) => edit(s, { opens_accusation: e.target.checked })} />
                    Opens the accusation
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={d.advances_interview_round}
                      onChange={(e) => edit(s, { advances_interview_round: e.target.checked })} />
                    Starts the next interview round
                  </label>
                  {d.advances_interview_round && (
                    <label className="flex items-center gap-2">
                      Interviews in it
                      <input type="number" min={0} className="w-16 border-b border-[var(--th-label)]/70 bg-transparent"
                        value={d.grants_interviews ?? ""}
                        onChange={(e) => edit(s, { grants_interviews: e.target.value === "" ? null : Number(e.target.value) })} />
                    </label>
                  )}
                </div>

                <p className={`${label} mt-4`}>IT HANDS OUT</p>
                <ItemTicks items={items} chosen={given[s.id] ?? new Set()} onToggle={(i, on) => void toggle(s, i, on)} />

                {changed && (
                  <div className="mt-4 flex gap-2">
                    <button type="button" className="btn btn-go btn-sm" disabled={busy === s.id} onClick={() => void save(s)}>
                      {busy === s.id ? "SAVING" : "SAVE"}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm"
                      onClick={() => setDrafts((all) => { const rest = { ...all }; delete rest[s.id]; return rest; })}>
                      UNDO
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <button type="button" className="btn btn-primary mt-4" onClick={() => void add()}>ADD A SLIDE</button>
    </div>
  );
}
