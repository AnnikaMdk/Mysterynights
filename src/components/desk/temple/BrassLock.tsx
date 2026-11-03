"use client";

import Link from "next/link";
import type { LockPublic } from "@/lib/types";
import { useWords } from "@/lib/words";

const ROTATIONS = [-1.4, 1.8, -0.6, 1.0];

/**
 * A lock in the temple record room: an old brass fish lock, scaled and
 * finned, hung from the hasp of a teak chest bound in brass. Opened, its
 * shackle lifts out of the fish's back.
 */
export default function BrassLock({ lock, index, isNew, solved }: { lock: LockPublic; index: number; isNew?: boolean; solved?: boolean }) {
  const w = useWords();
  const id = `tl-${lock.id}`;
  return (
    <Link
      href={`/lock/${lock.id}`}
      aria-label={`${solved ? "Opened" : "Locked"}: ${lock.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.8}s` } as React.CSSProperties}
      className={`drift tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <span aria-hidden className="tr-shadow" />
      <div className="tr-lift tr-box relative h-[9.75rem] overflow-hidden rounded-[3px]">
        <svg aria-hidden viewBox="0 0 240 156" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id={`${id}-b`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f4d98e" />
              <stop offset=".45" stopColor="#cc983c" />
              <stop offset="1" stopColor="#7c5016" />
            </linearGradient>
            <linearGradient id={`${id}-s`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#e2c070" />
              <stop offset="1" stopColor="#8a5c1c" />
            </linearGradient>
            <pattern id={`${id}-scale`} width="9" height="7" patternUnits="userSpaceOnUse">
              <path d="M0 7 a4.5 4.5 0 0 1 9 0" fill="none" stroke="#7a4e14" strokeWidth=".8" opacity=".55" />
            </pattern>
            <clipPath id={`${id}-body`}>
              <path d="M66 86 q22 -26 64 -24 q26 2 40 22 q-14 20 -40 22 q-42 2 -64 -20 z" />
            </clipPath>
          </defs>

          {/* The chest: the lid's edge, brass bands with rivets */}
          <path d="M0 24 h240" stroke="#3a1c08" strokeWidth="2" />
          <path d="M0 26 h240" stroke="rgba(255,220,170,.12)" strokeWidth="1" />
          {[26, 214].map((x) => (
            <g key={x}>
              <rect x={x - 7} y="0" width="14" height="156" fill={`url(#${id}-s)`} opacity=".85" />
              {[14, 60, 106, 146].map((y) => (
                <circle key={y} cx={x} cy={y} r="2.2" fill="#5a3608" />
              ))}
            </g>
          ))}

          {/* Hasp, shackle and fish sit high, clear of the label */}
          <g transform="translate(0 -18)">
          {/* The hasp: a plate down from the lid, and its staple */}
          <path d="M108 20 h24 v30 q-12 8 -24 0 z" fill={`url(#${id}-s)`} stroke="#5a3608" />
          <circle cx="114" cy="27" r="1.8" fill="#5a3608" />
          <circle cx="126" cy="27" r="1.8" fill="#5a3608" />

          {/* The shackle, down through the staple into the fish, or lifted */}
          <path
            d={solved ? "M109 70 V36 a11 11 0 0 1 22 0 V44" : "M109 70 V50 a11 11 0 0 1 22 0 V70"}
            fill="none"
            stroke="#9c7a3a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="114" y="46" width="12" height="8" rx="3" fill="none" stroke="#5a3608" strokeWidth="3" />

          {/* The fish: body, scales, fins, tail, eye, keyhole */}
          <path d="M168 84 l20 -16 q-4 16 0 32 z" fill={`url(#${id}-b)`} stroke="#5a3608" />
          <path d="M100 64 q14 -12 34 -4 q-16 0 -22 6 z" fill={`url(#${id}-b)`} stroke="#5a3608" />
          <path d="M108 104 q10 10 24 4 q-12 -2 -16 -6 z" fill={`url(#${id}-b)`} stroke="#5a3608" />
          <path d="M66 86 q22 -26 64 -24 q26 2 40 22 q-14 20 -40 22 q-42 2 -64 -20 z" fill={`url(#${id}-b)`} stroke="#5a3608" strokeWidth="1.2" />
          <rect x="60" y="56" width="120" height="56" fill={`url(#${id}-scale)`} clipPath={`url(#${id}-body)`} />
          <path d="M88 70 q-6 16 0 32" fill="none" stroke="#7a4e14" strokeWidth="1.4" />
          <path d="M72 76 q18 -12 62 -10" fill="none" stroke="rgba(255,244,210,.6)" strokeWidth="1.6" />
          <circle cx="78" cy="82" r="3.4" fill="#fff0c8" stroke="#5a3608" />
          <circle cx="78" cy="82" r="1.6" fill="#2a1804" />
          <circle cx="132" cy="88" r="7" fill="#b48430" stroke="#5a3608" />
          <circle cx="132" cy="86.5" r="2" fill="#2a1804" />
          <path d="M131 87.5 h2 l1 5 h-4 z" fill="#2a1804" />
          </g>
        </svg>
        <div className="absolute inset-x-6 bottom-2.5">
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
