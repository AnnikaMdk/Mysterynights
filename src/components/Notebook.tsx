"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/components/SessionProvider";
import { useSettings } from "@/lib/settings";
import { playSfx, SFX } from "@/lib/sfx";
import { blankPage, useNotebook, type NotebookPage } from "@/lib/notebook";

/**
 * The operative's notepad. Private, local, and never sent anywhere — the
 * board is where the table thinks together, this is where you think alone.
 *
 * Ruled rather than blank because its real job is working a Vigenère by
 * hand: you write the keyword under the ciphertext and the columns have to
 * line up. RULE_PX is therefore load-bearing — it is both the spacing of the
 * printed rules and the line-height of the text sitting on them, and the two
 * drifting apart is immediately obvious.
 */
const RULE_PX = 28;

export default function Notebook() {
  const { session } = useSession();
  const { settings } = useSettings();
  const { pages, write } = useNotebook(session?.id ?? null);

  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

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
      {/* Sits directly under the field-kit stud, same brass. */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Your notepad"
        aria-expanded={open}
        className="fixed top-[4.25rem] right-4 z-[60] grid h-11 w-11 place-items-center rounded-full border border-[#8a6a2e] bg-gradient-to-br from-[#4a3a1c] to-[#221909] text-[#d8b268] shadow-[0_2px_10px_rgba(0,0,0,.7)] transition hover:from-[#5d4823] hover:text-[#f0d59a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b268] sm:top-[4.75rem] sm:right-5"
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

      {open && (
        <>
          <button
            type="button"
            aria-label="Close the notepad"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[65] cursor-default bg-black/60"
          />

          <aside className="animate-[riseIn_.3s_ease-out] fixed inset-y-0 right-0 z-[66] flex w-full max-w-lg flex-col border-l border-[#8a6a2e]/40 bg-[#12100d] shadow-[-20px_0_60px_rgba(0,0,0,.8)]">
            <header className="flex items-center justify-between gap-3 border-b border-[#8a6a2e]/30 px-5 py-4">
              <div>
                <p className="typewriter text-[10px] tracking-[0.28em] text-[#8a7b60]">
                  KEPT ON THIS DEVICE ONLY
                </p>
                <h2 className="typewriter mt-0.5 text-lg tracking-[0.14em] text-[#e8dcc4]">
                  YOUR NOTEPAD
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="typewriter text-xl leading-none text-[#8a7b60] hover:text-[#d8b268]"
              >
                ✕
              </button>
            </header>

            {/* Leaves */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#8a6a2e]/20 px-4 py-2.5">
              {pages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveId(p.id)}
                  className={`typewriter max-w-[9rem] truncate border px-2.5 py-1 text-[10px] tracking-[0.1em] transition ${
                    active?.id === p.id
                      ? "border-[#d8b268] bg-[#8a6a2e]/25 text-[#ffe9bd]"
                      : "border-[#4a3a2a] text-[#8a7b60] hover:border-[#8a6a2e]"
                  }`}
                >
                  {p.title || "Untitled"}
                </button>
              ))}
              <button
                type="button"
                onClick={addPage}
                className="btn btn-ghost btn-sm"
              >
                + LEAF
              </button>
            </div>

            {active ? (
              <>
                <div className="flex items-center gap-2 px-4 pt-3">
                  <input
                    value={active.title}
                    onChange={(e) => edit({ title: e.target.value })}
                    maxLength={40}
                    aria-label="What this leaf is about"
                    className="typewriter min-w-0 flex-1 border-0 border-b border-dashed border-[#6b5836]/70 bg-transparent pb-1 text-[13px] tracking-[0.1em] text-[#e8dcc4] focus:border-[#d8b268] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removePage(active.id)}
                    className="typewriter shrink-0 text-[9px] tracking-[0.14em] text-[#7d1f16] underline underline-offset-4 hover:text-[#b4231a]"
                  >
                    TEAR OUT
                  </button>
                </div>

                {/* The leaf itself. The rules are painted on the wrapper and
                    the textarea sits transparent on top, so the text lands on
                    the lines instead of floating between them. */}
                <div className="min-h-0 flex-1 p-4">
                  <div
                    className="relative h-full overflow-hidden rounded-[2px] shadow-[0_10px_30px_rgba(0,0,0,.6)]"
                    style={{
                      background: "linear-gradient(170deg,#f3ead3,#e4d7b8)",
                    }}
                  >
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
                    {/* Margin rule */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-[2.6rem] w-px bg-[#b4231a]/45"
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
                      className="absolute inset-0 h-full w-full resize-none overflow-auto border-0 bg-transparent pr-4 pb-4 text-[13px] text-[#2c231a] placeholder:text-[#2c231a]/25 focus:outline-none"
                      style={{
                        fontFamily:
                          "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                        lineHeight: `${RULE_PX}px`,
                        paddingTop: "12px",
                        paddingLeft: "3.1rem",
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <p className="typewriter text-[11px] leading-relaxed tracking-[0.16em] text-[#6b5f4a]">
                  NOTHING WRITTEN DOWN YET.
                </p>
                <button
                  type="button"
                  onClick={addPage}
                  className="btn btn-primary mt-5"
                >
                  START A LEAF
                </button>
                <p className="typewriter mt-6 text-[9px] leading-relaxed tracking-[0.12em] text-[#5c5344]">
                  THIS STAYS IN THIS BROWSER. THE OTHERS CAN&apos;T SEE IT, AND
                  IT WON&apos;T FOLLOW YOU TO ANOTHER DEVICE.
                </p>
              </div>
            )}
          </aside>
        </>
      )}
    </>
  );
}
