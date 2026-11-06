"use client";

/* eslint-disable @next/next/no-img-element -- these are remote Supabase
   Storage URLs and the project configures no remotePatterns, so
   next/image would refuse them at runtime. Plain <img> is deliberate. */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWords } from "@/lib/words";
import type {
  AskResult,
  Folder,
  InterviewQuestion,
  InterviewReply,
} from "@/lib/types";

export type InterviewRoomProps = {
  person: Folder;
  questions: InterviewQuestion[];
  asked: Set<string>;
  open: InterviewQuestion | null;
  /** The three things you can say back to the open question. */
  replies: InterviewReply[];
  /** The one being shown, if the player has said something. */
  chosen: InterviewReply | null;
  /** Reply ids this player has already heard, across the whole case. */
  heard: Set<string>;
  onReply: (reply: InterviewReply) => void;
  onAsk: (question: InterviewQuestion) => void;
  /** Put a question in the player's own words. */
  onType: (text: string) => Promise<void>;
  /** The last typed exchange, kept on screen until the next one. */
  askResult: { asked: string; result: AskResult } | null;
  onClose: () => void;
  onBack: () => void;
  busy: boolean;
  error: string | null;
};

/**
 * Seated silhouette when no photograph figure is available.
 * Keeps the room cinematic and lit rather than broken.
 */
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches;
}

/**
 * Reveals a string a character at a time, the way it would be said.
 *
 * Returns the whole thing at once for anyone who has asked for reduced
 * motion, and `skip()` finishes it immediately — nobody should have to sit
 * through an animation to re-read an answer they have already heard.
 *
 * The duration is capped rather than fixed per character: a two-line answer
 * and a two-hundred-word one both need to land in about the same time, or
 * the long ones become a chore.
 */
function useTyped(text: string, key: string) {
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    // The server has no media query to ask, and answering "reduced" there
    // means the first paint carries the whole answer either way — which is
    // the safe direction to be wrong in.
    () => true,
  );

  /**
   * The key travels with the count so that a new question starts from zero
   * without anything having to reset it. Clearing a separate counter would
   * mean a setState in the effect body, which React now warns about, and the
   * warning is right — it is a second render before the first has painted.
   */
  const [progress, setProgress] = useState({ key: "", count: 0 });
  const count = progress.key === key ? progress.count : 0;

  useEffect(() => {
    if (reduced || !text) return;

    // ~55 characters a second, but never longer than about three seconds:
    // a two-line answer and a two-hundred-word one should land in roughly
    // the same time, or the long ones become a chore to sit through.
    const step = Math.max(1, Math.ceil(text.length / 165));

    const id = setInterval(() => {
      setProgress((p) => {
        const at = p.key === key ? p.count : 0;
        if (at >= text.length) {
          clearInterval(id);
          return p;
        }
        return { key, count: Math.min(text.length, at + step) };
      });
    }, 18);

    return () => clearInterval(id);
  }, [text, key, reduced]);

  const done = reduced || count >= text.length;

  return {
    shown: done ? text : text.slice(0, count),
    done,
    skip: () => setProgress({ key, count: text.length }),
  };
}

function SeatedPlaceholder({ name }: { name: string }) {
  return (
    <div
      aria-label={`Interrogation silhouette for ${name}`}
      className="relative z-20 flex h-64 w-64 items-end justify-center sm:h-80 sm:w-80"
    >
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full"
        aria-hidden="true"
      >
        {/* Chair frame */}
        <rect
          x="36"
          y="42"
          width="48"
          height="54"
          rx="3"
          className="fill-[var(--th-night)] stroke-[var(--th-line)]"
          strokeWidth="1.2"
        />
        <line x1="42" y1="96" x2="42" y2="116" strokeWidth="2" className="stroke-[var(--th-line)]" />
        <line x1="78" y1="96" x2="78" y2="116" strokeWidth="2" className="stroke-[var(--th-line)]" />

        {/* Head outline under overhead light */}
        <ellipse
          cx="60"
          cy="36"
          rx="14"
          ry="17"
          className="fill-[var(--th-surface-edge)] stroke-[var(--th-thread)]"
          strokeWidth="1.2"
        />

        {/* Shoulders and torso */}
        <path
          d="M30 92 C30 64 42 58 60 58 C78 58 90 64 90 92 Z"
          className="fill-[var(--th-night-soft)] stroke-[var(--th-line)]"
          strokeWidth="1.4"
        />

        {/* Rested forearms */}
        <line x1="38" y1="84" x2="52" y2="94" strokeWidth="2.4" className="stroke-[var(--th-line)]" />
        <line x1="82" y1="84" x2="68" y2="94" strokeWidth="2.4" className="stroke-[var(--th-line)]" />
      </svg>
    </div>
  );
}

