"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { area, input, label, Problem, select } from "@/components/admin/builder/shared";

type Timeline = {
  id: string; storyline_id: string; title: string; prompt: string | null;
  max_attempts: number; tolerance: number; shuffle: boolean; show_times: boolean;
  success_text: string | null; failure_text: string | null; sort_order: number;
};
type Moment = { id: string; timeline_id: string; label: string; time_label: string | null; rank: number; image_url: string | null };

/**
 * The TIMELINES tab: a case's timelines, and their moments in their true
 * order (schema-v74). Hand a timeline out from a slide, a request or a rule
 * in the BUILDER, like anything else.
 */
export default function TimelineEditor() {
  const [stories, setStories] = useState<{ id: string; title: string }[]>([]);
  const [storyId, setStoryId] = useState("");
  const [timelines, setTimelines] = useState<Timeline[]>([]);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase.from("storylines").select("id, title").order("sort_order").then(({ data }) => {
      const rows = (data ?? []) as { id: string; title: string }[];
      setStories(rows);
      setStoryId((cur) => cur || rows[0]?.id || "");
    });
  }, []);

  const load = useCallback(async () => {
    if (!storyId) return;
    const t = await supabase.from("timelines").select("*").eq("storyline_id", storyId).order("sort_order");
    const rows = (t.data ?? []) as Timeline[];
    const m = rows.length
      ? await supabase.from("timeline_events").select("*").in("timeline_id", rows.map((r) => r.id)).order("rank")
      : { data: [], error: null };
    setError(t.error?.message ?? m.error?.message ?? null);
    setTimelines(rows);
    setMoments((m.data ?? []) as Moment[]);
  }, [storyId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function saveTimeline(t: Timeline, patch: Partial<Timeline>) {
    setTimelines((all) => all.map((x) => (x.id === t.id ? { ...x, ...patch } : x)));
    const { error: e } = await supabase.from("timelines").update(patch).eq("id", t.id);
    if (e) setError(e.message);
  }
  async function saveMoment(m: Moment, patch: Partial<Moment>) {
    setMoments((all) => all.map((x) => (x.id === m.id ? { ...x, ...patch } : x)));
    const { error: e } = await supabase.from("timeline_events").update(patch).eq("id", m.id);
    if (e) setError(e.message);
  }
  async function addTimeline() {
    const { error: e } = await supabase.from("timelines").insert({ storyline_id: storyId, title: "New timeline", sort_order: timelines.length });
    if (e) setError(e.message);
    await load();
  }
  async function addMoment(t: Timeline) {
    const mine = moments.filter((m) => m.timeline_id === t.id);
    const { error: e } = await supabase.from("timeline_events").insert({
      timeline_id: t.id, label: "New moment", rank: (mine.at(-1)?.rank ?? 0) + 1,
    });
    if (e) setError(e.message);
    await load();
  }
  async function remove(table: "timelines" | "timeline_events", id: string, what: string) {
    if (!window.confirm(`Delete ${what}?`)) return;
    const { error: e } = await supabase.from(table).delete().eq("id", id);
    if (e) setError(e.message);
    await load();
  }

  return (
    <div className="mt-6">
      <Problem text={error} />
      <div className="max-w-xs">
        <p className={label}>CASE</p>
        <select className={select} value={storyId} onChange={(e) => setStoryId(e.target.value)}>
          {stories.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </div>

      <div className="mt-5 grid gap-4">
        {timelines.map((t) => (
          <article key={t.id} className="paper grain p-5">
            <div className="relative z-10 grid gap-3">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <p className={label}>TITLE</p>
                  <input className={input} value={t.title} onChange={(e) => void saveTimeline(t, { title: e.target.value })} />
                </div>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => void remove("timelines", t.id, `the timeline "${t.title}"`)}>DELETE</button>
              </div>
              <div>
                <p className={label}>WHAT THE TEAM IS TOLD</p>
                <textarea rows={2} className={area} value={t.prompt ?? ""} onChange={(e) => void saveTimeline(t, { prompt: e.target.value })} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-[13px] text-[var(--th-ink)]">Tries for the team
                  <input type="number" min={1} className={input} value={t.max_attempts}
                    onChange={(e) => void saveTimeline(t, { max_attempts: Math.max(1, Number(e.target.value)) })} />
                </label>
                <label className="text-[13px] text-[var(--th-ink)]">Moments allowed out of place
                  <input type="number" min={0} className={input} value={t.tolerance}
                    onChange={(e) => void saveTimeline(t, { tolerance: Math.max(0, Number(e.target.value)) })} />
                </label>
              </div>
              <div className="flex flex-wrap gap-5 text-[13px] text-[var(--th-ink)]">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={t.shuffle} onChange={(e) => void saveTimeline(t, { shuffle: e.target.checked })} />
                  Shuffle the moments
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={t.show_times} onChange={(e) => void saveTimeline(t, { show_times: e.target.checked })} />
                  Show each moment&apos;s time
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className={label}>WHEN THEY GET IT RIGHT</p>
                  <textarea rows={2} className={area} value={t.success_text ?? ""} onChange={(e) => void saveTimeline(t, { success_text: e.target.value })} />
                </div>
                <div>
                  <p className={label}>WHEN THE TRIES RUN OUT</p>
                  <textarea rows={2} className={area} value={t.failure_text ?? ""} onChange={(e) => void saveTimeline(t, { failure_text: e.target.value })} />
                </div>
              </div>

              <p className={label}>THE MOMENTS, IN THE ORDER THEY HAPPENED</p>
              {moments.filter((m) => m.timeline_id === t.id).map((m) => (
                <div key={m.id} className="grid items-end gap-2 sm:grid-cols-[4rem_2fr_1fr_auto]">
                  <label className="text-[12px] text-[var(--th-ink)]">Order
                    <input type="number" className={input} value={m.rank} onChange={(e) => void saveMoment(m, { rank: Number(e.target.value) })} />
                  </label>
                  <input className={input} value={m.label} onChange={(e) => void saveMoment(m, { label: e.target.value })} />
                  <input className={input} placeholder="Its time, if shown" value={m.time_label ?? ""}
                    onChange={(e) => void saveMoment(m, { time_label: e.target.value })} />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void remove("timeline_events", m.id, `"${m.label}"`)}>REMOVE</button>
                </div>
              ))}
              <button type="button" className="btn btn-ghost btn-sm w-fit" onClick={() => void addMoment(t)}>ADD A MOMENT</button>
            </div>
          </article>
        ))}
      </div>
      <button type="button" className="btn btn-primary mt-4" onClick={() => void addTimeline()}>ADD A TIMELINE</button>
    </div>
  );
}
