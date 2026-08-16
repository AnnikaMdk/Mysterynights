"use client";

/**
 * One-shot sound effects.
 *
 * Kept separate from the music in Ambience.tsx: these fire on a click, which
 * is already the gesture browsers demand before playing anything, so they
 * never need unlocking.
 *
 * Each sound keeps a small pool of already-loaded elements. The previous
 * version cloned a cached element at the moment of playing, and a clone
 * inherits the src but none of the buffered audio — so every effect paid for
 * a fresh network load before it made a sound, which landed it about a
 * second behind the thing that triggered it. Priming the pool up front is
 * what makes it immediate; the pool is what lets two plays overlap instead
 * of one cutting the other short.
 */

const cache = new Map<string, HTMLAudioElement[]>();

/** Enough for a quick repeat to overlap, few enough to be free to hold. */
const POOL_SIZE = 3;

export const SFX = {
  pageFlip: "/audio/pageflip.mp3",
  pageTear: "/audio/page-tear.mp3",
} as const;

function poolFor(src: string): HTMLAudioElement[] {
  let pool = cache.get(src);
  if (!pool) {
    pool = Array.from({ length: POOL_SIZE }, () => {
      const node = new Audio(src);
      node.preload = "auto";
      // Fetch now rather than at the first play. Loading needs no gesture —
      // only playing does — so this is safe to do on mount.
      node.load();
      return node;
    });
    cache.set(src, pool);
  }
  return pool;
}

/**
 * Pull every effect into memory. Call once, early — otherwise the first play
 * of each sound is still the slow one.
 */
export function primeSfx() {
  if (typeof window === "undefined") return;
  try {
    for (const src of Object.values(SFX)) poolFor(src);
  } catch {
    /* no audio in this browser — playSfx will no-op too */
  }
}

export function playSfx(src: string, volume = 0.5) {
  if (typeof window === "undefined") return;

  try {
    const pool = poolFor(src);
    // Anything not currently sounding. If they're all busy, take the oldest
    // and restart it — better a clipped repeat than a dropped one.
    const node = pool.find((n) => n.paused || n.ended) ?? pool[0];

    node.volume = Math.min(1, Math.max(0, volume));
    node.currentTime = 0;

    // A missing file, or a browser that isn't ready, shouldn't break the turn
    // — but it shouldn't vanish either. Silence with no reason for it is hard
    // to tell apart from the sound never having been asked for.
    node.play().catch((err) => {
      console.error(`[mn] could not play ${src}:`, err);
    });
  } catch (err) {
    console.error(`[mn] no audio available for ${src}:`, err);
  }
}
