"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type Moment = { id: string; label: string; time_label: string | null; image_url: string | null; dealt: number };
type Timeline = { id: string; title: string; prompt: string | null; max_attempts: number; success_text: string | null; failure_text: string | null };

/**
 * Putting a timeline's moments in order (schema-v74).
 *
 * The moments arrive dealt, with no order in them. The team moves them up
 * and down, then sends the line. The answer says only how many are out of
 * place; the true order never reaches the browser. Buttons rather than
 * dragging, so it works the same on a phone.
 */
export default function TimelinePlay({ timelineId, sessionId }: { timelineId: string; sessionId: string }) {
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [line, setLine] = useState<Moment[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [t, m, a] = await Promise.all([
      supabase.from("timelines").select("id, title, prompt, max_attempts, success_text, failure_text").eq("id", timelineId).maybeSingle(),
      supabase.from("timeline_events_public").select("id, label, time_label, image_url, dealt").eq("timeline_id", timelineId).order("dealt"),
      supabase.from("session_timeline_attempts").select("correct").eq("timeline_id", timelineId).eq("session_id", sessionId),
    ]);
    if (t.error || m.error) return setError((t.error ?? m.error)!.message);
    const row = t.data as Timeline | null;
    setTimeline(row);
    setLine((m.data ?? []) as Moment[]);
    const tries = (a.data ?? []) as { correct: boolean }[];
    setDone(tries.some((x) => x.correct));
    if (row) setLeft(Math.max(row.max_attempts - tries.length, 0));
  }, [timelineId, sessionId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  function move(n: number, by: -1 | 1) {
    const to = n + by;
    if (to < 0 || to >= line.length) return;
    const next = [...line];
    [next[n], next[to]] = [next[to], next[n]];
    setLine(next);
    setResult(null);
  }

  async function send() {
    setBusy(true);
    setError(null);
    const { data, error: e } = await supabase.rpc("submit_timeline", {
      p_timeline: timelineId,
      p_order: line.map((m) => m.id),
    });
    setBusy(false);
    if (e) return setError(e.message);
    const r = (Array.isArray(data) ? data[0] : data) as { correct: boolean; misplaced: number | null; attempts_left: number | null };
    if (r.correct) {
      setDone(true);
      setResult(timeline?.success_text || "That is the right order.");
    } else {
      setLeft(r.attempts_left ?? 0);
      setResult(
        (r.attempts_left ?? 0) === 0
          ? timeline?.failure_text || "That is not the right order, and there are no tries left."
          : `${r.misplaced} ${r.misplaced === 1 ? "moment is" : "moments are"} in the wrong place.`,
      );
    }
  }

  if (error) return <p className="font-mono text-[14px] text-[var(--th-err)]">{error}</p>;
  if (!timeline) return null;
  const out = !done && left === 0;

  return (
    <div className="mx-auto w-full max-w-xl">
      <h1 className="text-2xl font-bold tracking-[0.06em] text-[var(--th-text-bright)]">{timeline.title}</h1>
      {timeline.prompt && <p className="mt-2 text-[15px] leading-relaxed text-[var(--th-text)]">{timeline.prompt}</p>}

      <ol className="mt-6 grid gap-2">
        {line.map((m, n) => (
          <li key={m.id} className="flex items-center gap-3 rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-3">
            <span className="w-6 text-center font-mono text-[13px] text-[var(--th-text-dim)]">{n + 1}</span>
            {m.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.image_url} alt="" className="h-12 w-12 rounded object-cover" />
            )}
            <span className="flex-1 text-[15px] text-[var(--th-text)]">
              {m.label}
              {m.time_label && <span className="block text-[12px] text-[var(--th-text-dim)]">{m.time_label}</span>}
            </span>
            {!done && !out && (
              <span className="flex flex-col gap-1">
                <button type="button" aria-label={`Move "${m.label}" earlier`} disabled={n === 0}
                  className="rounded border border-[var(--th-line)] px-2 text-[13px] text-[var(--th-text)] disabled:opacity-30"
                  onClick={() => move(n, -1)}>▲</button>
                <button type="button" aria-label={`Move "${m.label}" later`} disabled={n === line.length - 1}
                  className="rounded border border-[var(--th-line)] px-2 text-[13px] text-[var(--th-text)] disabled:opacity-30"
                  onClick={() => move(n, 1)}>▼</button>
              </span>
            )}
          </li>
        ))}
      </ol>

      {result && <p className="mt-4 text-[15px] text-[var(--th-text-bright)]">{result}</p>}

      {!done && !out && (
        <div className="mt-5 flex items-center gap-4">
          <button type="button" disabled={busy} onClick={() => void send()}
            className="rounded border border-[var(--th-accent)] px-4 py-2 text-[13px] font-bold tracking-wider text-[var(--th-accent)] hover:bg-[var(--th-accent)] hover:text-[var(--th-night)]">
            {busy ? "SENDING" : "SEND THIS ORDER"}
          </button>
          <span className="text-[13px] text-[var(--th-text-dim)]">
            {left} {left === 1 ? "try" : "tries"} left for your team
          </span>
        </div>
      )}
    </div>
  );
}
