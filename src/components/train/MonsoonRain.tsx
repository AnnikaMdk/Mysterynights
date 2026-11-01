"use client";

import { useEffect, useRef } from "react";

/**
 * Modern India's rain: fine streaks falling past the canopy, faint, over
 * everything, the train included. It is one canvas for the whole visit, so
 * it never stops or restarts when the screen changes. Off for reduced
 * motion, and with the field kit's fog switch.
 */
export default function MonsoonRain() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const g = canvas.getContext("2d");
    if (!g) return;

    let W = 0;
    let H = 0;
    const size = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * d);
      canvas.height = Math.round(H * d);
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    window.addEventListener("resize", size);

    const streaks = Array.from({ length: 110 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      l: 10 + Math.random() * 22,
      v: 700 + Math.random() * 600,
    }));

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, W, H);
      g.strokeStyle = "rgba(220, 205, 195, 0.11)";
      g.lineWidth = 1;
      g.beginPath();
      for (const s of streaks) {
        s.y += s.v * dt;
        s.x += s.v * dt * 0.06;
        if (s.y > H) {
          s.y = -20;
          s.x = Math.random() * W;
        }
        g.moveTo(s.x, s.y);
        g.lineTo(s.x - s.l * 0.06, s.y - s.l);
      }
      g.stroke();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[75] h-full w-full" />;
}
