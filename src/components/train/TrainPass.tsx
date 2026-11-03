"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ROOF, station, train } from "./paint";
import { isScreenLoading, onScreenLoading } from "@/lib/screenReady";

/**
 * Modern India's way between screens: a local train rushes past the
 * platform, in five stages.
 *
 *   departure  the screen dims
 *   approach   the cab's nose comes in, headlights first, its light on the
 *              wet platform
 *   full pass  seven coaches: lit windows, open doors, people, bogies
 *   clearance  the rear cab leaves; its red lamps linger a moment
 *   reveal     the dark lifts onto the new screen
 *
 * Behind the train the screen is the station at night (paint.js), so the
 * page never shows through. Motion blur is a few copies averaged along the
 * track, short enough that every window stays its own rectangle.
 *
 * If the new screen has not finished loading when the train has gone
 * (src/lib/screenReady.ts), you wait on board instead: a coach, faint,
 * gently rocking, with its display saying the next screen is arriving.
 * After ten seconds it says the screen is slow, and offers to try again.
 *
 * Going back runs the train the other way. There is only ever one train:
 * a new screen opened while one is passing starts it again from the dark,
 * rather than laying a second over it. Reduced motion gets a plain dark
 * fade.
 */

const DIM = 0.14;
const ENTER = 0.04;
const PASS = 1.1;
const LINGER = 0.16;
const REVEAL = 0.18;
const T = DIM + PASS + LINGER + REVEAL;

type Sprite = { c: HTMLCanvasElement; w: number; h: number };

let running = false;

