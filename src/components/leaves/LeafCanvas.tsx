"use client";

import { useEffect, useRef } from "react";
import { leafSprites, type LeafPalette } from "./paint";
import { advance, draw, makeScene, PASS_SECONDS } from "./sim";
import type { Theme } from "@/lib/theme";

/**
 * Greens per theme. Old India is sage, olive and leaf green, as in a
 * pichwai; modern India is deeper and cooler. Never one flat colour.
 */
const PALETTES: Partial<Record<Theme, LeafPalette>> = {
  pichwai: {
    greens: [[82, 30, 34], [74, 34, 40], [92, 24, 30], [68, 38, 44], [100, 20, 36], [60, 34, 38]],
    age: [42, 52, 52],
    veins: 0.9,
  },
  bazaar: {
    greens: [[138, 34, 26], [124, 30, 30], [150, 30, 22], [110, 32, 32], [160, 24, 26], [96, 30, 28]],
    age: [36, 60, 44],
    veins: 0.8,
  },
};

/**
 * One canvas of leaves over the whole screen.
 *
 * `pass` is a page transition: it plays once, lays a veil of page colour
 * under the leaves while they are thickest, and is gone in under two
 * seconds. `drift` is ambience: a few leaves, slowly, for as long as the
 * screen is open. Neither takes a click; the page underneath stays usable.
 *
 * `at` freezes the scene at a moment, in milliseconds. It exists for the
 * theme preview, so a frame can be looked at.
 */
export default function LeafCanvas({
  theme,
  mode,
  at,
  className = "",
}: {
  theme: Theme;
  mode: "pass" | "drift";
  at?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const palette = PALETTES[theme];
    if (!canvas || !palette) return;
    const g = canvas.getContext("2d");
    if (!g) return;

    // Reduced motion: no pass at all, and the ambience holds still.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still && mode === "pass") return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      return { w, h };
    };
    let { w, h } = size();
    const sprites = leafSprites(theme, palette, dpr);
    const scene = makeScene(w, h, sprites.length, mode, mode === "pass" ? Math.floor(Math.random() * 1e6) : 5);
    const veil = getComputedStyle(document.documentElement).getPropertyValue("--th-night").trim() || null;

    if (at !== undefined || still) {
      advance(scene, (at ?? 0) / 1000);
      draw(g, scene, sprites, veil, dpr);
      return;
    }

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // A tab in the background comes back to a jump, not a burst of catch-up.
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      advance(scene, dt);
      draw(g, scene, sprites, veil, dpr);
      if (mode === "pass" && scene.t >= PASS_SECONDS) {
        g.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onResize = () => {
      ({ w, h } = size());
      scene.w = w;
      scene.h = h;
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [theme, mode, at]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 h-full w-full ${className}`} />;
}
