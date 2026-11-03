"use client";

import Link from "next/link";
import type { Folder } from "@/lib/types";
import { useWords } from "@/lib/words";

const ROTATIONS = [-2.0, 1.4, -0.8, 2.4, -1.6, 0.6];

/**
 * A file in the temple record room: a palm-leaf manuscript, the leaves
 * stacked between two carved wooden boards and bound with a string through
 * the holes, its title written on the top leaf.
 */
export default function PalmLeaf({ folder, index, isNew }: { folder: Folder; index: number; isNew?: boolean }) {
  const w = useWords();
  return (
    <Link
      href={`/folder/${folder.id}`}
      aria-label={`Open file: ${folder.cover_label ?? folder.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.7}s` } as React.CSSProperties}
      className={`drift tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <span aria-hidden className="tr-shadow" />
      <div className="tr-lift relative h-[9.75rem]">
        {/* The bottom board, the stack of leaves, the top leaf */}
        <span aria-hidden className="tr-board absolute inset-x-0 bottom-3 h-5" />
        <span aria-hidden className="tr-stack absolute inset-x-2 bottom-7 h-8" />
        <div className="tr-leaf absolute inset-x-1 top-5 bottom-14 px-9 py-2">
          <p className="tr-print text-[11px] tracking-[0.14em]">{folder.kind === "person" ? "SUBJECT FILE" : "CASE FILE"}</p>
          <p className="tr-hand line-clamp-2 text-[16px] leading-tight">{folder.cover_label ?? folder.title}</p>
          {/* The string through the two holes */}
          <span aria-hidden className="tr-hole left-[8%]" />
          <span aria-hidden className="tr-hole right-[8%]" />
        </div>
        <span aria-hidden className="tr-board tr-board-top absolute inset-x-0 top-1 h-4" />
        <span aria-hidden className="tr-string" />
        <div className="absolute inset-x-2 bottom-0 flex items-end justify-between">
          <span className="tr-print text-[11px] tracking-[0.1em]">REF/{folder.id.slice(0, 6).toUpperCase()}</span>
          <span className="tr-seal">{folder.kind === "person" ? w("seal_person") : "Sealed"}</span>
        </div>
      </div>
    </Link>
  );
}
