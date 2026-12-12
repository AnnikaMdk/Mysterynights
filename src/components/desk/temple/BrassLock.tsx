/* eslint-disable @next/next/no-img-element -- a lock's own picture may be a
   remote Supabase Storage URL, which next/image is not configured for. */

import Link from "next/link";
import type { LockPublic } from "@/lib/types";
import { useWords } from "@/lib/words";

const ROTATIONS = [-4, 3.5, -2, 5];

const petals = (n: number, d: string) =>
  Array.from({ length: n }, (_, i) => <path key={i} d={d} transform={`rotate(${(360 / n) * i})`} />);

/** The lock itself: a heavy brass temple lock, engraved with a lotus. */
function TempleLock({ id, open }: { id: string; open?: boolean }) {
  const body = "M30 92Q30 80 42 80H158Q170 80 170 92V124Q170 172 100 196Q30 172 30 124Z";
  return (
    <svg aria-hidden viewBox="0 0 200 204" className="h-full w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}-b`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe9a6" />
          <stop offset=".3" stopColor="#dfae48" />
          <stop offset=".7" stopColor="#b27a22" />
          <stop offset="1" stopColor="#744710" />
        </linearGradient>
        <linearGradient id={`${id}-s`} x1="0" x2="1">
          <stop offset="0" stopColor="#7d5117" />
          <stop offset=".35" stopColor="#f8dc92" />
          <stop offset="1" stopColor="#8a5a1a" />
        </linearGradient>
      </defs>

      {/* The shackle: down in both holes, or swung up out of one. */}
      <g transform={open ? "translate(0 -12) rotate(-24 56 84)" : undefined}>
        <path d="M56 92V54a44 44 0 0 1 88 0V92" fill="none" stroke="#4d2d08" strokeWidth="21" />
        <path d="M56 92V54a44 44 0 0 1 88 0V92" fill="none" stroke={`url(#${id}-s)`} strokeWidth="17" />
        <path d="M51 88V54a49 49 0 0 1 36 -46" fill="none" stroke="#fff3c8" strokeWidth="2.5" opacity=".7" />
      </g>

      {/* The body, its collar and the two bosses the shackle runs through */}
      <path d={body} fill={`url(#${id}-b)`} stroke="#4d2d08" strokeWidth="2.5" />
      <path
        d="M39 98Q39 90 47 90H153Q161 90 161 98V124Q161 164 100 186Q39 164 39 124Z"
        fill="none"
        stroke="#5f390b"
        strokeWidth="1.6"
      />
      <path
        d="M39 98Q39 90 47 90H153Q161 90 161 98V124Q161 164 100 186Q39 164 39 124Z"
        fill="none"
        stroke="#fff0bd"
        strokeWidth="4"
        strokeDasharray="0 8"
        strokeLinecap="round"
        transform="translate(5.5 7) scale(.945)"
      />
      {[56, 144].map((x) => (
        <rect key={x} x={x - 15} y="74" width="30" height="13" rx="4" fill={`url(#${id}-s)`} stroke="#4d2d08" strokeWidth="1.6" />
      ))}

      {/* An open lotus cut into the brass, the keyhole at its heart */}
      <g transform="translate(100 131)" stroke="#5f390b" strokeWidth="1.3" strokeLinejoin="round">
        <g fill="#c48c30">{petals(12, "M0 0C9 -14 8 -28 0 -37C-8 -28 -9 -14 0 0Z")}</g>
        <g fill="#e9c066">{petals(8, "M0 0C9 -10 8 -20 0 -28C-8 -20 -9 -10 0 0Z")}</g>
        <circle r="14.5" fill="#f4d98e" strokeWidth="1.8" />
        <circle cy="-3" r="4.6" fill="#241203" stroke="none" />
        <path d="M-2.4 -1L-4.4 9H4.4L2.4 -1Z" fill="#241203" stroke="none" />
      </g>

      {/* The key, left in it */}
      {open && (
        <g transform="translate(100 130) rotate(28)" stroke="#33200c" strokeWidth="1.6">
          <path d="M-3 0H3V40H-3Z" fill="#8d8674" />
          <path d="M0 38c13 0 17 8 17 15s-7 14 -17 14s-17 -7 -17 -14s4 -15 17 -15Zm0 8a7.5 7 0 1 0 .1 0Z" fill="#a39b86" fillRule="evenodd" />
        </g>
      )}
    </svg>
  );
}

/**
 * A lock in the temple record room: an old brass temple lock set down on
 * the cloth, its name on a palm-leaf tag tied to it. If the lock has a
 * picture of its own, that lies there instead. Opened, the shackle has
 * swung free and the key is still in it.
 */
export default function BrassLock({ lock, index, isNew, solved }: { lock: LockPublic; index: number; isNew?: boolean; solved?: boolean }) {
  const w = useWords();
  return (
    <Link
      href={`/lock/${lock.id}`}
      aria-label={`${solved ? "Opened" : "Locked"}: ${lock.title}`}
      className={`tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <div className="tr-lift">
        <div
          className="mx-auto h-[10.5rem] w-[10.3rem] drop-shadow-[5px_10px_6px_rgba(0,0,0,.5)]"
          style={{ rotate: `${ROTATIONS[index % ROTATIONS.length]}deg` }}
        >
          {lock.image_url ? (
            <img src={lock.image_url} alt="" className="h-full w-full object-contain" />
          ) : (
            <TempleLock id={`tl-${lock.id}`} open={solved} />
          )}
        </div>
        <div className="relative mx-auto mt-2 w-[13rem]">
          {/* The thread from the lock to the hole in its tag */}
          <svg aria-hidden viewBox="0 0 60 60" className="absolute -top-9 left-2 h-[3.9rem] w-16" fill="none">
            <path d="M10 48Q6 18 50 4" stroke="#c23a2e" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <div className="tr-leaf relative py-2 pr-4 pl-9">
            <span aria-hidden className="tr-hole left-[0.9rem]" />
            <p className="tr-print text-[11px] tracking-[0.1em]">
              {solved ? "OPENED" : "LOCKED"} · {lock.kind === "text" ? w("lock_word") : `${lock.code_length} DIGITS`}
            </p>
            <p className="tr-hand line-clamp-2 text-[17px] leading-tight">{lock.title}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
