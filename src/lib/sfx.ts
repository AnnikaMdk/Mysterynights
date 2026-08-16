"use client";

/**
 * One-shot sound effects.
 *
 * Kept separate from the music in Ambience.tsx: these fire on a click, which
 * is already the gesture browsers demand before playing anything, so they
 * never need unlocking.
 *
 * Each play uses a clone of a cached element, so turning pages quickly
 * overlaps the sounds instead of cutting the previous one short.
 */

const cache = new Map<string, HTMLAudioElement>();

export const SFX = {
  pageFlip: "/audio/pageflip.mp3",
  pageTear: "/audio/page-tear.mp3",
} as const;

export function playSfx(src: string, volume = 0.5) {
  if (typeof window === "undefined") return;

  try {
    let base = cache.get(src);
    if (!base) {
      base = new Audio(src);
      base.preload = "auto";
      cache.set(src, base);
    }

    const node = base.cloneNode(true) as HTMLAudioElement;
    node.volume = Math.min(1, Math.max(0, volume));
    // A missing file, or a browser that isn't ready, shouldn't break the turn.
    node.play().catch(() => {});
  } catch {
    /* no audio available — carry on silently */
  }
}
