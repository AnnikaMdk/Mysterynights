"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * A theme's opening, played by the scroll, ending on the front door: the
 * same words and buttons as every other theme's.
 *
 * Modern India (RAHASYA_NAGAR): standing by the line at night in the rain,
 * a signal goes red then green, a WAM-4 and its coaches rush past, and you
 * walk onto the platform to wait for the next train.
 *
 * Old India (TEMPLE_WALK): at dusk under a banyan, through a stone
 * gateway, past a lotus pond with floating diyas and a peacock, to stand
 * before a temple's bell gate. Leaves drift down the whole way.
 *
 * Each shot is a run of frames rendered from 3D models (credited in
 * docs/themes/indian/README.md), drawn to a canvas that sticks to the
 * screen while the tall section scrolls under it. Frames load a few at a
 * time, the first and then a spread across the shot, so scrolling works
 * before they have all arrived.
 *
 * Reduced motion: the last frame, still, with the name and the buttons.
 */

/** A filmed shot: where its frames are, how many, and how far through the
 * scroll the front door comes up. */
export type Film = { dir: string; prefix: string; frames: number; arrive: number };

export const RAHASYA_NAGAR: Film = { dir: "/themes/bazaar/rahasya/opening/", prefix: "f", frames: 208, arrive: 0.93 };
export const TEMPLE_WALK: Film = { dir: "/themes/pichwai/opening/", prefix: "pw", frames: 210, arrive: 0.92 };

export default function Hero({
  film,
  enter,
  signedIn,
  onEnter,
  onQuit,
}: {
  film: Film;
  enter: string;
  signedIn: string;
  onEnter: () => void;
  onQuit: () => void;
}) {
  const root = useRef<HTMLElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const canvas = ref.current;
    if (!el || !canvas) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const imgs: (HTMLImageElement | null)[] = new Array(film.frames).fill(null);
    let want = reduce ? film.frames - 1 : 0;
    let shown = -1;
    let alive = true;

    // The nearest frame that has arrived, drawn to cover the screen.
    const nearest = () => {
      for (let k = 0; k < film.frames; k++) {
        if (want - k >= 0 && imgs[want - k]) return want - k;
        if (want + k < film.frames && imgs[want + k]) return want + k;
      }
      return -1;
    };
    const draw = () => {
      const i = nearest();
      if (i < 0 || i === shown) return;
      shown = i;
      const im = imgs[i]!;
      const W = canvas.width,
        H = canvas.height;
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const w = im.naturalWidth * s,
        h = im.naturalHeight * s;
      g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    };

    const size = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * d);
      canvas.height = Math.round(canvas.clientHeight * d);
      shown = -1;
      draw();
    };

    // Load order: the frame needed now, then every 16th, every 4th, the rest.
    const order: number[] = [want];
    for (const step of [16, 4, 1])
      for (let i = 0; i < film.frames; i += step)
        if (!order.includes(i)) order.push(i);
    let next = 0;
    const pull = () => {
      if (!alive || next >= order.length) return;
      const i = order[next++];
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        if (!alive) return;
        imgs[i] = im;
        shown = -1;
        draw();
        pull();
      };
      im.onerror = pull;
      im.src = `${film.dir}${film.prefix}${String(i).padStart(3, "0")}.webp`;
    };
    for (let k = 0; k < 4; k++) pull();

    size();
    window.addEventListener("resize", size);

    const ctx = gsap.context(() => {
      if (reduce) {
        el.classList.add("rn-arrived");
        return;
      }
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.7,
        onUpdate: (self) => {
          const p = self.progress;
          want = Math.min(film.frames - 1, Math.round(p * (film.frames - 1)));
          draw();
          el.classList.toggle("rn-moving", p > 0.01);
          el.classList.toggle("rn-arrived", p >= film.arrive);
        },
      });
    }, el);

    return () => {
      alive = false;
      ctx.revert();
      window.removeEventListener("resize", size);
    };
  }, [film]);

  return (
    <section ref={root} className="rn-hero">
      <div className="rn-hero-stick">
        <canvas ref={ref} aria-hidden className="rn-hero-film" />
        <div className="rn-hero-title">
          <h1 aria-label="Mystery Nights" className="rn-hero-name">
            {[..."MYSTERY NIGHTS"].map((ch, i) =>
              ch === " " ? (
                <span key={i} aria-hidden className="rn-hero-gap" />
              ) : (
                <span
                  key={i}
                  aria-hidden
                  className="rn-hero-letter"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  {ch}
                </span>
              ),
            )}
          </h1>
          <p className="rn-hero-line">
            SOMEBODY IS ALWAYS LYING. EVERYTHING ELSE FOLLOWS FROM THAT.
          </p>
          <div className="rn-hero-way">
            <button
              type="button"
              onClick={onEnter}
              className="btn btn-primary min-w-[13rem] py-3 text-sm"
            >
              {enter}
            </button>
            <button
              type="button"
              onClick={onQuit}
              className="btn btn-ghost min-w-[13rem] py-3 text-sm"
            >
              QUIT
            </button>
            <p className="typewriter h-4 text-[13px] text-[var(--th-mute)]">
              {signedIn}
            </p>
          </div>
        </div>
        <span aria-hidden className="rn-hero-cue" />
      </div>
    </section>
  );
}