/**
 * Standing cutout placeholder beside answer card.
 */
function CutoutPlaceholder({ name }: { name: string }) {
  return (
    <div
      aria-label={`Subject profile silhouette for ${name}`}
      className="interview-silhouette flex h-80 w-52 flex-col items-center justify-center rounded border border-[var(--th-line)] p-4 text-center"
    >
      <svg viewBox="0 0 100 120" className="h-44 w-32 stroke-[var(--th-thread)] fill-none" aria-hidden="true">
        <circle cx="50" cy="32" r="16" strokeWidth="1.4" />
        <path d="M22 96 C22 66 38 60 50 60 C62 60 78 66 78 96" strokeWidth="1.4" />
      </svg>
      <span className="mt-3 font-mono text-[11px] tracking-[0.12em] text-[var(--th-text-faint)]">
        DOSSIER SILHOUETTE
      </span>
    </div>
  );
}

/**
 * Which picture of them to show.
 *
 * The reply is most specific — it is how they are AFTER that line was put to
 * them — then the question, then whatever the folder carries as their default.
 * Falling through like this means a suspect drawn once still works, and a
 * case can give postures only to the questions that earn one.
 */
function figureFor(
  person: Folder,
  question: InterviewQuestion | null,
  chosen: InterviewReply | null,
): string | null {
  return (
    chosen?.figure_url ??
    question?.figure_url ??
    person.interview_figure_url ??
    null
  );
}

