"use client";

import Link from "next/link";
import type { FloorPlan } from "@/lib/types";

const ROTATIONS = [2.4, -1.6, 3.0, -2.2, 1.1];

/**
 * A rolled blueprint sitting on the desk, next to the folders — same drift
 * and lift behaviour, but blue-toned so it reads as a different kind of
 * object before you even open it.
 */
export default function DeskFloorPlan({
  plan,
  index,
  isNew,
}: {
  plan: FloorPlan;
  index: number;
  isNew?: boolean;
}) {
  const rotate = ROTATIONS[index % ROTATIONS.length];

  return (
    <Link
      href={`/floorplan/${plan.id}`}
      style={
        {
          "--tilt": `${rotate}deg`,
          "--drift-delay": `${(index % 5) * 0.7}s`,
        } as React.CSSProperties
      }
      className={`drift group relative block w-[13.5rem] shrink-0 hover:[animation-play-state:paused] focus:outline-none sm:w-[15rem] ${
        isNew ? "animate-[fadeIn_.9s_ease-out]" : ""
      }`}
    >
      <div
        aria-hidden
        className="absolute -bottom-2 left-6 right-6 h-6 rounded-[50%] bg-black/60 blur-md transition-all duration-300 group-hover:bottom-[-1.1rem] group-hover:bg-black/70 group-hover:blur-lg"
      />

      <div className="relative transition-transform duration-300 ease-out group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
        {/* Rolled ends, so it reads as a scroll rather than a flat sheet */}
        <div className="absolute -left-1.5 top-2 bottom-2 w-3 rounded-full bg-gradient-to-b from-[var(--th-roll)] to-[var(--th-roll-deep)] shadow-[inset_2px_0_3px_rgba(0,0,0,.35)]" />
        <div className="absolute -right-1.5 top-2 bottom-2 w-3 rounded-full bg-gradient-to-b from-[var(--th-roll)] to-[var(--th-roll-deep)] shadow-[inset_-2px_0_3px_rgba(0,0,0,.35)]" />

        {/* Twine holding the roll shut */}
        <div className="absolute left-1/2 top-6 z-10 h-3 w-16 -translate-x-1/2 rounded-full border border-[var(--th-roll-edge)]/50 bg-[var(--th-roll-deep)]/80" />

        {/* The plan itself — blueprint blue instead of aged paper */}
        <div
          className="relative h-[9.75rem] rounded-sm shadow-[0_10px_30px_rgba(0,0,0,.7)] transition-shadow duration-300 group-hover:shadow-[0_18px_44px_rgba(0,0,0,.8)]"
          style={{
            background:
              "linear-gradient(155deg, var(--th-blueprint) 0%, var(--th-blueprint-deep) 55%, var(--th-blueprint-deepest) 100%)",
            backgroundImage:
              "linear-gradient(155deg, var(--th-blueprint) 0%, var(--th-blueprint-deep) 55%, var(--th-blueprint-deepest) 100%), repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0, rgba(255,255,255,.05) 1px, transparent 1px, transparent 22px), repeating-linear-gradient(90deg, rgba(255,255,255,.05) 0, rgba(255,255,255,.05) 1px, transparent 1px, transparent 22px)",
          }}
        >
          <div className="relative z-10 flex h-full flex-col justify-between p-4">
            <div>
              <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-info)]">
                FLOOR PLAN
              </p>
              <p className="typewriter mt-1 line-clamp-2 text-[15px] leading-tight tracking-[0.06em] text-[var(--th-plan-ink)]">
                {plan.title}
              </p>
            </div>

            <div className="flex items-end justify-between gap-2">
              <span className="font-mono text-[12px] text-[var(--th-plan-mute)]">
                REF/{plan.id.slice(0, 6).toUpperCase()}
              </span>
              <span className="border border-[var(--th-info)]/60 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-[var(--th-info)]">
                BLUEPRINT
              </span>
            </div>
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-sm bg-gradient-to-br from-[var(--th-plan-glow)]/0 to-[var(--th-plan-glow)]/0 opacity-0 transition-opacity duration-300 group-hover:from-[var(--th-plan-glow)]/15 group-hover:opacity-100"
          />
        </div>
      </div>
    </Link>
  );
}
