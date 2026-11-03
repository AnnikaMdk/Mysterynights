"use client";

import Link from "next/link";
import type { Folder } from "@/lib/types";

const ROTATIONS = [-3.2, 1.8, -1.1, 2.6, -2.4, 0.9, 3.1, -0.6];

/**
 * A manila folder lying on the desk. Drifts very slightly so the table feels
 * alive; lifts and squares up under the cursor. Click to open the file viewer.
 */
export default function DeskFolder({
  folder,
  index,
  isNew,
}: {
  folder: Folder;
  index: number;
  isNew?: boolean;
}) {
  const rotate = ROTATIONS[index % ROTATIONS.length];

  return (
    <Link
      href={`/folder/${folder.id}`}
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
      {/* Shadow on the desk */}
      <div
        aria-hidden
        className="absolute -bottom-2 left-3 right-3 h-6 rounded-[50%] bg-black/60 blur-md transition-all duration-300 group-hover:bottom-[-1.1rem] group-hover:bg-black/70 group-hover:blur-lg"
      />

      <div className="relative transition-transform duration-300 ease-out group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
        {/* Tab */}
        <div className="absolute -top-4 right-5 h-5 w-24 rounded-t-[6px] bg-gradient-to-b from-[var(--th-folder-tab)] to-[var(--th-accent)] shadow-[0_-1px_2px_rgba(0,0,0,.4)]" />

        {/* Paper peeking out */}
        <div className="absolute -top-1.5 left-4 right-6 h-[9.5rem] rounded-sm bg-[var(--th-folder)] shadow-inner transition-transform duration-300 group-hover:-translate-y-1" />
        <div className="absolute -top-0.5 left-6 right-4 h-[9.5rem] rotate-[0.6deg] rounded-sm bg-[var(--th-folder-shade)] transition-transform duration-300 group-hover:-translate-y-0.5" />

        {/* Front leaf */}
        <div className="paper relative h-[9.75rem] rounded-sm border-t border-[var(--th-folder-edge)]/40 shadow-[0_10px_30px_rgba(0,0,0,.7)] transition-shadow duration-300 group-hover:shadow-[0_18px_44px_rgba(0,0,0,.8)]">
          <div className="relative z-10 flex h-full flex-col justify-between p-4">
            <div>
              <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                {folder.kind === "person" ? "SUBJECT FILE" : "CASE FILE"}
              </p>
              <p className="typewriter mt-1 line-clamp-2 text-[15px] leading-tight tracking-[0.06em] text-[var(--th-ink)]">
                {folder.cover_label ?? folder.title}
              </p>
            </div>

            <div className="flex items-end justify-between gap-2">
              <span className="font-mono text-[12px] text-[var(--th-label)]">
                REF/{folder.id.slice(0, 6).toUpperCase()}
              </span>
              <span className="stamp rotate-[-8deg] text-[11px]">
                {folder.kind === "person" ? "Classified" : "Sealed"}
              </span>
            </div>
          </div>

          {/* Lamplight catching the paper on hover */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-sm bg-gradient-to-br from-[var(--th-folder-glow)]/0 to-[var(--th-folder-glow)]/0 opacity-0 transition-opacity duration-300 group-hover:from-[var(--th-folder-glow)]/25 group-hover:opacity-100"
          />
        </div>
      </div>
    </Link>
  );
}
