"use client";

import Link from "next/link";
import type { AccusationStage } from "@/lib/types";

/**
 * The call to answer, across the top of the desk.
 *
 * Deliberately not one of the objects in the drift below: the run sheet says
 * "stop everything" at this point in the night, and a folder-shaped thing
 * among the other folder-shaped things doesn't stop anybody.
 */
export default function DeskAccusation({
  stage,
  filed,
  waitingOn,
}: {
  stage: AccusationStage;
  /** Whether this player has written theirs down yet. */
  filed: boolean;
  /** Names still to answer. Only meaningful while it's open. */
  waitingOn: string[];
}) {
  if (stage === "closed") return null;

  const copy =
    stage === "settled"
      ? {
          eyebrow: "CASE CLOSED",
          line: "The name is on the table, with everything the room said.",
          action: "SEE HOW IT ENDED",
        }
      : stage === "revealed"
        ? {
            eyebrow: "CALLED IN",
            line: "Every answer at once. Nobody can change theirs now.",
            action: "READ THEM",
          }
        : filed
          ? {
              eyebrow: "YOUR ANSWER IS IN",
              line: waitingOn.length
                ? `Still writing — ${waitingOn.join(", ")}.`
                : "Everyone has answered. Waiting for the manager to call it in.",
              action: "CHANGE IT",
            }
          : {
              eyebrow: "YOU ARE BEING ASKED",
              line: "One name and one reason. Nobody sees yours until it's called in.",
              action: "WRITE IT DOWN",
            };

  // Settled has had its moment on the accusation screen itself; keep it quiet
  // here so a finished case doesn't shout at the desk forever.
  const loud = stage === "open" && !filed;

  return (
    <Link
      href="/accusation"
      className={`group mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-2 px-4 py-3.5 transition sm:px-5 ${
        loud
          ? "animate-[riseIn_.6s_ease-out] border-[var(--th-thread)] bg-[var(--th-danger)]/20 hover:bg-[var(--th-danger)]/30"
          : "border-[var(--th-brass)]/70 bg-[var(--th-box-deep)]/50 hover:border-[var(--th-brass-lit)] hover:bg-[var(--th-box-deep)]/80"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span
          aria-hidden
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-base ${
            loud
              ? "border-[var(--th-thread)] bg-[var(--th-danger)]/40 text-[var(--th-err-lit)]"
              : "border-[var(--th-brass)] text-[var(--th-brass-lit)]"
          }`}
        >
          {stage === "settled" ? "✓" : "!"}
        </span>
        <div className="min-w-0">
          <p
            className={`typewriter text-[12px] tracking-[0.12em] ${
              loud ? "text-[var(--th-err-lit)]" : "text-[var(--th-brass-lit)]"
            }`}
          >
            {copy.eyebrow}
          </p>
          <p className="typewriter mt-1 text-[13px] leading-snug tracking-[0.06em] text-[var(--th-ink-mute)]">
            {copy.line}
          </p>
        </div>
      </div>

      <span className={`btn ${loud ? "btn-danger" : "btn-ghost"} btn-sm`}>
        {copy.action} ›
      </span>
    </Link>
  );
}
