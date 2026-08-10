"use client";

import { useEffect, useRef, useState } from "react";

type VantaEffect = { destroy: () => void };

/**
 * Vanta.js FOG behind the start screen. Loaded lazily on the client only —
 * three.js is heavy and the effect is decorative. Falls back to an animated
 * CSS haze if WebGL is unavailable or the user prefers reduced motion.
 */
export default function FogBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const effectRef = useRef<VantaEffect | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // Checked in here rather than in the effect body so the only state
        // updates happen asynchronously, after the external system responds.
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;

        if (reduceMotion) {
          if (!cancelled) setFailed(true);
          return;
        }

        const THREE = await import("three");
        const FOG = (await import("vanta/dist/vanta.fog.min")).default as (
          opts: Record<string, unknown>,
        ) => VantaEffect;

        if (cancelled || !ref.current) return;

        effectRef.current = FOG({
          el: ref.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          highlightColor: 0x3a2f24,
          midtoneColor: 0x1c1713,
          lowlightColor: 0x000000,
          baseColor: 0x070605,
          blurFactor: 0.62,
          speed: 0.9,
          zoom: 0.7,
        });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      effectRef.current?.destroy();
      effectRef.current = null;
    };
  }, []);

  return (
    <>
      <div ref={ref} className="absolute inset-0" aria-hidden />
      {failed && (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,#2a231b_0%,#120e0b_45%,#050404_100%)]"
        />
      )}
    </>
  );
}
