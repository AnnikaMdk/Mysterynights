"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "@/components/SessionProvider";
import { useSettings } from "@/lib/settings";
import { playSfx, SFX } from "@/lib/sfx";
import {
  blankPage,
  onOpenNotebook,
  useNotebook,
  type NotebookPage,
} from "@/lib/notebook";

/**
 * The operative's notepad. Private, local, and never sent anywhere — the
 * board is where the table thinks together, this is where you think alone.
 *
 * Opened it reads as a pad picked up off the desk rather than a panel slid
 * in from the edge: everything else in this game is an object on a table,
 * and your own notes shouldn't be the one thing that lives in a menu.
 *
 * Ruled rather than blank because its real job is working a Vigenère by
 * hand: you write the keyword under the ciphertext and the columns have to
 * line up. RULE_PX is therefore load-bearing — it is both the spacing of the
 * printed rules and the line-height of the text sitting on them, and the two
 * drifting apart is immediately obvious.
 */
const RULE_PX = 28;

const RINGS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export default function Notebook({
  /** Off on the desk, where the pad itself is lying there to be picked up. */
  showStud = true,
}: {
  showStud?: boolean;
}) {
  const { session } = useSession();
  const { settings } = useSettings();
  const { pages, write } = useNotebook(session?.id ?? null);

  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  /** The cover is still over the leaf. Cleared when it finishes lifting. */
  const [covered, setCovered] = useState(false);

  const openPad = useCallback(() => {
    setOpen(true);
    // Same switch the dossier's page turn answers to, and the same sound.
    setCovered(settings.pageFlip);
    if (settings.sfx) playSfx(SFX.pageFlip, settings.volume);
  }, [settings.pageFlip, settings.sfx, settings.volume]);

  useEffect(() => onOpenNotebook(openPad), [openPad]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Derived rather than stored, so it survives the notebook changing under us
  // (another tab, or the manager moving us to a different case).
  const active = useMemo(
    () => pages.find((p) => p.id === activeId) ?? pages[0] ?? null,
    [pages, activeId],
  );

  function edit(patch: Partial<NotebookPage>) {
    if (!active) return;
    write(
      pages.map((p) =>
        p.id === active.id ? { ...p, ...patch, updatedAt: Date.now() } : p,
      ),
    );
  }

  function addPage() {
    const page = blankPage(pages.length);
    write([...pages, page]);
    setActiveId(page.id);
  }

  function removePage(id: string) {
    const doomed = pages.find((p) => p.id === id);
    if (
      doomed?.body.trim() &&
      !window.confirm(`Tear out "${doomed.title}"? It isn't kept anywhere else.`)
    )
      return;

    // After the confirm, not before — the sound is the leaf coming away, and
    // hearing it having just cancelled would be a small lie.
    if (settings.sfx) playSfx(SFX.pageTear, settings.volume);

    const next = pages.filter((p) => p.id !== id);
    write(next);
    if (activeId === id) setActiveId(next[0]?.id ?? null);
  }

  return (
    <>
      {showStud && (
        <button
          type="button"
          onClick={openPad}
          aria-label="Your notepad"
          className="fixed top-[4.25rem] right-4 z-[60] grid h-11 w-11 place-items-center rounded-full border border-[var(--th-brass)] bg-gradient-to-br from-[var(--th-well)] to-[var(--th-well-deep)] text-[var(--th-brass-lit)] shadow-[0_2px_10px_rgba(0,0,0,.7)] transition hover:from-[var(--th-well-lit)] hover:text-[var(--th-brass-hi)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--th-brass-lit)] sm:top-[4.75rem] sm:right-5"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M6 4.5h12v15H6z" strokeLinejoin="round" />
            <path d="M9 9h6M9 12.5h6M9 16h3.5" strokeLinecap="round" />
            <path d="M9 2.8v2.6M15 2.8v2.6" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-3 backdrop-blur-sm sm:p-6">
          <button
            type="button"
            aria-label="Put the notepad down"
            onClick={() => setOpen(false)}
            className="absolute inset-0 cursor-default"
          />

          {/* A definite height, not just a cap. The leaf below is flex-1 with
              an absolutely-positioned textarea inside it, so it has no
              intrinsic height of its own — give the pad only a max-height and
              the whole writing area collapses to nothing. */}
          {/* paper-noir: a note is a thing somebody wrote by hand and put in
              the file. The terminal theme does not reach inside it — see the
              block of that name in globals.css. */}
          <div className="paper-noir animate-[riseIn_.3s_ease-out] relative flex h-[min(88vh,44rem)] w-full max-w-2xl rotate-[-0.6deg] flex-col rounded-[3px] border border-[var(--th-note-edge)]/40 shadow-[0_30px_70px_rgba(0,0,0,.9)] [perspective:2200px]">
            {/* The cover, coming up off the leaf. Unmounted the moment it has
                finished so it can't sit invisibly over the writing area and
                swallow clicks. */}
            {covered && (
              <div
                aria-hidden
                onAnimationEnd={() => setCovered(false)}
                className="absolute inset-0 z-30 rounded-[3px] border border-black/50 [animation:coverLift_.55s_cubic-bezier(.4,.05,.2,1)_forwards] [backface-visibility:hidden] [transform-origin:top_center]"
                style={{
                  background:
                    "linear-gradient(158deg,var(--th-leather) 0%,var(--th-leather-mid) 55%,var(--th-leather-deep) 100%)",
                }}
              >
                <div className="absolute inset-x-10 top-14 rotate-[-0.8deg] border border-[var(--th-note-edge)]/50 bg-[var(--th-note)] px-4 py-3 shadow-[0_2px_6px_rgba(0,0,0,.5)]">
                  <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                    YOURS ALONE
                  </p>
                  <p className="typewriter mt-0.5 text-xl leading-tight text-[var(--th-ink)]">
                    Notepad
                  </p>
                </div>
              </div>
            )}

            {/* Wire binding along the top */}
            <div
              aria-hidden
              className="absolute -top-2 right-8 left-8 z-20 flex justify-between"
            >
              {RINGS.map((i) => (
                <span
                  key={i}
                  className="h-4 w-2 rounded-full bg-gradient-to-b from-[var(--th-note-rule)] to-[var(--th-label)] shadow-[0_1px_3px_rgba(0,0,0,.9)]"
                />
              ))}
            </div>

            <div
              className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[3px]"
              style={{ background: "linear-gradient(170deg,var(--th-page),var(--th-page-shade))" }}
            >
              <header className="flex items-start justify-between gap-3 px-5 pt-6 pb-2">
                <div>
                  <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                    KEPT ON THIS DEVICE ONLY
                  </p>
                  <h2 className="typewriter mt-0.5 text-lg tracking-[0.1em] text-[var(--th-ink)]">
                    YOUR NOTEPAD
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Put it down"
                  className="typewriter text-xl leading-none text-[var(--th-label)] hover:text-[var(--th-mark)]"
                >
                  ✕
                </button>
              </header>

              {/* Leaves */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--th-label)]/30 px-5 pb-2.5">
                {pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveId(p.id)}
                    className={`typewriter max-w-[9rem] truncate border px-2.5 py-1 text-[12px] tracking-[0.1em] transition ${
                      active?.id === p.id
                        ? "border-[var(--th-mark)] bg-[var(--th-mark)]/10 text-[var(--th-ink)]"
                        : "border-[var(--th-label)]/40 text-[var(--th-label)] hover:border-[var(--th-label)]"
                    }`}
                  >
                    {p.title || "Untitled"}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={addPage}
                  className="typewriter border border-dashed border-[var(--th-label)]/60 px-2.5 py-1 text-[12px] tracking-[0.1em] text-[var(--th-label)] transition hover:border-[var(--th-mark)] hover:text-[var(--th-mark)]"
                >
                  + LEAF
                </button>
              </div>

              {active ? (
                <>
                  <div className="flex items-center gap-2 px-5 pt-3">
                    <input
                      value={active.title}
                      onChange={(e) => edit({ title: e.target.value })}
                      maxLength={40}
                      aria-label="What this leaf is about"
                      className="typewriter min-w-0 flex-1 border-0 border-b border-dashed border-[var(--th-label)]/60 bg-transparent pb-1 text-[15px] tracking-[0.1em] text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removePage(active.id)}
                      className="typewriter shrink-0 text-[12px] tracking-[0.1em] text-[var(--th-mark)] underline underline-offset-4 hover:text-[var(--th-thread)]"
                    >
                      TEAR OUT
                    </button>
                  </div>

                  {/* The leaf. Rules are painted on the wrapper and the
                      textarea sits transparent on top, so the text lands on
                      the lines instead of floating between them. */}
                  <div className="relative min-h-0 flex-1">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${
                          RULE_PX - 1
                        }px, rgba(90,120,150,.34) ${RULE_PX - 1}px ${RULE_PX}px)`,
                        backgroundPosition: "0 12px",
                      }}
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-[3.4rem] w-px bg-[var(--th-thread)]/45"
                    />

                    <textarea
                      value={active.body}
                      onChange={(e) => edit({ body: e.target.value })}
                      spellCheck={false}
                      // Long cipher lines must scroll, not wrap — a wrapped
                      // line throws every column underneath it out of step.
                      wrap="off"
                      placeholder={
                        "NIYQQ LTUQJ FCUBH QUEC\nMERID IANME RIDIA NMER"
                      }
                      className="absolute inset-0 h-full w-full resize-none overflow-auto border-0 bg-transparent pr-5 pb-5 text-[15px] text-[var(--th-ink)] placeholder:text-[var(--th-ink)]/25 focus:outline-none"
                      style={{
                        fontFamily:
                          "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                        lineHeight: `${RULE_PX}px`,
                        paddingTop: "12px",
                        paddingLeft: "3.9rem",
                      }}
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
                  <p className="typewriter text-[13px] leading-relaxed tracking-[0.1em] text-[var(--th-label)]">
                    NOTHING WRITTEN DOWN YET.
                  </p>
                  <button
                    type="button"
                    onClick={addPage}
                    className="btn btn-primary mt-5"
                  >
                    START A LEAF
                  </button>
                  <p className="typewriter mt-6 max-w-xs text-[12px] leading-relaxed tracking-[0.12em] text-[var(--th-label)]">
                    THIS STAYS IN THIS BROWSER. THE OTHERS CAN&apos;T SEE IT,
                    AND IT WON&apos;T FOLLOW YOU TO ANOTHER DEVICE.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
