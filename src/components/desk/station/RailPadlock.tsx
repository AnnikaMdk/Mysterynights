"use client";

import Link from "next/link";
import type { LockPublic } from "@/lib/types";
import { useWords } from "@/lib/words";

const ROTATIONS = [-1.6, 2.0, -0.7, 1.2];

/**
 * A lock on the station master's desk: a brass padlock on a trunk's steel
 * hasp, with its luggage tag. Once opened, the shackle stands up out of
 * the body.
 */
export default function RailPadlock({ lock, index, isNew, solved }: { lock: LockPublic; index: number; isNew?: boolean; solved?: boolean }) {
  const w = useWords();
  return (
    <Link
      href={`/lock/${lock.id}`}
      aria-label={`${solved ? "Opened" : "Locked"}: ${lock.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.8}s` } as React.CSSProperties}
      className={`drift sm-item group relative block w-[13.5rem] shrink-0 focus:outline-none sm:w-[15rem] ${isNew ? "sm-arrive" : ""}`}
    >
      <span aria-hidden className="sm-shadow" />
      <div className="sm-lift sm-trunk relative h-[9.75rem] overflow-hidden rounded-[3px]">
        <svg aria-hidden viewBox="0 0 240 156" className="absolute inset-0 h-full w-full">
          {/* The hasp, riveted to the trunk */}
          <rect x="96" y="14" width="48" height="34" rx="4" fill="#5f6266" stroke="#2b2d30" />
          <circle cx="104" cy="22" r="2.5" fill="#2b2d30" />
          <circle cx="136" cy="22" r="2.5" fill="#2b2d30" />
          {/* The shackle: down through the hasp, or lifted out */}
          <path
            d={solved ? "M104 70 V36 a16 16 0 0 1 32 0 V44" : "M104 70 V50 a16 16 0 0 1 32 0 V70"}
            fill="none"
            stroke="#b9bcc0"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* The body, brass */}
          <defs>
            <linearGradient id={`brass-${lock.id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f0cf7a" />
              <stop offset=".45" stopColor="#c99a3a" />
              <stop offset="1" stopColor="#7d5a1c" />
            </linearGradient>
          </defs>
          <rect x="88" y="66" width="64" height="54" rx="9" fill={`url(#brass-${lock.id})`} stroke="#5a3e10" />
          <circle cx="120" cy="86" r="5" fill="#3a2808" />
          <path d="M120 89 l-3 12 h6 z" fill="#3a2808" />
          <path d="M94 72 h52" stroke="rgba(255,240,200,.5)" strokeWidth="2" />
        </svg>
        {/* The luggage tag on its string */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2">
          <span aria-hidden className="h-px flex-1 bg-[#d8c9a8]/60" />
          <div className="sm-tag rotate-[-2deg] px-2.5 py-1.5">
            <p className="sm-print text-[11px] tracking-[0.12em]">
              {solved ? "OPENED" : "LOCKED"} · {lock.kind === "text" ? w("lock_word") : `${lock.code_length} DIGITS`}
            </p>
            <p className="sm-hand line-clamp-1 text-[14px] leading-tight">{lock.title}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
