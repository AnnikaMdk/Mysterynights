"use client";

import Link from "next/link";
import type { LockPublic } from "@/lib/types";
import { useWords } from "@/lib/words";

const ROTATIONS = [-1.4, 1.8, -0.6, 1.0];

/**
 * A lock in the temple record room: an old carved brass lock, the kind
 * shaped like a beast, on a teak box with brass corners. Opened, its
 * shackle lifts clear.
 */
export default function BrassLock({ lock, index, isNew, solved }: { lock: LockPublic; index: number; isNew?: boolean; solved?: boolean }) {
  const w = useWords();
  return (
    <Link
      href={`/lock/${lock.id}`}
      aria-label={`${solved ? "Opened" : "Locked"}: ${lock.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.8}s` } as React.CSSProperties}
      className={`drift tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <span aria-hidden className="tr-shadow" />
      <div className="tr-lift tr-box relative h-[9.75rem] overflow-hidden rounded-[3px]">
        <svg aria-hidden viewBox="0 24 240 156" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id={`tb-${lock.id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f2d488" />
              <stop offset=".5" stopColor="#c89236" />
              <stop offset="1" stopColor="#7a4e14" />
            </linearGradient>
          </defs>
          {/* Brass corners on the box */}
          {[[6, 30], [218, 30], [6, 158], [218, 158]].map(([x, y]) => (
            <rect key={`${x}${y}`} x={x} y={y} width="16" height="16" fill={`url(#tb-${lock.id})`} opacity=".8" />
          ))}
          <path d={solved ? "M104 64 V36 a16 16 0 0 1 32 0 V42" : "M104 64 V48 a16 16 0 0 1 32 0 V64"} fill="none" stroke="#b08a3e" strokeWidth="7" strokeLinecap="round" />
          {/* The body: a beast's shape, ears, eyes, a curled tail */}
          <path d="M84 62 q-8 -8 0 -12 q6 4 8 10 h56 q2 -6 8 -10 q8 4 0 12 q14 10 12 32 q-2 24 -36 26 h-24 q-34 -2 -36 -26 q-2 -22 12 -32 z" fill={`url(#tb-${lock.id})`} stroke="#5a3608" />
          <circle cx="106" cy="78" r="3" fill="#3a2404" />
          <circle cx="134" cy="78" r="3" fill="#3a2404" />
          <path d="M115 92 h10 l-5 14 z" fill="#3a2404" />
          <path d="M92 70 q28 -8 56 0" stroke="rgba(255,240,200,.55)" strokeWidth="2" fill="none" />
        </svg>
        <div className="absolute inset-x-3 bottom-3">
          <div className="tr-label px-2.5 py-1">
            <p className="tr-print text-[11px] tracking-[0.12em]">
              {solved ? "OPENED" : "LOCKED"} · {lock.kind === "text" ? w("lock_word") : `${lock.code_length} DIGITS`}
            </p>
            <p className="tr-hand line-clamp-1 text-[14px] leading-tight">{lock.title}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
