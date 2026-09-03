"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSettings } from "@/lib/settings";
import { primeSfx } from "@/lib/sfx";

/**
 * Background sound.
 *
 * Three things make this fiddly, and all three are handled here:
 *
 *  1. Browsers refuse to play audio until the user has interacted with the
 *     page, so the first play attempt is deferred to the first click or key.
 *  2. It lives in the root layout, above the router, so walking between
 *     screens doesn't restart the track.
 *  3. Tracks are optional. If the file isn't there the whole thing goes
 *     quiet instead of throwing.
 */

/** Drop your own files at these paths. Missing ones are simply skipped. */
const TRACKS = {
  door: "/audio/theme.mp3", // start screen, login, case selection
  work: "/audio/ambience.mp3", // desk, dossiers, pinboard
} as const;

const FADE_MS = 900;

/** A track opens at full volume, then drops back to sit under the room. */
const SETTLE_AFTER_MS = 10_000;
const SETTLE_TO = 0.5;

function trackFor(pathname: string) {
  if (pathname === "/" || pathname.startsWith("/login") || pathname.startsWith("/storylines")) {
    return TRACKS.door;
  }
  return TRACKS.work;
}

export default function Ambience() {
  const pathname = usePathname();

  // The one-shots live here too, in the sense that this is the only audio
  // component mounted above the router. Fetching them now rather than at the
  // first click is what keeps a page turn or a tear from arriving late.
  useEffect(() => {
    primeSfx();
  }, []);

  const { settings } = useSettings();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRef = useRef<number | undefined>(undefined);
  const settleRef = useRef<number | undefined>(undefined);
  // Whether the current track has already dropped to its background level.
  // A ref, so nudging the volume slider doesn't make it swell up again.
  const settledRef = useRef(false);
  const [unlocked, setUnlocked] = useState(false);
  const [missing, setMissing] = useState(false);

  const wanted = trackFor(pathname);
  const target = settings.music ? settings.volume : 0;

  // One element for the life of the app.
  useEffect(() => {
    const el = new Audio();
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    // A missing file shouldn't look like a crash.
    el.addEventListener("error", () => setMissing(true));
    audioRef.current = el;

    return () => {
      el.pause();
      el.src = "";
      audioRef.current = null;
      window.clearTimeout(settleRef.current);
    };
  }, []);

  // Browsers won't let anything play until the user has touched the page.
  useEffect(() => {
    if (unlocked) return;

    const unlock = () => setUnlocked(true);
    const opts = { once: true, passive: true } as const;

    window.addEventListener("pointerdown", unlock, opts);
    window.addEventListener("keydown", unlock, opts);
    window.addEventListener("touchstart", unlock, opts);

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, [unlocked]);

  // Swap tracks when the screen changes, and fade rather than cut.
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !unlocked) return;

    let cancelled = false;

    function fadeTo(to: number, then?: () => void) {
      window.clearInterval(fadeRef.current);
      const from = el!.volume;
      const steps = Math.max(1, Math.round(FADE_MS / 40));
      let i = 0;

      fadeRef.current = window.setInterval(() => {
        if (cancelled) return;
        i += 1;
        const v = from + (to - from) * (i / steps);
        el!.volume = Math.min(1, Math.max(0, v));
        if (i >= steps) {
          window.clearInterval(fadeRef.current);
          then?.();
        }
      }, 40);
    }

    /** Ten seconds in, drop under the room and stay there. */
    function scheduleSettle() {
      window.clearTimeout(settleRef.current);
      settleRef.current = window.setTimeout(() => {
        if (cancelled) return;
        settledRef.current = true;
        fadeTo(target * SETTLE_TO);
      }, SETTLE_AFTER_MS);
    }

    if (target === 0) {
      window.clearTimeout(settleRef.current);
      fadeTo(0, () => el.pause());
      return () => {
        cancelled = true;
      };
    }

    const needsSwap = !el.src.endsWith(wanted);

    if (needsSwap) {
      fadeTo(0, () => {
        if (cancelled) return;
        el.src = wanted;
        setMissing(false);
        // A new track opens at full and settles on its own clock.
        settledRef.current = false;
        el.play()
          .then(() => {
            if (cancelled) return;
            fadeTo(target);
            scheduleSettle();
          })
          .catch(() => {
            /* blocked or missing — stay silent */
          });
      });
    } else {
      if (el.paused) {
        el.play().catch(() => {});
      }
      // Already settled? Go straight to the quieter level, so changing the
      // volume mid-track adjusts it rather than swelling back up.
      if (settledRef.current) {
        fadeTo(target * SETTLE_TO);
      } else {
        fadeTo(target);
        scheduleSettle();
      }
    }

    return () => {
      cancelled = true;
      window.clearInterval(fadeRef.current);
      window.clearTimeout(settleRef.current);
    };
  }, [wanted, target, unlocked]);

  // Nothing to render; the hint below only shows when a file is absent so you
  // can tell "no music yet" apart from "music is broken".
  if (!missing || !settings.music || !unlocked) return null;

  return (
    <p className="typewriter pointer-events-none fixed bottom-3 left-3 z-[70] text-[9px] tracking-[0.14em] text-[var(--th-panel)]">
      NO TRACK AT {wanted}
    </p>
  );
}
