"use client";

import { useEffect, useState } from "react";

/**
 * The rules, before anything else.
 *
 * Nothing in the case explains how it works. A team finds out that an
 * interview is requested, that it costs them the arc, and that a medical
 * record wants an answer from somewhere else, by failing at each one in turn
 * — which is a waste of the only three hours they get.
 *
 * So this sits in front of the desk until it has been read. It is NOT the
 * Agency talking: it is the house, in plain sentences, numbered. Keeping it
 * out of the fiction is deliberate — a rule dressed as a story beat gets read
 * as atmosphere and skipped.
 *
 * Dismissal is per player and per case, in localStorage. A team that clears
 * their browser sees it again, which is the right way round for something
 * this cheap to re-read.
 */

const seenKey = (playerId: string, sessionId: string) =>
  `mn.rules.v1.${playerId}.${sessionId}`;

export type HouseRulesProps = {
  playerId: string;
  sessionId: string;
};

export default function HouseRules({ playerId, sessionId }: HouseRulesProps) {
  const [open, setOpen] = useState(false);
  /** Until the first read of localStorage, show nothing rather than a flash. */
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setOpen(window.localStorage.getItem(seenKey(playerId, sessionId)) !== "1");
    } catch {
      setOpen(true);
    }
    setReady(true);
  }, [playerId, sessionId]);

  if (!ready || !open) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(seenKey(playerId, sessionId), "1");
    } catch {
      /* private mode: they will be shown it again, which is survivable */
    }
    setOpen(false);
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-[var(--th-night)]/95 px-4 py-10 sm:px-6">
      <div className="w-full max-w-2xl rounded border border-[var(--th-accent)] bg-[var(--th-surface)] p-6 shadow-[0_0_28px_var(--th-glow)] sm:p-8">
        <p className="font-mono text-[10px] tracking-[0.28em] text-[var(--th-accent)]">
          BEFORE YOU BEGIN
        </p>
        <h1 className="mt-1 font-mono text-xl font-extrabold tracking-[0.14em] text-[var(--th-text-bright)] sm:text-2xl">
          HOW THIS CASE WORKS
        </h1>

        <ol className="mt-5 space-y-3.5 text-sm leading-relaxed text-[var(--th-text)]">
          <li>
            <strong className="text-[var(--th-text-bright)]">
              1. Read the slides first.
            </strong>{" "}
            The terminal stays shut while a slide you have not read is waiting.
            Everything the case gives you arrives with one.
          </li>
          <li>
            <strong className="text-[var(--th-text-bright)]">
              2. Interviews are requested at the desk.
            </strong>{" "}
            You may question one person per stage of the case, and two in the
            stage where the heads are brought in. Nobody can be questioned
            twice, so choose the person, not the order.
          </li>
          <li>
            <strong className="text-[var(--th-text-bright)]">
              3. In the room, ask in your own words.
            </strong>{" "}
            Type the question you actually want to put to them. They answer
            what they are willing to answer and nothing more.
          </li>
          <li>
            <strong className="text-[var(--th-text-bright)]">
              4. Personnel files are requested the same way.
            </strong>{" "}
            Nothing is sent down unasked. Asking for paper costs you nothing.
          </li>
          <li>
            <strong className="text-[var(--th-text-bright)]">
              5. Medical records are locked.
            </strong>{" "}
            Each one asks for something that is written down somewhere else in
            the case. If you cannot answer it, you have not read far enough.
          </li>
          <li>
            <strong className="text-[var(--th-text-bright)]">
              6. A lock is worth more the sooner you open it.
            </strong>{" "}
            Ten points on the first attempt, down to five on the last one it
            allows, and nothing for a lock you never open.
          </li>
          <li>
            <strong className="text-[var(--th-text-bright)]">
              7. Two of you, one case.
            </strong>{" "}
            Everything either of you unlocks, requests or is told belongs to
            both of you.
          </li>
        </ol>

        <button
          type="button"
          onClick={dismiss}
          className="mt-7 w-full rounded border border-[var(--th-accent)] bg-[var(--th-glow)] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.16em] text-[var(--th-accent)] transition hover:bg-[var(--th-accent)] hover:text-[var(--th-night)]"
        >
          UNDERSTOOD — OPEN THE TERMINAL ›
        </button>
      </div>
    </div>
  );
}
