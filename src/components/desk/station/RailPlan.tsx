"use client";

import Link from "next/link";
import type { FloorPlan } from "@/lib/types";

const ROTATIONS = [1.4, -2.1, 0.8, -1.2, 2.4, -0.6];

/**
 * A scene on the station master's desk: a blueprint sheet folded once, the
 * kind the divisional office sends out, with a coach drawn in white line.
 */
export default function RailPlan({ plan, index, isNew }: { plan: FloorPlan; index: number; isNew?: boolean }) {
  return (
    <Link
      href={`/floorplan/${plan.id}`}
      aria-label={`Open floor plan: ${plan.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.6}s` } as React.CSSProperties}
      className={`drift sm-item group relative block w-[13.5rem] shrink-0 focus:outline-none sm:w-[15rem] ${isNew ? "sm-arrive" : ""}`}
    >
      <span aria-hidden className="sm-shadow" />
      <div className="sm-lift sm-blueprint relative h-[9.75rem] overflow-hidden rounded-[2px]">
        <svg aria-hidden viewBox="0 0 240 156" className="absolute inset-0 h-full w-full" fill="none" stroke="rgba(230,240,255,.55)" strokeWidth="1.2">
          {/* A coach in plan: body, doors, berths, the gangways at the ends */}
          <rect x="22" y="44" width="196" height="54" rx="6" />
          <path d="M14 62h8M14 80h8M218 62h8M218 80h8" />
          {[48, 72, 96, 120, 144, 168, 192].map((x) => (
            <path key={x} d={`M${x} 44v22M${x} 76v22`} strokeOpacity=".6" />
          ))}
          <path d="M34 44v54M206 44v54" strokeDasharray="3 3" />
          <path d="M22 71h196" strokeOpacity=".35" />
          <circle cx="60" cy="112" r="6" />
          <circle cx="80" cy="112" r="6" />
          <circle cx="160" cy="112" r="6" />
          <circle cx="180" cy="112" r="6" />
        </svg>
        {/* The fold */}
        <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-white/15 shadow-[1px_0_2px_rgba(0,0,0,.35)]" />
        <div className="absolute inset-x-3 bottom-3 rounded-[2px] bg-[#f3efe2] px-2.5 py-1.5 shadow-[0_2px_5px_rgba(0,0,0,.4)]">
          <p className="sm-print text-[11px] tracking-[0.14em]">FLOOR PLAN</p>
          <p className="sm-hand line-clamp-1 text-[15px] leading-tight">{plan.title}</p>
          <div className="mt-0.5 flex justify-between font-mono text-[11px] text-[#5a4a38]">
            <span>REF/{plan.id.slice(0, 6).toUpperCase()}</span>
            <span>BLUEPRINT</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
