"use client";

import Link from "next/link";
import { useTheme } from "@/components/ThemeProvider";
import StationCounter from "@/components/requests/StationCounter";
import TempleCounter from "@/components/requests/TempleCounter";
import type { RequestMenuRow } from "@/lib/types";

/**
 * The request desk, as a team sees it.
 *
 * Presentational on purpose, like InterviewGrid: /requests owns the calls to
 * request_menu() and submit_request(), and /preview/requests hands the same
 * props in from a fixture. Neither copy of the screen can drift from the
 * other, and this file never learns whether a request will be granted — the
 * labels are all it gets until an answer comes back.
 */
export type RequestDeskProps = {
  menu: RequestMenuRow[];
  /** The request_id currently selected in the dropdown. */
  choice: string;
  onChoose: (requestId: string) => void;
  onSubmit: () => void;
  /** The request_id answered just now, so its entry can be marked. */
  justAnswered: string | null;
  loaded: boolean;
  busy: boolean;
  error: string | null;
  /** Left out in the preview, where there is no desk to go back to. */
  backHref?: string;
  /** What the back link says. Defaults to the desk. */
  backLabel?: string;
};

/** The two Indian themes have their own; the others share this one. */
export default function RequestDesk(props: RequestDeskProps) {
  const { theme } = useTheme();
  if (theme === "bazaar") return <StationCounter {...props} />;
  if (theme === "pichwai") return <TempleCounter {...props} />;
  return <Desk {...props} />;
}

function Desk({
  menu,
  choice,
  onChoose,
  onSubmit,
  justAnswered,
  loaded,
  busy,
  error,
  backHref,
  backLabel = "‹ BACK TO THE DESK",
}: RequestDeskProps) {
  const answered = menu.filter((m) => m.answered);
  const open = menu.filter((m) => !m.answered);

  return (
    <main className="min-h-screen bg-[var(--th-night)] px-4 py-10 text-[var(--th-text)] sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {backHref && (
          <Link
            href={backHref}
            className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-dim)] transition hover:text-[var(--th-accent)]"
          >
            {backLabel}
          </Link>
        )}

        <header className="mt-6 border-b border-[var(--th-line)] pb-5">
          <p className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-accent)]">
            AGENCY · INTERNAL
          </p>
          <h1 className="mt-1 font-mono text-2xl font-extrabold tracking-[0.1em] text-[var(--th-text-bright)] sm:text-3xl">
            REQUEST DESK
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--th-text-dim)]">
            The Agency will consider a request from the investigation team.
            Choose one from the list. You will be told whether it has been
            approved, and a refusal is final.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded border border-[var(--th-danger)] bg-[var(--th-glow-danger)] p-4 font-mono text-xs text-[var(--th-danger)]"
          >
            {error}
          </div>
        )}

        <section className="mt-7 rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-5">
          <label
            htmlFor="request"
            className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-dim)]"
          >
            SUBMIT A REQUEST
          </label>

          {/* The cost is the thing worth saying, since nothing else on
              this screen says it. */}
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--th-text-dim)]">
            One personnel file per stage of the case. Four interviews when
            the rooms open, and two more at each stage after that. Neither
            can be undone, and the rest of the desk is free.
          </p>

          <select
            id="request"
            value={choice}
            onChange={(e) => onChoose(e.target.value)}
            disabled={busy || open.length === 0}
            className="mt-2 w-full rounded border border-[var(--th-line)] bg-[var(--th-night)] px-3 py-2.5 text-sm text-[var(--th-text)] outline-none transition focus:border-[var(--th-accent)] disabled:opacity-50"
          >
            <option value="">
              {open.length === 0
                ? "Nothing further can be requested at this stage."
                : "Select a request…"}
            </option>
            {open.map((m) => (
              <option key={m.request_id} value={m.request_id}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onSubmit}
            disabled={!choice || busy}
            className="mt-4 rounded border border-[var(--th-accent)] bg-[var(--th-glow)] px-5 py-2 font-mono text-xs font-bold tracking-[0.1em] text-[var(--th-accent)] transition hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "SENDING…" : "SEND TO THE DESK ›"}
          </button>
        </section>

        {answered.length > 0 && (
          <section className="mt-9">
            <h2 className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-dim)]">
              ON YOUR CASE FILE
            </h2>
            <ul className="mt-3 space-y-3">
              {answered.map((m) => (
                <li
                  key={m.request_id}
                  className={`rounded border bg-[var(--th-surface)] p-4 ${
                    m.request_id === justAnswered
                      ? "border-[var(--th-accent)] shadow-[0_0_12px_var(--th-glow)]"
                      : "border-[var(--th-line)]"
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--th-text-bright)]">
                      {m.label}
                    </p>
                    <span
                      className={`font-mono text-[12px] tracking-[0.12em] ${
                        m.granted
                          ? "text-[var(--th-accent)]"
                          : "text-[var(--th-danger)]"
                      }`}
                    >
                      {m.request_id === justAnswered && "JUST NOW · "}
                      {m.granted ? "APPROVED" : "DENIED"}
                    </span>
                  </div>
                  {m.response && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--th-text-dim)]">
                      {m.response}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {loaded && menu.length === 0 && !error && (
          <p className="mt-8 font-mono text-xs leading-relaxed tracking-[0.12em] text-[var(--th-text-faint)]">
            THE DESK IS NOT TAKING REQUESTS ON THIS CASE YET.
          </p>
        )}
      </div>
    </main>
  );
}
