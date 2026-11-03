"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";

type VantaEffect = { destroy: () => void };

/**
 * Vanta.js FOG behind the start screen. Loaded lazily on the client only —
 * three.js is heavy and the effect is decorative. Falls back to an animated
 * CSS haze if WebGL is unavailable or the user prefers reduced motion.
 *
 * There is no fog in the terminal. The brown was written for oiled wood and
 * lamplight and read as a sepia filter behind a CIA panel; a cold white one
 * replaced it and read as weather indoors. Drifting cloud belongs to a 1947
 * street, not to a room four floors underground — so that theme gets a still
 * gradient and none of three.js at all, which it also does not pay for.
 */
export default function FogBackground() {
  const { theme } = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  const effectRef = useRef<VantaEffect | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Nothing to load outside 1947 — see the note above. Bailing here
    // rather than at the top of the component keeps the hook order stable.
    if (theme !== "noir") return;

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
          // Bright for a night scene on purpose. Two layers sit on top of
          // this — a vignette that reaches 90% black at the edge, and grain
          // that multiplies — so anything mixed at "lamplight" level lands
          // on screen as near-black. These are the values *before* that toll.
          highlightColor: 0xc2a171,
          midtoneColor: 0x745c38,
          lowlightColor: 0x1a140e,
          baseColor: 0x0b0908,
          // Low blur keeps the banks' edges. Blurred fog reads as a gradient
          // even while it's moving, which is what made it look switched off.
          blurFactor: 0.36,
          speed: 1.2,
          zoom: 0.85,
        });
      } catch (err) {
        // The haze fallback is deliberate, but a silent one hides a broken
        // effect indefinitely — this failing is how the fog went missing
        // without anybody seeing a reason for it.
        console.error("[mn] fog effect failed, falling back to the haze:", err);
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      effectRef.current?.destroy();
      effectRef.current = null;
    };
  }, [theme]);

  // The other worlds' ground: a still gradient in their own colours, no
  // cloud in it. The Indian themes have their own weather (leaves, rain).
  if (theme !== "noir") {
    return (
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,var(--th-night-soft)_0%,var(--th-night)_55%,var(--th-night)_100%)]"
      />
    );
  }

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
