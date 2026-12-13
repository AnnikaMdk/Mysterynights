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
    // localStorage only exists in the browser, so this has to wait for the
    // first paint.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      setOpen(window.localStorage.getItem(seenKey(playerId, sessionId)) !== "1");
    } catch {
      setOpen(true);
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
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
        <p className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-accent)]">
          BEFORE YOU BEGIN
        </p>
        <h1 className="mt-1 font-mono text-xl font-extrabold tracking-[0.1em] text-[var(--th-text-on-surface)] sm:text-2xl">
          HOW TO PLAY
        </h1>

        {/* On the surface colour, so its text uses the on-surface colour: the
            plain text colours are for the dark ground and vanish on paper. */}
        <ol className="mt-5 space-y-3.5 text-sm leading-relaxed text-[var(--th-text-on-surface)]">
          <li>
            <strong className="text-[var(--th-text-on-surface)]">
              1. Read the Slides First
            </strong>{" "}
            Your terminal remains locked as long as an unread slide is waiting. Every piece of evidence and new development arrives attached to a slide.
          </li>
          <li>
            <strong className="text-[var(--th-text-on-surface)]">
              2. Schedule Interviews
            </strong>{" "}
            The interview rooms do not open at the start of the case. A slide will tell you when they do. From then on, submit interview requests at your request desk. You may question four people when the rooms first open, and two more at each stage after that. You can ask for the same person again in a later phase, but it costs you one of your interviews—choose your targets carefully.
          </li>
          <li>
            <strong className="text-[var(--th-text-on-surface)]">
              3. Interrogate Directly
            </strong>{" "}
            When in the room, type your questions in your own words. Witnesses answer strictly what they are willing to reveal and nothing more.
          </li>
          <li>
            <strong className="text-[var(--th-text-on-surface)]">
              4. Request Personnel Files
            </strong>{" "}
            Personnel records are retrieved upon request through the desk. You may pull one file per phase, so choose whose.
          </li>
          <li>
            <strong className="text-[var(--th-text-on-surface)]">
              5. Decrypt Medical Records
            </strong>{" "}
            Medical files are locked behind security prompts. Every passcode is hidden within the evidence you&apos;ve already collected. If you&apos;re stuck, you missed a detail.
          </li>
          <li>
            <strong className="text-[var(--th-text-on-surface)]">
              6. Earn Lock Points
            </strong>{" "}
            The faster you crack a lock, the higher your score:
            <ul className="mt-2 ml-4 space-y-1 text-[var(--th-text-on-surface)]/75">
              <li>First Attempt: 10 points</li>
              <li>Final Attempt: 5 points</li>
              <li>Unopened / Failed: 0 points</li>
            </ul>
          </li>
          <li>
            <strong className="text-[var(--th-text-on-surface)]">
              7. Shared Intelligence
            </strong>{" "}
            You operate on a single case, whether there is one of you or two. All unlocked leads, requested files, and witness testimonies are automatically shared with everyone on your board.
          </li>
        </ol>

        <button
          type="button"
          onClick={dismiss}
          className="mt-7 w-full rounded border border-[var(--th-accent)] bg-[var(--th-glow)] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.1em] text-[var(--th-accent)] transition hover:bg-[var(--th-accent)] hover:text-[var(--th-night)]"
        >
          UNDERSTOOD — OPEN THE TERMINAL ›
        </button>
      </div>
    </div>
  );
}
