"use client";

import { useEffect, useRef } from "react";
import type { StorylineBeat } from "@/lib/types";

export type BeatCardProps = {
  beat: StorylineBeat;
  /** 1-based place of this slide in the deck the room has had so far. */
  position: number;
  total: number;
  onNext: () => void;
  /** Absent on the first slide. */
  onBack?: () => void;
  onClose: () => void;
  /** NEXT on the last slide is asking for the one after it. */
  busy: boolean;
  /** NEXT on the last slide found nothing more yet. */
  nothingYet: boolean;
};

/**
 * The CIA situation room briefing slide.
 * Projected classified intelligence directive with internal scrolling and focus management.
 */
export default function CyberBeatCard({
  beat,
  position,
  total,
  onNext,
  onBack,
  onClose,
  busy,
  nothingYet,
}: BeatCardProps) {
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const isAccusation = beat.opens_accusation;

  // Focus NEXT so the deck can be clicked through from the keyboard.
  useEffect(() => {
    nextButtonRef.current?.focus();
  }, [beat.id, nothingYet]);

  // Arrow keys, as in a presentation.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" && !nothingYet) onNext();
      if (e.key === "ArrowLeft" && onBack) onBack();
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext, onBack, onClose, nothingYet]);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[var(--th-night)]/85 backdrop-blur-md"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cyber-beat-title"
        className={`relative flex w-full max-w-2xl max-h-[85vh] flex-col overflow-hidden rounded font-mono text-[var(--th-text)] ${
          isAccusation ? "beat-slide-accusation" : "beat-slide-panel"
        }`}
      >
        {/* Projector beam light spill at top of slide */}
        <div
          aria-hidden="true"
          className="beat-slide-spill pointer-events-none absolute inset-x-0 top-0 h-36 opacity-75"
        />

        {/* Corner targeting brackets */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 ${
            isAccusation ? "border-[var(--th-danger)]" : "border-[var(--th-thread)]"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 ${
            isAccusation ? "border-[var(--th-danger)]" : "border-[var(--th-thread)]"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 ${
            isAccusation ? "border-[var(--th-danger)]" : "border-[var(--th-thread)]"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 ${
            isAccusation ? "border-[var(--th-danger)]" : "border-[var(--th-thread)]"
          }`}
        />

        {/* Header telemetry and classification banner */}
        <header
          className={`relative z-20 shrink-0 border-b px-5 py-3.5 sm:px-7 sm:py-4 ${
            isAccusation
              ? "border-[var(--th-danger)]/50 bg-[var(--th-night-soft)]"
              : "border-[var(--th-line)] bg-[var(--th-night-soft)]/80"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] tracking-[0.12em]">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block h-2 w-2 rounded-full ${
                  isAccusation
                    ? "animate-pulse bg-[var(--th-danger)] shadow-[0_0_10px_var(--th-glow-danger)]"
                    : "bg-[var(--th-accent)] shadow-[0_0_8px_var(--th-glow)]"
                }`}
              />
              <span
                className={`font-bold ${
                  isAccusation ? "text-[var(--th-danger)]" : "text-[var(--th-accent)]"
                }`}
              >
                {isAccusation
                  ? "CRITICAL ALERT // DEFCON 1 // IMMEDIATE DIRECTIVE"
                  : "TOP SECRET // COMINT // SITUATION REPORT"}
              </span>
            </div>

            {/* Slide deck position telemetry */}
            <div className="flex items-center gap-3 text-[var(--th-text-faint)]">
              <span>
                SLIDE {String(position).padStart(2, "0")} /{" "}
                {String(total).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close the slides and return to the desk"
                className="text-[var(--th-text-dim)] transition hover:text-[var(--th-accent)]"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="mt-3">
            <p
              className={`text-[12px] font-bold tracking-[0.12em] ${
                isAccusation ? "text-[var(--th-danger)]" : "text-[var(--th-thread)]"
              }`}
            >
              {isAccusation
                ? "PRIORITY 1 // THE ROOM IS ASKED // FORMAL ACCUSATION MANDATE"
                : "INTEL DIRECTIVE // THE CASE MOVES"}
            </p>
            <h2
              id="cyber-beat-title"
              className="mt-1 text-lg font-extrabold tracking-[0.1em] text-[var(--th-text-bright)] drop-shadow-[0_0_16px_var(--th-glow-signal)] sm:text-2xl"
            >
              {beat.title}
            </h2>
          </div>
        </header>

        {/* Scrollable slide body: ensures long narrations scroll and button is never pushed off */}
        <div className="relative z-20 flex-1 overflow-y-auto px-5 py-4 sm:px-7 sm:py-6">
          <div
            className={`border-l-2 pl-4 sm:pl-5 ${
              isAccusation ? "border-[var(--th-danger)]" : "border-[var(--th-accent)]/50"
            }`}
          >
            <div className="text-xs leading-relaxed text-[var(--th-text)] whitespace-pre-line sm:text-sm">
              {beat.narration}
            </div>

            {/* Accusation Turning Point Callout */}
            {isAccusation && (
              <div className="mt-5 rounded border border-[var(--th-danger)]/50 bg-[var(--th-night-soft)] p-3.5 text-[13px] text-[var(--th-danger)] shadow-[0_0_20px_var(--th-glow-danger)]">
                <div className="flex items-center gap-2 font-bold tracking-widest text-[12px]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-danger)]"
                  />
                  DIRECTIVE MANDATE: PRIMARY SUSPECT FILING NOW OPEN
                </div>
                <p className="mt-1 text-[13px] leading-normal text-[var(--th-text-dim)]">
                  Every operative on this frequency must name one suspect and transmit one tactical motive.
                  The final outcome locks upon resolution.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Pinned action footer with dismiss button */}
        <footer className="relative z-20 shrink-0 border-t border-[var(--th-line)] bg-[var(--th-night-soft)]/90 px-5 py-4 sm:px-7 sm:py-5">
          {nothingYet && (
            <p className="mb-3 text-[12px] leading-relaxed tracking-[0.1em] text-[var(--th-text-dim)]">
              THERE ARE NO FURTHER SLIDES AT PRESENT; THE NEXT ONE WILL WAIT UNDER
              SLIDES WHEN IT ARRIVES.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              disabled={!onBack}
              className="inline-flex items-center justify-center rounded border border-[var(--th-line)] px-4 py-2.5 text-xs font-bold tracking-[0.12em] text-[var(--th-text-dim)] transition hover:border-[var(--th-thread)] hover:text-[var(--th-thread)] disabled:cursor-default disabled:opacity-30 disabled:hover:border-[var(--th-line)] disabled:hover:text-[var(--th-text-dim)]"
            >
              ‹ BACK
            </button>

            <button
              ref={nextButtonRef}
              type="button"
              onClick={nothingYet ? onClose : onNext}
              disabled={busy}
              className={`inline-flex items-center justify-center gap-2 rounded border px-5 py-2.5 text-xs font-bold tracking-[0.12em] transition duration-200 focus:outline-none focus:ring-1 disabled:opacity-50 ${
                isAccusation
                  ? "border-[var(--th-danger)] bg-[var(--th-danger)] text-[var(--th-night)] shadow-[0_0_20px_var(--th-glow-danger)] hover:bg-[var(--th-night)] hover:text-[var(--th-danger)] focus:ring-[var(--th-danger)]"
                  : "border-[var(--th-accent)] bg-[var(--th-accent)]/10 text-[var(--th-accent)] shadow-[0_0_16px_var(--th-glow)] hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] focus:ring-[var(--th-accent)]"
              }`}
            >
              {busy ? "…" : nothingYet ? "TO THE DESK ›" : "NEXT ›"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