export default function InterviewRoom({
  person,
  questions,
  asked,
  open,
  replies,
  chosen,
  heard,
  onReply,
  onAsk,
  onType,
  askResult,
  onClose,
  onBack,
  busy,
  error,
}: InterviewRoomProps) {
  const w = useWords();
  /** A photograph of them, and no cut-out: the photograph is the whole scene. */
  const photoScene = !person.interview_figure_url && !!person.interview_room_url;
  /** What the player is typing, before they put it to the room. */
  const [draft, setDraft] = useState("");
  // Modal accessibility refs: track last focused element to restore focus on close
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevOpenIdRef = useRef<string | null>(null);

  // Called unconditionally, with empty strings when no card is open — the
  // card itself is rendered conditionally and a hook cannot live in there.
  const typed = useTyped(open?.answer ?? "", open?.id ?? "");

  // The comeback types itself the same way the answer does. Keyed on the
  // reply id so choosing a different line restarts it rather than continuing
  // from wherever the last one had got to.
  const said = useTyped(chosen?.response ?? "", chosen?.id ?? "");

  // Focus management on open/close
  useEffect(() => {
    const currentOpenId = open ? open.id : null;
    if (currentOpenId && !prevOpenIdRef.current) {
      // Modal just opened: save activeElement and move focus inside modal
      // Only fall back to the active element if the click handler did not
      // already name the trigger — a card opened some other way still has
      // somewhere sensible to put focus back.
      lastTriggerRef.current =
        lastTriggerRef.current ?? (document.activeElement as HTMLElement | null);
      requestAnimationFrame(() => {
        closeBtnRef.current?.focus();
      });
    } else if (!currentOpenId && prevOpenIdRef.current) {
      // Modal just closed: restore focus to previous trigger
      requestAnimationFrame(() => {
        lastTriggerRef.current?.focus();
        lastTriggerRef.current = null;
      });
    }
    prevOpenIdRef.current = currentOpenId;
  }, [open]);

  // Modal key handling: Escape to dismiss, Tab trapped within dialog
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusable = dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const askedCount = questions.filter((q) => asked.has(q.id)).length;
  const allAsked = questions.length > 0 && askedCount === questions.length;

  return (
    <main className="interview-chamber relative min-h-screen w-full overflow-x-hidden font-mono text-[var(--th-text)]">
      {/* Top telemetry and clearance bar */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--th-line)] bg-[var(--th-night-soft)]/90 px-4 py-3 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to interview subject roster"
            className="inline-flex items-center gap-1.5 rounded border border-[var(--th-brass)] bg-[var(--th-night)] px-2.5 py-1 text-[12px] font-bold tracking-[0.1em] text-[var(--th-brass-lit)] transition hover:border-[var(--th-brass-lit)] hover:bg-[var(--th-surface)] hover:text-[var(--th-text-bright)] focus:outline-none focus:ring-1 focus:ring-[var(--th-brass-lit)]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3 w-3 stroke-current fill-none"
              strokeWidth="2"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            ‹ ROSTER
          </button>

          <span className="hidden text-[var(--th-text-faint)] sm:inline">|</span>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold tracking-wider text-[var(--th-text-bright)]">
                {person.title}
              </span>
              <span
                className={`rounded border px-1 py-0.2 text-[11px] font-bold tracking-widest ${
                  person.is_suspect
                    ? "border-[var(--th-text-bright)]/70 text-[var(--th-text-bright)]"
                    : "border-[var(--th-accent-soft)] text-[var(--th-accent)]"
                }`}
              >
                {person.is_suspect ? "SUSPECT" : "PERSON OF INTEREST"}
              </span>
            </div>
            {person.subject && (
              <p className="text-[12px] text-[var(--th-text-dim)]">
                {person.subject}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 text-[12px] tracking-[0.12em]">
          {busy && (
            <span className="flex items-center gap-1.5 text-[var(--th-accent)]">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--th-accent)]"
              />
              TRANSCRIPTION ACTIVE…
            </span>
          )}

          <div className="flex items-center gap-1.5 text-[var(--th-text-dim)]">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--th-text-dim)]"
            />
            <span className="font-bold">{w("room_live")}</span>
          </div>
        </div>
      </header>

      {/* Intro narration strip if present */}
      {person.interview_intro && (
        <div className="relative z-20 border-b border-[var(--th-line)] bg-[var(--th-surface)]/60 px-4 py-2 text-xs text-[var(--th-text-dim)] sm:px-6">
          <span className="mr-2 font-bold tracking-widest text-[var(--th-thread)]">
            RECORDING PREAMBLE:
          </span>
          <span className="italic text-[var(--th-text-bright)]">
            &ldquo;{person.interview_intro}&rdquo;
          </span>
        </div>
      )}

      {/* Error notification banner */}
      {error && (
        <div
          role="alert"
          className="relative z-30 mx-4 mt-3 rounded border border-[var(--th-danger)] bg-[var(--th-night-soft)] p-3 text-xs text-[var(--th-danger)] shadow-[0_0_20px_var(--th-glow-danger)] sm:mx-6"
        >
          <strong className="tracking-wider">{w("room_fault")}</strong> {error}
        </div>
      )}

      {/* Main room layout: Left is Cinematic Chamber, Right is Questions Rail */}
      <div className="relative z-10 flex flex-col lg:h-[calc(100vh-68px)] lg:flex-row">
        {/* ===================================================================
            Left: The Interrogation Chamber Scene
            =================================================================== */}
        <div className="relative flex min-h-[420px] flex-1 flex-col items-center justify-end overflow-hidden lg:min-h-0">
          {/* Wide backdrop photograph if supplied. With no cut-out figure, the
              photograph IS the scene: the person where they were found (a
              case like Platform 9), shown whole, with nothing drawn over them. */}
          {person.interview_room_url && (
            <img
              src={person.interview_room_url}
              alt={photoScene ? `${person.title}` : "Interrogation room backdrop"}
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
                photoScene ? "z-20 object-left opacity-100" : "z-0 opacity-60"
              }`}
            />
          )}

          {!photoScene && (<>
          {/* Two-way mirror wall behind the subject */}
          <div
            aria-hidden="true"
            className="interview-mirror pointer-events-none absolute inset-x-8 top-12 z-0 h-[52%] max-w-4xl mx-auto rounded opacity-45"
          >
            <div className="absolute inset-2 border border-[var(--th-line)] opacity-35" />
            <div className="absolute top-3 left-4 font-mono text-[11px] tracking-[0.18em] text-[var(--th-text-faint)]">
              OBSERVATION PANE // POLARIZED 2-WAY MIRROR
            </div>
          </div>

          {/* Overhead industrial lamp fixture */}
          <div aria-hidden="true" className="pointer-events-none absolute top-0 z-20 flex flex-col items-center">
            {/* Lamp cord */}
            <div className="h-10 w-0.5 bg-[var(--th-line)] sm:h-14" />
            {/* Metal lampshade fixture */}
            <div className="h-6 w-16 rounded-t-sm border border-[var(--th-line)] bg-[var(--th-night-soft)] shadow-[0_4px_12px_var(--th-scan)] sm:w-20" />
            <div className="h-1.5 w-12 rounded-b-sm bg-[var(--th-accent)]/80 shadow-[0_0_12px_var(--th-glow-strong)]" />
          </div>

          {/* Overhead hard cone light beam */}
          <div aria-hidden="true" className="interview-lamp-cone pointer-events-none absolute inset-0 z-10" />
          <div aria-hidden="true" className="interview-beam-shaft pointer-events-none absolute inset-x-0 top-12 z-10 h-[80%]" />

          {/* Heavy darkness vignette around edges */}
          <div aria-hidden="true" className="interview-vignette pointer-events-none absolute inset-0 z-10" />

          {/* The seated person in the center */}
          <div className="relative z-20 flex w-full justify-center pb-2">
            {person.interview_figure_url ? (
              <img
                src={person.interview_figure_url}
                alt={`Subject ${person.title} seated at the interview table`}
                className="relative z-20 max-h-[62vh] w-auto object-contain object-bottom drop-shadow-[0_0_24px_var(--th-scan)] sm:max-h-[70vh] lg:max-h-[78vh]"
              />
            ) : (
              <SeatedPlaceholder name={person.title} />
            )}
          </div>

          {/* Plain interrogation table in the foreground */}
          <div aria-hidden="true" className="interview-table relative z-20 h-16 w-full sm:h-20" />
          </>)}
        </div>

        {/* ===================================================================
            Right: Prepared Questions Rail
            =================================================================== */}
        <aside
          aria-label="Prepared lines of questioning"
          className="relative z-20 flex flex-col border-t border-[var(--th-line)] bg-[var(--th-night-soft)]/95 lg:w-[400px] lg:border-t-0 lg:border-l xl:w-[440px]"
        >
          {/* Rail header telemetry — only when there is a list to count. */}
          {questions.length > 0 && (
          <div className="border-b border-[var(--th-line)] p-4 sm:p-5">
            <div className="flex items-center justify-between text-[12px] tracking-[0.12em] text-[var(--th-text-dim)]">
              <span className="font-bold text-[var(--th-thread)]">
                INTERROGATION LINES
              </span>
              <span>
                {askedCount} OF {questions.length} PUT
              </span>
            </div>

            <h2 className="mt-1 text-sm font-bold tracking-wider text-[var(--th-text-bright)]">
              PREPARED QUESTIONS
            </h2>

            {/* Overall status badge */}
            <div className="mt-2.5 flex items-center justify-between rounded border border-[var(--th-line)] bg-[var(--th-night)] px-3 py-1.5 text-[12px] tracking-wider">
              <span className="text-[var(--th-text-dim)]">{w("room_record")}</span>
              {allAsked ? (
                <span className="font-bold text-[var(--th-accent)]">
                  ✓ ALL LINES EXHAUSTED
                </span>
              ) : (
                <span className="text-[var(--th-text-bright)]">
                  {questions.length - askedCount} REMAINING
                </span>
              )}
            </div>
          </div>
          )}

          {/* Ask in your own words.

              The answers are the ones written for this person and nothing
              else: ask_interview() matches what is typed against their own
              questions, including a hidden bank that is never listed here,
              and returns their own refusal when nothing fits. Nobody in this
              building improvises. */}
          <div className="border-b border-[var(--th-line)] p-4 sm:p-5">
            <label
              htmlFor="ask"
              className="text-[12px] font-bold tracking-[0.12em] text-[var(--th-thread)]"
            >
              PUT A QUESTION
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="ask"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && draft.trim() && !busy) {
                    void onType(draft.trim());
                    setDraft("");
                  }
                }}
                placeholder="Ask them anything…"
                disabled={busy}
                className="min-w-0 flex-1 rounded border border-[var(--th-line)] bg-[var(--th-night)] px-3 py-2 text-xs text-[var(--th-text)] outline-none transition focus:border-[var(--th-accent)] disabled:opacity-50"
              />
              <button
                type="button"
                disabled={busy || !draft.trim()}
                onClick={() => {
                  void onType(draft.trim());
                  setDraft("");
                }}
                className="rounded border border-[var(--th-accent)] bg-[var(--th-glow)] px-3 py-2 text-[12px] font-bold tracking-[0.1em] text-[var(--th-accent)] transition hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ASK
              </button>
            </div>

            {askResult && (
              <div className="mt-3 rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-3">
                <p className="text-[12px] italic text-[var(--th-text-faint)]">
                  You said: {askResult.asked}
                </p>
                {askResult.result.matched && askResult.result.question && (
                  <p className="mt-1 text-[12px] tracking-[0.1em] text-[var(--th-text-dim)]">
                    TAKEN AS: {askResult.result.question.toUpperCase()}
                  </p>
                )}
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[var(--th-text)]">
                  {askResult.result.answer}
                </p>
                {askResult.result.tell && (
                  <p className="mt-2 text-[13px] italic text-[var(--th-thread)]">
                    {askResult.result.tell}
                  </p>
                )}

                {/* What they could say next, when the manager has handed
                    this room the prepared lines. The lines only — the answer
                    comes when it is asked, which a tap does. */}
                {(askResult.result.replies ?? []).length > 0 && (
                  <div className="mt-3 border-t border-[var(--th-line)] pt-3">
                    <p className="text-[12px] tracking-[0.1em] text-[var(--th-text-dim)]">
                      YOU COULD ASK
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(askResult.result.replies ?? []).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          disabled={busy}
                          onClick={() => void onType(r.reply)}
                          className="rounded border border-[var(--th-line)] bg-[var(--th-night)] px-2.5 py-1.5 text-left text-xs italic text-[var(--th-text-dim)] transition hover:border-[var(--th-accent)] hover:text-[var(--th-text)] disabled:opacity-40"
                        >
                          &ldquo;{r.reply}&rdquo;
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Questions list */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {questions.length === 0 ? (
              <div className="rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-5 text-left text-xs">
                <p className="font-bold text-[var(--th-text-bright)]">
                  NO PREPARED LINES
                </p>
                <p className="mt-2 leading-relaxed text-[var(--th-text-dim)]">
                  Nothing has been written out for you. Put your own questions
                  to {person.title} in the box, in your own words. They will
                  answer what they are willing to answer and no more.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {questions.map((q, index) => {
                  const isAsked = asked.has(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={(e) => {
                        // Remember the button itself rather than trusting
                        // document.activeElement when the card opens. Safari
                        // does not focus a button on click, so there the
                        // active element is <body> and focus is dropped on
                        // the floor when the card closes.
                        lastTriggerRef.current = e.currentTarget;
                        onAsk(q);
                      }}
                      aria-label={`Ask line ${index + 1}: ${q.question}${isAsked ? " (Previously asked - view recorded statement)" : ""}`}
                      className={`group relative flex flex-col justify-between rounded border p-3.5 text-left transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-[var(--th-accent)] ${
                        isAsked
                          ? "border-[var(--th-line)] border-l-4 border-l-[var(--th-accent-soft)] bg-[var(--th-night)] text-[var(--th-text-dim)] hover:border-[var(--th-accent)]"
                          : "border-[var(--th-line)] bg-[var(--th-surface)] text-[var(--th-text-bright)] shadow-[0_0_12px_var(--th-scan)] hover:border-[var(--th-accent)] hover:shadow-[0_0_16px_var(--th-glow)]"
                      }`}
                    >
                      {/* Top meta tags */}
                      <div className="flex items-center justify-between text-[12px] tracking-wider">
                        <span className="font-bold text-[var(--th-thread)]">
                          LINE 0{index + 1}
                        </span>

                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-bold tracking-widest ${
                            isAsked
                              ? "bg-[var(--th-night-soft)] text-[var(--th-accent)]"
                              : "bg-[var(--th-night-soft)] text-[var(--th-text-faint)] group-hover:text-[var(--th-accent)]"
                          }`}
                        >
                          {isAsked ? "✓ RECORDED" : "[PUT QUESTION]"}
                        </span>
                      </div>

                      {/* Question text */}
                      <p
                        className={`mt-2 text-xs leading-relaxed transition-colors ${
                          isAsked
                            ? "text-[var(--th-text-dim)] group-hover:text-[var(--th-text-bright)]"
                            : "font-semibold text-[var(--th-text-bright)] group-hover:text-[var(--th-accent)]"
                        }`}
                      >
                        &ldquo;{q.question}&rdquo;
                      </p>

                      {/* Bottom action prompt */}
                      <div className="mt-3 flex items-center justify-between border-t border-[var(--th-line)] pt-2 text-[12px]">
                        <span className="text-[var(--th-text-faint)]">
                          {isAsked ? w("room_asked") : w("room_waiting")}
                        </span>
                        <span
                          className={`font-bold transition-transform duration-150 group-hover:translate-x-1 ${
                            isAsked ? "text-[var(--th-accent-soft)]" : "text-[var(--th-accent)]"
                          }`}
                        >
                          {isAsked ? "REVIEW STATEMENT ›" : "ASK QUESTION ›"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* =====================================================================
          The Answer Card Modal (Controlled by `open` prop)
          ===================================================================== */}
      {open && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--th-night)]/60 p-4 backdrop-blur-sm sm:p-6"
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="interview-answer-heading"
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-3xl flex-col items-center gap-6 sm:flex-row sm:items-end"
          >
            {/* Cutout figure standing beside the answer card */}
            {/* The posture changes with the answer, which is the whole of the
                body-language mechanic: the player is shown how they are
                sitting rather than told what it means. Keyed on the picture
                so a change re-runs the entrance. */}
            <div
              key={figureFor(person, open, chosen) ?? "default"}
              className="interview-cutout-enter hidden shrink-0 items-end justify-center sm:flex sm:w-48 md:w-60 lg:w-72"
            >
              {figureFor(person, open, chosen) ? (
                <img
                  src={figureFor(person, open, chosen)!}
                  alt={`Standing cut-out of ${person.title}`}
                  className="max-h-[86vh] w-full object-contain object-bottom drop-shadow-[0_0_30px_var(--th-scan)]"
                />
              ) : (
                <CutoutPlaceholder name={person.title} />
              )}
            </div>

            {/* Answer Card */}
            <div className="interview-card flex max-h-[85vh] w-full flex-1 flex-col overflow-hidden rounded p-5 sm:p-7">
              {/* Card header */}
              <div className="flex items-start justify-between border-b border-[var(--th-line)] pb-3">
                <div>
                  <p className="text-[12px] font-bold tracking-[0.12em] text-[var(--th-thread)]">
                    RECORDED TESTIMONY // {person.title.toUpperCase()}
                  </p>
                  <h3
                    id="interview-answer-heading"
                    className="mt-1 text-xs font-bold tracking-wider text-[var(--th-text-bright)]"
                  >
                    Q: &ldquo;{open.question}&rdquo;
                  </h3>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close answer card"
                  className="ml-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--th-line)] text-sm font-bold text-[var(--th-text-dim)] transition hover:border-[var(--th-accent)] hover:text-[var(--th-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--th-accent)]"
                >
                  ✕
                </button>
              </div>

              {/* Card body: handles very long answers cleanly with internal scroll.
                  Clicking it finishes the typing rather than waiting it out. */}
              <div
                className="mt-4 max-h-[50vh] overflow-y-auto pr-1"
                onClick={typed.done ? undefined : typed.skip}
              >
                {/* Subject statement.
                    Three layers, because typing a string into an element
                    reflows the card on every character and the answer would
                    jitter as it wrapped:
                      - the full text, invisible, holds the final height
                      - the typed text sits over it
                      - the full text again, for a screen reader, which should
                        get the answer at once rather than a letter at a time
                    Only the third is exposed to assistive tech. */}
                <div className="dossier-body relative text-sm leading-relaxed text-[var(--th-ink)] sm:text-base">
                  <span aria-hidden="true" className="invisible whitespace-pre-wrap">
                    &ldquo;{open.answer}&rdquo;
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 whitespace-pre-wrap"
                  >
                    &ldquo;{typed.shown}
                    {!typed.done && (
                      <span className="interview-caret" aria-hidden="true">
                        ▍
                      </span>
                    )}
                    {typed.done && <>&rdquo;</>}
                  </span>
                  <span className="sr-only">&ldquo;{open.answer}&rdquo;</span>
                </div>

                {/* What you say back.
                    Only once they have stopped talking: the choice is a
                    reaction to what was said, and offering it early invites
                    a player to click through the answer without reading it. */}
                {typed.done && replies.length > 0 && (
                  <div className="mt-5 border-t border-[var(--th-line)] pt-4">
                    <p className="font-mono text-[12px] font-bold tracking-[0.12em] text-[var(--th-accent)]">
                      {chosen ? "YOU SAID" : "WHAT DO YOU SAY?"}
                    </p>

                    {chosen ? (
                      <>
                        <p className="dossier-body mt-2 text-sm italic text-[var(--th-ink)]">
                          &ldquo;{chosen.reply}&rdquo;
                        </p>

                        {/* Their comeback, typed out like the answer above. */}
                        <div className="dossier-body relative mt-3 text-sm leading-relaxed text-[var(--th-ink)] sm:text-base">
                          <span aria-hidden="true" className="invisible whitespace-pre-wrap">
                            &ldquo;{chosen.response}&rdquo;
                          </span>
                          <span aria-hidden="true" className="absolute inset-0 whitespace-pre-wrap">
                            &ldquo;{said.shown}
                            {!said.done && (
                              <span className="interview-caret" aria-hidden="true">
                                ▍
                              </span>
                            )}
                            {said.done && <>&rdquo;</>}
                          </span>
                          <span className="sr-only">&ldquo;{chosen.response}&rdquo;</span>
                        </div>

                        {/* Nothing is spent by choosing. The other lines stay
                            open, so a team cannot lose a piece of the case at
                            10:15 by picking the wrong one. */}
                        {replies.length > 1 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {replies
                              .filter((r) => r.id !== chosen.id)
                              .map((r) => (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => onReply(r)}
                                  className="border border-[var(--th-line)] px-3 py-1.5 text-left font-mono text-[12px] tracking-[0.1em] text-[var(--th-text-dim)] transition hover:border-[var(--th-accent)] hover:text-[var(--th-accent)]"
                                >
                                  {heard.has(r.id) ? "◦ " : "› "}
                                  {r.reply}
                                </button>
                              ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <ul className="mt-3 flex flex-col gap-2">
                        {replies.map((r, i) => (
                          <li key={r.id}>
                            <button
                              type="button"
                              onClick={() => onReply(r)}
                              className="flex w-full items-baseline gap-2.5 border border-[var(--th-line)] px-3 py-2.5 text-left transition hover:border-[var(--th-accent)] hover:bg-[var(--th-glow)]"
                            >
                              <span className="font-mono text-[12px] text-[var(--th-accent)]">
                                {i + 1}
                              </span>
                              <span className="dossier-body text-[15px] text-[var(--th-ink)]">
                                {r.reply}
                              </span>
                              {heard.has(r.id) && (
                                <span className="ml-auto shrink-0 font-mono text-[11px] tracking-[0.1em] text-[var(--th-text-faint)]">
                                  HEARD
                                </span>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

              </div>

              {/* Card footer */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--th-line)] pt-4">
                <span className="text-[12px] tracking-wider text-[var(--th-text-faint)]">
                  TESTIMONY ENTERED INTO CASE REGISTER
                </span>

                <button
                  type="button"
                  onClick={onClose}
                  className="btn btn-primary text-xs"
                >
                  DISMISS STATEMENT ›
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
