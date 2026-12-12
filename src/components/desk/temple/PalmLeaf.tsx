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
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg` } as React.CSSProperties}
      className={`tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <div className="tr-lift relative h-[7.4rem] rotate-[calc(var(--tilt)*0.6)]">
        {/* The board underneath, the edges of the leaves, the top leaf */}
        <span aria-hidden className="tr-board absolute inset-x-0 bottom-0 h-9" />
        <span aria-hidden className="tr-stack absolute inset-x-1.5 bottom-7 h-5" />
        <div className="tr-leaf absolute inset-x-0 top-0 bottom-10 flex flex-col justify-center px-9">
          <p className="tr-print text-[11px] leading-tight tracking-[0.1em]">
            {folder.kind === "person" ? "SUBJECT FILE" : "CASE FILE"}
          </p>
          <p className="tn-ink line-clamp-2 text-[17px] leading-[1.15]">{folder.cover_label ?? folder.title}</p>
          <span aria-hidden className="tr-hole left-[7%]" />
          <span aria-hidden className="tr-hole right-[7%]" />
        </div>
        <span aria-hidden className="tr-string" />
        <div className="absolute inset-x-8 bottom-1 flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-[0.08em] text-[#f3dfb4]">
            REF/{folder.id.slice(-6).toUpperCase()}
          </span>
          <span className="tr-seal">{folder.kind === "person" ? w("seal_person") : "Sealed"}</span>
        </div>
      </div>
    </Link>
  );
}
