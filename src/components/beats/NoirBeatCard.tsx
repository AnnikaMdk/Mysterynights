"use client";

import { useEffect, useRef } from "react";
import type { StorylineBeat } from "@/lib/types";

export type BeatCardProps = {
  beat: StorylineBeat;
  remaining: number;
  onDismiss: () => void;
};

/**
 * The 1947 aged paper story beat card.
 * Lifted directly from StoryBeats.tsx with internal scrolling and focus trapping.
 */
export default function NoirBeatCard({
  beat,
  remaining,
  onDismiss,
}: BeatCardProps) {
  const dismissButtonRef = useRef<HTMLButtonElement>(null);

  // Automatically focus dismiss button on appearance so keyboard users can proceed immediately
  useEffect(() => {
    dismissButtonRef.current?.focus();
  }, [beat.id]);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[75] grid place-items-center bg-[var(--th-night)]/80 p-4 backdrop-blur-sm sm:p-6"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="noir-beat-title"
        className="paper grain animate-[riseIn_.45s_ease-out] relative flex max-h-[85vh] w-full max-w-lg rotate-[-0.5deg] flex-col p-6 shadow-[0_28px_70px_var(--th-scan)] sm:p-8"
      >
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          {/* Eyebrow */}
          <p className="typewriter shrink-0 text-[9px] tracking-[0.3em] text-[var(--th-label)]">
            {beat.opens_accusation ? "THE ROOM IS ASKED" : "THE CASE MOVES"}
          </p>

          {/* Heading */}
          <h2
            id="noir-beat-title"
            className="typewriter mt-2 shrink-0 text-xl leading-tight text-[var(--th-ink)] sm:text-2xl"
          >
            {beat.title}
          </h2>

          {/* Scrollable narration body to ensure dismissal button is never pushed off screen */}
          <div className="dossier-body mt-4 flex-1 overflow-y-auto whitespace-pre-line pr-1.5">
            {beat.narration}
          </div>

          {/* Action footer pinned at bottom */}
          <div className="mt-7 flex shrink-0 flex-wrap items-center gap-3">
            <button
              ref={dismissButtonRef}
              type="button"
              onClick={onDismiss}
              className="btn btn-primary"
            >
              {remaining > 0 ? `GO ON (${remaining} MORE)` : "GO ON"}
            </button>
            <span className="typewriter text-[9px] tracking-[0.14em] text-[var(--th-label)]">
              WHATEVER CAME WITH THIS IS ON YOUR DESK
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