export default function TrainPass({ pathname, dir }: { pathname: string; dir: 1 | -1 }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [aboard, setAboard] = useState<"off" | "on" | "slow">("off");

  // The first dark frame goes on before the browser paints, so the new
  // screen never flashes up ahead of the train.
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas || running) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    const d = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * d);
    canvas.height = Math.round(window.innerHeight * d);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = "rgba(11, 7, 9, 0.35)";
    g.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }, [pathname]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || running) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    running = true;

    const d = Math.min(1.5, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    // A window with no size (hidden, or mid-resize) gets no train.
    if (W < 50 || H < 50) {
      running = false;
      return;
    }
    let raf = 0;
    const timers: number[] = [];
    let unsub: (() => void) | null = null;
    let finished = false;

    const clear = () => {
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, W, H);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      clear();
      running = false;
    };

    // Not loaded yet: go on board until it is.
    const wait = () => {
      setAboard("on");
      timers.push(window.setTimeout(clear, 320));
      timers.push(window.setTimeout(() => setAboard((a) => (a === "on" ? "slow" : a)), 10000));
      const check = () => {
        if (isScreenLoading()) return;
        unsub?.();
        unsub = null;
        setAboard("off");
        timers.push(window.setTimeout(finish, 420));
      };
      unsub = onScreenLoading(check);
      check();
    };

    // Reduced motion: a dark fade, and the coach if the screen is slow.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = "#0b0709";
      g.fillRect(0, 0, W, H);
      timers.push(
        window.setTimeout(() => {
          if (isScreenLoading()) wait();
          else finish();
        }, 260),
      );
      return () => {
        timers.forEach(clearTimeout);
        unsub?.();
        running = false;
      };
    }

    // A transition must never take a screen down with it: if the painting
    // fails for any reason, there is simply no train this time.
    let coaches: Sprite[];
    let st: { c: HTMLCanvasElement; fy: number };
    try {
      coaches = train(H, dir);
      st = station(W, H);
    } catch (err) {
      console.error("[mn] the train could not be drawn", err);
      finish();
      return;
    }
    const top = H * ROOF;
    const GAP = H * 0.035;
    const len = coaches.reduce((a, s) => a + s.w, 0) + GAP * (coaches.length - 1);
    // Positions are worked out as if the train ran right to left; mx()
    // turns them round for a train running the other way.
    const mx = (x: number, w = 0) => (dir === 1 ? x : W - x - w);
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    const start = performance.now();
    let prev: number | null = null;
    let decided = false;

    // If the browser stops drawing part way (a hidden tab), never leave a
    // train standing on the screen.
    timers.push(
      window.setTimeout(() => {
        if (decided) return;
        decided = true;
        cancelAnimationFrame(raf);
        if (isScreenLoading()) wait();
        else finish();
      }, T * 1000 + 700),
    );

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, W, H);

      // The head of the train. Its speed follows a + b·sin(πk): already
      // moving as it comes in, fastest through the middle, a little slower
      // as the last coach goes. Never a constant slide, never a jump.
      const k = clamp((t - DIM + ENTER) / PASS);
      const travel = W + len + 60;
      const A = 1;
      const B = 2.6;
      const e = (A * k + (B * (1 - Math.cos(Math.PI * k))) / Math.PI) / (A + (2 * B) / Math.PI);
      const head = W + 30 - e * travel;
      const v = prev === null ? 0 : Math.abs(head - prev);
      prev = head;

      // 1. Departure: the screen dims.
      if (t < DIM) {
        g.fillStyle = `rgba(8, 4, 6, ${0.35 + 0.25 * (t / DIM)})`;
        g.fillRect(0, 0, W, H);
        raf = requestAnimationFrame(frame);
        return;
      }

      const close = k > 0.02 && k < 0.98;
      const shake = close ? 1.6 : 0;
      const sx = (Math.random() - 0.5) * shake;
      const sy = (Math.random() - 0.5) * shake;

      // The station, fading in as the train arrives and out once it has gone.
      const cover = k >= 1 ? clamp(1 - (t - DIM - PASS - LINGER) / REVEAL) : clamp((t - DIM) / 0.06);
      g.globalAlpha = k >= 1 ? cover : 0.6 + 0.4 * cover;
      g.drawImage(st.c, sx, sy, W, H);
      g.globalAlpha = 1;

      // 2. Approach: the headlight's beam on the wet platform.
      if (head > 0 && head < W + 30) {
        const near = 1 - head / W;
        const hx = mx(head);
        const beam = g.createLinearGradient(hx, 0, mx(head - W * 0.6), 0);
        beam.addColorStop(0, `rgba(255, 240, 210, ${0.35 * near})`);
        beam.addColorStop(1, "rgba(255, 200, 140, 0)");
        g.fillStyle = beam;
        g.fillRect(0, st.fy, W, H - st.fy);
        const ly = top + coaches[0].h * 0.58;
        const glare = g.createRadialGradient(hx, ly, 0, hx, ly, H * 0.35);
        glare.addColorStop(0, `rgba(255, 250, 230, ${0.55 * near})`);
        glare.addColorStop(1, "rgba(255, 230, 180, 0)");
        g.fillStyle = glare;
        g.fillRect(0, 0, W, H);
      }

      // 3. The coaches, with a short blur along the line of travel.
      const blur = Math.min(v * 0.9, W * 0.03);
      const N = 7;
      const rock = Math.sin(t * 44) * 1.2;
      let x = head;
      for (let i = 0; i < coaches.length; i++) {
        const s = coaches[i];
        if (x < W + 10 && x + s.w > -10) {
          for (let j = 0; j < N; j++) {
            g.globalAlpha = 1 / (j + 1);
            g.drawImage(s.c, mx(x + (j / (N - 1)) * blur, s.w) + sx, top + sy + rock * (i % 2 ? 1 : -1), s.w, s.h);
          }
          g.globalAlpha = 1;
          // Its windows, reflected in the wet platform.
          g.save();
          g.globalAlpha = 0.16;
          g.translate(0, st.fy + (H - st.fy) * 0.25);
          g.scale(1, -0.32);
          g.drawImage(s.c, mx(x + blur * 0.5, s.w), -s.h * 0.75, s.w, s.h);
          g.restore();
          // The gap and the folded bellows to the next coach.
          if (i < coaches.length - 1) {
            const gx = x + s.w;
            g.fillStyle = "#0a0608";
            g.fillRect(mx(gx, GAP) + sx, top + s.h * 0.1 + sy, GAP, s.h * 0.78);
            g.fillStyle = "rgba(255,255,255,0.05)";
            for (let f = 0; f < 4; f++) g.fillRect(mx(gx + (GAP * f) / 4, 2) + sx, top + s.h * 0.1 + sy, 2, s.h * 0.78);
          }
        }
        x += s.w + GAP;
      }
      const tail = x - GAP;

      // Light that varies as coaches go by: a slow swell, an occasional dip.
      if (close) {
        const dip = 0.05 + 0.05 * Math.sin(t * 9) + (Math.random() < 0.06 ? 0.12 : 0);
        g.fillStyle = `rgba(8, 4, 6, ${dip})`;
        g.fillRect(0, 0, W, H);
      }

      // 4. Clearance: the rear lamps linger as a fading streak at the edge.
      if (k >= 1 || tail < 0) {
        const a = Math.max(0, 1 - Math.max(0, t - DIM - PASS) / LINGER);
        if (a > 0) {
          for (const y of [0.58, 0.12]) {
            const yy = top + coaches[0].h * y;
            const red = g.createLinearGradient(mx(0), yy, mx(W * 0.25), yy);
            red.addColorStop(0, `rgba(255, 60, 40, ${0.6 * a})`);
            red.addColorStop(1, "rgba(255, 60, 40, 0)");
            g.fillStyle = red;
            g.fillRect(0, yy - 4, W, 8);
          }
        }
      }

      // 5. Reveal, but only onto a screen that has loaded.
      if (!decided && t >= DIM + PASS + LINGER) {
        if (isScreenLoading()) {
          decided = true;
          wait();
          return;
        }
        decided = true;
      }
      if (t < T) raf = requestAnimationFrame(frame);
      else finish();
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      unsub?.();
      clear();
      running = false;
    };
    // Each new screen is a new train; the direction belongs to that screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
      <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[70] h-full w-full" />
      <div className={`bz-aboard ${aboard !== "off" ? "on" : ""}`} role="status" aria-live="polite">
        <div className="bz-aboard-photo" />
        <div className="bz-aboard-display">
          <div className="bz-aboard-line bz-aboard-hi">अगला स्टेशन · NEXT STATION</div>
          <div className="bz-aboard-line bz-aboard-main">
            <span>NEXT SCREEN · ARRIVING</span>
            <i className="bz-aboard-dot" />
          </div>
        </div>
        {aboard === "slow" && (
          <p className="bz-aboard-slow">
            This screen is taking a long time to load.
            <button type="button" className="btn btn-ghost btn-sm ml-3" onClick={() => window.location.reload()}>
              TRY AGAIN
            </button>
          </p>
        )}
      </div>
    </>
  );
}
