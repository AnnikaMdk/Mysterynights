"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import FilePage from "./FilePage";
import { useSettings } from "@/lib/settings";
import { playSfx, SFX } from "@/lib/sfx";
import type { Folder, FolderPage } from "@/lib/types";

const FLIP_MS = 760;

/** Paper eases: quick to lift, slow to settle. */
const FLIP_EASE = "cubic-bezier(.36,.06,.28,1)";

type Dir = "next" | "prev";
type Anim = { from: number; to: number; dir: Dir } | null;

/**
 * Every layer of the turn shares one timeline. Going back is the same
 * animation played in reverse, so the shading stays in step with the sheet
 * without a second set of keyframes.
 */
function turnAnim(name: string, dir: Dir): React.CSSProperties {
  return {
    animationName: name,
    animationDuration: `${FLIP_MS}ms`,
    animationTimingFunction: FLIP_EASE,
    animationFillMode: "forwards",
    animationDirection: dir === "next" ? "normal" : "reverse",
  };
}

/**
 * Page-turn viewer for a dossier.
 *
 * Hand-rolled with CSS 3D rather than react-pageflip: that package targets
 * React 17, and under React 19 it duplicates its children and never unhides
 * the first page. The turn here is a single leaf rotating about the spine,
 * with the destination page sitting underneath it.
 */
export default function FileBook({
  folder,
  pages,
}: {
  folder: Folder;
  pages: FolderPage[];
}) {
  const { settings } = useSettings();
  const [current, setCurrent] = useState(0);
  const [anim, setAnim] = useState<Anim>(null);
  const timer = useRef<number | undefined>(undefined);

  const total = pages.length;

  const go = useCallback(
    (dir: "next" | "prev") => {
      if (anim) return; // one turn at a time
      const to = dir === "next" ? current + 1 : current - 1;
      if (to < 0 || to >= total) return;

      if (settings.sfx) playSfx(SFX.pageFlip, settings.volume);

      if (!settings.pageFlip) {
        setCurrent(to);
        return;
      }

      setAnim({ from: current, to, dir });
      timer.current = window.setTimeout(() => {
        setCurrent(to);
        setAnim(null);
      }, FLIP_MS);
    },
    [anim, current, total, settings.pageFlip, settings.sfx, settings.volume],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go("next");
      if (e.key === "ArrowLeft") go("prev");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (total === 0) {
    return (
      <div className="paper grain mx-auto max-w-md p-8 text-center">
        <p className="dossier-body relative z-10">
          This folder is empty. Add rows to folder_pages in Supabase.
        </p>
      </div>
    );
  }

  // The leaf that moves, and the page revealed underneath it.
  const movingIndex = anim ? (anim.dir === "next" ? anim.from : anim.to) : null;
  const baseIndex = anim ? (anim.dir === "next" ? anim.to : anim.from) : current;

  const renderPage = (i: number) => (
    <FilePage
      page={pages[i]}
      folder={folder}
      pageNumber={i + 1}
      totalPages={total}
    />
  );

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative w-[min(26rem,86vw)] [perspective:1800px]"
        style={{ aspectRatio: "3 / 4" }}
      >
        {/* Spine shadow, so the leaf looks bound on the left */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1 z-30 w-4 bg-gradient-to-r from-black/55 to-transparent"
        />

        {/* Page underneath */}
        <div className="absolute inset-0 shadow-[0_30px_70px_rgba(0,0,0,.85)]">
          {renderPage(baseIndex)}
          {/* Shadow thrown across it by the sheet that's moving */}
          {anim && (
            <div
              aria-hidden
              style={turnAnim("leafCast", anim.dir)}
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent"
            />
          )}
        </div>

        {/* The turning sheet. Two faces, because a page you can see through
            reads as a dissolve rather than a turn. */}
        {anim && movingIndex !== null && (
          <div
            className="absolute inset-0 origin-left [transform-style:preserve-3d]"
            style={turnAnim("leafTurn", anim.dir)}
          >
            {/* Printed side */}
            <div className="absolute inset-0 [backface-visibility:hidden]">
              {renderPage(movingIndex)}
              <div
                aria-hidden
                style={turnAnim("leafFrontShade", anim.dir)}
                className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/80 via-black/30 to-black/10"
              />
            </div>

            {/* Blank reverse of the same sheet */}
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <div className="paper h-full w-full">
                {/* faint ghost of the ink bleeding through the back */}
                <div
                  aria-hidden
                  className="absolute inset-6 opacity-[0.06] [background-image:repeating-linear-gradient(0deg,#2c231a_0,#2c231a_1px,transparent_1px,transparent_9px)]"
                />
              </div>
              <div
                aria-hidden
                style={turnAnim("leafBackShade", anim.dir)}
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-black/10"
              />
            </div>
          </div>
        )}

        {/* Click the right half to go on, the left half to go back */}
        <button
          type="button"
          aria-label="Previous page"
          onClick={() => go("prev")}
          disabled={current === 0 || !!anim}
          className="absolute inset-y-0 left-0 z-40 w-1/3 cursor-w-resize disabled:cursor-default"
        />
        <button
          type="button"
          aria-label="Next page"
          onClick={() => go("next")}
          disabled={current >= total - 1 || !!anim}
          className="absolute inset-y-0 right-0 z-40 w-1/3 cursor-e-resize disabled:cursor-default"
        />
      </div>

      {/* Controls */}
      <div className="mt-6 flex items-center gap-5">
        <button
          type="button"
          onClick={() => go("prev")}
          disabled={current === 0}
          className="typewriter border border-[#8a6a2e] px-5 py-2 text-[11px] tracking-[0.22em] text-[#d8b268] transition hover:bg-[#8a6a2e]/20 disabled:opacity-30"
        >
          ‹ BACK
        </button>
        <span className="typewriter min-w-[5rem] text-center text-[11px] tracking-[0.2em] text-[#8a7b60]">
          {current + 1} / {total}
        </span>
        <button
          type="button"
          onClick={() => go("next")}
          disabled={current >= total - 1}
          className="typewriter border border-[#8a6a2e] px-5 py-2 text-[11px] tracking-[0.22em] text-[#d8b268] transition hover:bg-[#8a6a2e]/20 disabled:opacity-30"
        >
          NEXT ›
        </button>
      </div>

      <p className="typewriter mt-3 text-[9px] tracking-[0.2em] text-[#6b5f4a]">
        CLICK THE EDGE OF THE PAGE, OR USE ← →
      </p>
    </div>
  );
}
