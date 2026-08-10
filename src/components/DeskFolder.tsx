"use client";

import Link from "next/link";
import type { Folder } from "@/lib/types";

const ROTATIONS = [-3.2, 1.8, -1.1, 2.6, -2.4, 0.9, 3.1, -0.6];

/**
 * A manila folder lying on the desk. Click to open the file viewer.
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
      style={{ transform: `rotate(${rotate}deg)` }}
      className={`group relative block w-[15rem] shrink-0 transition-transform duration-300 hover:!rotate-0 hover:-translate-y-2 focus:outline-none ${
        isNew ? "animate-[fadeIn_.8s_ease-out]" : ""
      }`}
    >
      {/* Shadow on the desk */}
      <div
        aria-hidden
        className="absolute -bottom-2 left-3 right-3 h-6 rounded-[50%] bg-black/60 blur-md transition group-hover:bg-black/70"
      />

      <div className="relative">
        {/* Tab */}
        <div className="absolute -top-4 right-5 h-5 w-24 rounded-t-[6px] bg-gradient-to-b from-[#cbab6f] to-[#b08d4f] shadow-[0_-1px_2px_rgba(0,0,0,.4)]" />

        {/* Paper peeking out */}
        <div className="absolute -top-1.5 left-4 right-6 h-[9.5rem] rounded-sm bg-[#e3d7bd] shadow-inner" />
        <div className="absolute -top-0.5 left-6 right-4 h-[9.5rem] rotate-[0.6deg] rounded-sm bg-[#d6c8ab]" />

        {/* Front leaf */}
        <div className="paper relative h-[9.75rem] rounded-sm border-t border-[#e0c88f]/40 shadow-[0_10px_30px_rgba(0,0,0,.7)]">
          <div className="relative z-10 flex h-full flex-col justify-between p-4">
            <div>
              <p className="typewriter text-[9px] tracking-[0.24em] text-[#6b5836]">
                {folder.kind === "person" ? "SUBJECT FILE" : "CASE FILE"}
              </p>
              <p className="typewriter mt-1 line-clamp-2 text-[15px] leading-tight tracking-[0.08em] text-[#2c231a]">
                {folder.cover_label ?? folder.title}
              </p>
            </div>

            <div className="flex items-end justify-between">
              <span className="font-mono text-[9px] text-[#6b5836]">
                REF/{folder.id.slice(0, 6).toUpperCase()}
              </span>
              <span className="stamp rotate-[-8deg] text-[8px]">
                {folder.kind === "person" ? "Classified" : "Sealed"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
