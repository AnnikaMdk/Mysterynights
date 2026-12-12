"use client";

import Link from "next/link";
import type { Folder } from "@/lib/types";

const ROTATIONS = [-2.4, 1.6, -0.9, 2.2, -1.8, 0.7, 2.8, -0.5];

/**
 * A file on the station master's desk: khaki government board, the file
 * number written in the printed box, tied across with red tape. Lifts and
 * squares up under the cursor, like the 1947 folders.
 */
export default function RailFile({ folder, index, isNew }: { folder: Folder; index: number; isNew?: boolean }) {
  const ref = folder.id.slice(-6).toUpperCase();
  return (
    <Link
      href={`/folder/${folder.id}`}
      aria-label={`Open file: ${folder.cover_label ?? folder.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.7}s` } as React.CSSProperties}
      className={`sm-item group relative block w-[13.5rem] shrink-0 rotate-[var(--tilt)] focus:outline-none sm:w-[15rem] ${isNew ? "sm-arrive" : ""}`}
    >
      <span aria-hidden className="sm-shadow" />
      <div className="sm-lift relative">
        {/* Sheets inside, a little out of true */}
        <div aria-hidden className="absolute inset-x-3 -top-1 h-full rotate-[0.8deg] rounded-[2px] bg-[#efe6cf] shadow-inner" />
        <div className="sm-file relative h-[9.75rem] rounded-[2px]">
          {/* The name is written along the top edge, so it still shows when
              the file lies under others in a pile. */}
          <div className="relative z-10 flex h-full flex-col justify-between p-3 pr-11">
            <div>
              <p className="sm-hand line-clamp-2 text-[17px] leading-[1.15]">{folder.cover_label ?? folder.title}</p>
              <p className="sm-print mt-2 text-[11px] tracking-[0.14em]">
                {folder.kind === "person" ? "SUBJECT FILE" : "CASE FILE"}
              </p>
              <span className="sm-box mt-1 inline-block font-mono text-[11px]">No. RN/{ref}</span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <span className="sm-print text-[11px] tracking-[0.1em]">REF/{ref}</span>
              <span className="sm-stamp rotate-[-7deg] text-[11px]">{folder.kind === "person" ? "Classified" : "Sealed"}</span>
            </div>
          </div>
          {/* The red tape, round the file and knotted */}
          <span aria-hidden className="sm-tape" />
          <span aria-hidden className="sm-knot" />
        </div>
      </div>
    </Link>
  );
}
