"use client";

import Link from "next/link";
import type { FloorPlan } from "@/lib/types";

const ROTATIONS = [1.2, -1.8, 0.6, -1.0];

/**
 * A scene in the temple record room: a temple's plan painted on cloth
 * and hung from wooden rods. Its walls are drawn in ochre, with a gate
 * tower in each, a pillared walk inside them, a stepped tank in indigo,
 * and the shrine with a lotus at its heart. Borders run down both sides.
 */
export default function ClothMap({ plan, index, isNew }: { plan: FloorPlan; index: number; isNew?: boolean }) {
  const O = "#7a3e1c";
  const I = "#2c3e74";
  return (
    <Link
      href={`/floorplan/${plan.id}`}
      aria-label={`Open floor plan: ${plan.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.6}s` } as React.CSSProperties}
      className={`drift tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <span aria-hidden className="tr-shadow" />
      <div className="tr-lift relative h-[9.75rem] px-1">
        <span aria-hidden className="tr-rod top-0" />
        <div className="tr-cloth absolute inset-x-2 top-2 bottom-2 overflow-hidden">
          <svg aria-hidden viewBox="0 0 240 140" className="absolute inset-0 h-full w-full" fill="none">
            {/* Borders down both sides: red bands with gold dots */}
            {[3, 227].map((x) => (
              <g key={x}>
                <rect x={x} y="0" width="10" height="140" fill="#a8322a" opacity=".85" />
                {Array.from({ length: 10 }, (_, i) => (
                  <circle key={i} cx={x + 5} cy={7 + i * 14} r="2" fill="#d8a83a" />
                ))}
              </g>
            ))}

            {/* The outer wall, with a gate tower in each side */}
            <rect x="74" y="8" width="92" height="84" stroke={O} strokeWidth="2.2" />
            <path d="M112 8 v-5 h16 v5 M112 92 v5 h16 v-5 M74 42 h-5 v16 h5 M166 42 h5 v16 h-5" stroke={O} strokeWidth="2" fill="#e8d3a4" />
            <path d="M115 3 l5 -2 l5 2 M115 97 l5 2 l5 -2" stroke={O} strokeWidth="1.2" />

            {/* The pillared walk inside the wall */}
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i} fill={O}>
                <circle cx={84 + i * 12} cy="17" r="1.3" />
                <circle cx={84 + i * 12} cy="83" r="1.3" />
              </g>
            ))}
            {Array.from({ length: 5 }, (_, i) => (
              <g key={i} fill={O}>
                <circle cx="83" cy={29 + i * 11} r="1.3" />
                <circle cx="157" cy={29 + i * 11} r="1.3" />
              </g>
            ))}

            {/* The stepped tank, in one corner */}
            <rect x="136" y="24" width="18" height="18" fill="#c9cfe0" fillOpacity=".5" stroke={I} strokeWidth="1.2" />
            <rect x="139.5" y="27.5" width="11" height="11" stroke={I} strokeWidth=".8" />
            <path d="M142 32 q2 -1.5 4 0 t4 0 M142 35 q2 -1.5 4 0 t4 0" stroke={I} strokeWidth=".7" />

            {/* A flagstaff on the axis, and the path to the shrine */}
            <circle cx="120" cy="78" r="2" fill={O} />
            <path d="M120 92 V71" stroke={O} strokeWidth="1" strokeDasharray="2 2" />

            {/* The shrine: hall, sanctum, lotus */}
            <rect x="104" y="30" width="32" height="40" stroke={O} strokeWidth="1.6" fill="#f2e2bc" />
            <path d="M104 56 h32" stroke={O} strokeWidth="1" />
            <rect x="111" y="34" width="18" height="18" stroke={O} strokeWidth="1.4" />
            <path
              d="M120 37 c-3.5 4 -3.5 8 0 11 c3.5 -3 3.5 -7 0 -11 z M120 44 c-5 -1.5 -7.5 1.5 -8.5 4 c3.5 1 6.5 0 8.5 -4 z M120 44 c5 -1.5 7.5 1.5 8.5 4 c-3.5 1 -6.5 0 -8.5 -4 z"
              fill="#c2566a"
              fillOpacity=".85"
            />

            {/* North, in the corner */}
            <path d="M198 14 l4 10 h-8 z" fill={O} opacity=".75" />
            <path d="M198 26 v8" stroke={O} strokeWidth="1" />
          </svg>
          <div className="absolute inset-x-5 bottom-2 border-t border-[#7a3e1c]/35 pt-1">
            <p className="tr-print text-[11px] tracking-[0.14em]">FLOOR PLAN</p>
            <p className="tr-hand line-clamp-1 text-[15px] leading-tight">{plan.title}</p>
          </div>
        </div>
        <span aria-hidden className="tr-rod bottom-0" />
      </div>
    </Link>
  );
}
