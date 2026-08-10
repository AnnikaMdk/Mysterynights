"use client";

import { useEffect, useState } from "react";

const round = (n: number) => Math.round(n * 1000) / 1000;

const ROMAN = [
  "XII", "I", "II", "III", "IV", "V",
  "VI", "VII", "VIII", "IX", "X", "XI",
];

/**
 * The centrepiece of the start screen: a brass clock, stopped at 3:14 —
 * the hour in the file that nobody can account for. The second hand still
 * twitches, because something in there is still running.
 */
export default function OldClock({ className = "" }: { className?: string }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 60), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Frozen at 3:14. Only the second hand moves.
  const hourAngle = (3 % 12) * 30 + 14 * 0.5;
  const minuteAngle = 14 * 6;
  const secondAngle = tick * 6;

  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      role="img"
      aria-label="An old brass clock stopped at fourteen minutes past three"
    >
      <defs>
        <radialGradient id="face" cx="42%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#e6d8ba" />
          <stop offset="55%" stopColor="#c9b48c" />
          <stop offset="100%" stopColor="#8d7a56" />
        </radialGradient>

        <linearGradient id="bezel" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#d8b268" />
          <stop offset="28%" stopColor="#8a6a2e" />
          <stop offset="52%" stopColor="#e2c07c" />
          <stop offset="76%" stopColor="#6d5122" />
          <stop offset="100%" stopColor="#c29a52" />
        </linearGradient>

        <radialGradient id="glass" cx="32%" cy="24%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.26" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
        </radialGradient>

        <filter id="age" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.75"
            numOctaves="4"
            result="n"
          />
          <feColorMatrix in="n" type="saturate" values="0" result="g" />
          <feComposite in="g" in2="SourceAlpha" operator="in" result="grain" />
          <feBlend in="SourceGraphic" in2="grain" mode="multiply" />
        </filter>

        <filter id="softglow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="12" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Halo of lamplight caught on the brass */}
      <circle cx="200" cy="200" r="178" fill="#c99a4a" opacity="0.07" filter="url(#softglow)" />

      {/* Outer case */}
      <circle cx="200" cy="200" r="172" fill="url(#bezel)" />
      <circle cx="200" cy="200" r="172" fill="none" stroke="#2b1e0d" strokeWidth="3" opacity="0.7" />
      <circle cx="200" cy="200" r="152" fill="#3a2c15" />
      <circle cx="200" cy="200" r="146" fill="url(#bezel)" opacity="0.55" />

      {/* Dial */}
      <g filter="url(#age)">
        <circle cx="200" cy="200" r="140" fill="url(#face)" />
      </g>
      <circle cx="200" cy="200" r="140" fill="none" stroke="#5c4a2a" strokeWidth="1.5" opacity="0.6" />
      <circle cx="200" cy="200" r="126" fill="none" stroke="#5c4a2a" strokeWidth="0.8" opacity="0.45" />

      {/* Foxing / water stains on the dial */}
      <ellipse cx="152" cy="252" rx="34" ry="22" fill="#8a6b3c" opacity="0.16" />
      <ellipse cx="256" cy="146" rx="26" ry="18" fill="#7d5f32" opacity="0.13" />
      <ellipse cx="228" cy="268" rx="18" ry="12" fill="#6d4f28" opacity="0.11" />

      {/* Minute ticks */}
      {Array.from({ length: 60 }).map((_, i) => {
        const major = i % 5 === 0;
        return (
          <line
            key={i}
            x1="200"
            y1={major ? 74 : 78}
            x2="200"
            y2={major ? 88 : 84}
            stroke="#2e2517"
            strokeWidth={major ? 2.6 : 1}
            opacity={major ? 0.85 : 0.5}
            transform={`rotate(${i * 6} 200 200)`}
          />
        );
      })}

      {/* Roman numerals */}
      {ROMAN.map((numeral, i) => {
        const angle = ((i * 30 - 90) * Math.PI) / 180;
        return (
          <text
            key={numeral}
            // Rounded: raw trig differs in the last float digit between the
            // server and client render, which trips React's hydration check.
            x={round(200 + Math.cos(angle) * 106)}
            y={round(200 + Math.sin(angle) * 106)}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#2b2214"
            fontSize="22"
            opacity="0.88"
            style={{ fontFamily: "var(--font-special-elite), serif" }}
          >
            {numeral}
          </text>
        );
      })}

      <text
        x="200"
        y="146"
        textAnchor="middle"
        fill="#4a3a20"
        fontSize="10"
        opacity="0.6"
        letterSpacing="3"
        style={{ fontFamily: "var(--font-special-elite), serif" }}
      >
        MYSTERY NIGHTS
      </text>
      <text
        x="200"
        y="262"
        textAnchor="middle"
        fill="#4a3a20"
        fontSize="8"
        opacity="0.45"
        letterSpacing="2"
        style={{ fontFamily: "var(--font-courier-prime), monospace" }}
      >
        NO. 0314
      </text>

      {/* Hands */}
      <g transform={`rotate(${hourAngle} 200 200)`}>
        <path
          d="M200 208 L195 196 L200 92 L205 196 Z"
          fill="#1d1710"
          opacity="0.92"
        />
      </g>
      <g transform={`rotate(${minuteAngle} 200 200)`}>
        <path
          d="M200 210 L196.5 196 L200 74 L203.5 196 Z"
          fill="#1d1710"
          opacity="0.92"
        />
      </g>
      <g
        transform={`rotate(${secondAngle} 200 200)`}
        style={{ transition: "transform 120ms cubic-bezier(.3,1.8,.6,1)" }}
      >
        <line x1="200" y1="222" x2="200" y2="80" stroke="#7d1f16" strokeWidth="1.6" opacity="0.8" />
        <circle cx="200" cy="200" r="4" fill="#7d1f16" opacity="0.85" />
      </g>

      <circle cx="200" cy="200" r="7" fill="#241c11" />
      <circle cx="200" cy="200" r="2.4" fill="#b08d4f" />

      {/* Glass */}
      <circle cx="200" cy="200" r="140" fill="url(#glass)" />
      <path
        d="M96 128 Q170 78 268 96 Q180 118 118 190 Z"
        fill="#ffffff"
        opacity="0.07"
      />
    </svg>
  );
}
