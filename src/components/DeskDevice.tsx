"use client";

import Link from "next/link";
import type { DevicePublic } from "@/lib/types";

const ROTATIONS = [1.8, -2.2, 0.9, -1.4, 2.6];

/**
 * A handset or a laptop, bagged and tagged, lying on the 1947 desk. An
 * evidence bag rather than a folder, so it reads as a thing to operate.
 */
export default function DeskDevice({
  device,
  index,
  isNew,
  opened,
}: {
  device: DevicePublic;
  index: number;
  isNew?: boolean;
  /** This player is past the lock screen, or there never was one. */
  opened?: boolean;
}) {
  const rotate = ROTATIONS[index % ROTATIONS.length];
  const locked = device.is_locked && !opened;

  return (
    <Link
      href={`/device/${device.id}`}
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
        className="absolute -bottom-2 left-4 right-4 h-6 rounded-[50%] bg-black/60 blur-md transition-all duration-300 group-hover:bottom-[-1.1rem] group-hover:bg-black/70 group-hover:blur-lg"
      />

      <div className="relative transition-transform duration-300 ease-out group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
        <div className="relative h-[9.75rem] rounded-sm border border-white/15 bg-white/[0.06] p-4 shadow-[0_10px_30px_rgba(0,0,0,.7)] backdrop-blur-[1px] transition-shadow duration-300 group-hover:shadow-[0_18px_44px_rgba(0,0,0,.8)]">
          {/* The seal across the top of the bag */}
          <div className="absolute inset-x-0 top-0 h-3 border-b border-[var(--th-danger)]/60 bg-[var(--th-danger)]/25" />

          <div className="relative z-10 flex h-full flex-col justify-between pt-2">
            <div>
              <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-accent)]">
                EXHIBIT · {device.kind === "phone" ? "TELEPHONE" : "COMPUTER"}
              </p>
              <p className="typewriter mt-1 line-clamp-2 text-[15px] leading-tight tracking-[0.06em] text-[var(--th-text-bright)]">
                {device.label}
              </p>
            </div>

            <div className="flex items-end justify-between gap-2">
              <span className="font-mono text-[12px] text-[var(--th-mute-warm)]">
                REF/{device.id.slice(0, 6).toUpperCase()}
              </span>
              <span className="border border-[var(--th-accent)]/60 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-[var(--th-accent)]">
                {locked ? "LOCKED" : "OPEN"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
