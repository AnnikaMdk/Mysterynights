"use client";

import Link from "next/link";
import type { FloorPlan } from "@/lib/types";

const ROTATIONS = [1.2, -1.8, 0.6, -1.0];

/**
 * A scene in the temple record room: a map painted on cloth, rolled at
 * the top and bottom on wooden rods, a courtyard drawn in ochre and
 * indigo with a lotus at its heart.
 */
export default function ClothMap({ plan, index, isNew }: { plan: FloorPlan; index: number; isNew?: boolean }) {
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
            <rect x="34" y="16" width="172" height="108" stroke="#7a3e1c" strokeWidth="2" />
            <rect x="44" y="26" width="152" height="88" stroke="#2c3e74" strokeWidth="1" strokeDasharray="4 3" />
            <rect x="96" y="50" width="48" height="40" stroke="#7a3e1c" strokeWidth="1.5" />
            <path d="M120 58 c-6 8 -6 16 0 22 c6 -6 6 -14 0 -22 z M120 70 c-10 -2 -14 4 -16 8 c6 2 12 0 16 -8 z M120 70 c10 -2 14 4 16 8 c-6 2 -12 0 -16 -8 z" fill="#c2566a" fillOpacity=".7" />
            <path d="M34 70 h-14 M206 70 h14 M120 16 v-8 M120 124 v8" stroke="#7a3e1c" strokeWidth="2" />
          </svg>
          <div className="absolute inset-x-3 bottom-2">
            <p className="tr-print text-[11px] tracking-[0.14em]">FLOOR PLAN</p>
            <p className="tr-hand line-clamp-1 text-[15px] leading-tight">{plan.title}</p>
          </div>
        </div>
        <span aria-hidden className="tr-rod bottom-0" />
      </div>
    </Link>
  );
}
