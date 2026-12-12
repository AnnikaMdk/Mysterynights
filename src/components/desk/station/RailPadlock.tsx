"use client";

import Link from "next/link";
import type { LockPublic } from "@/lib/types";
import { useWords } from "@/lib/words";

const ROTATIONS = [-3.5, 4.0, -1.5, 2.5];

/**
 * A lock on the station master's desk: the locked thing itself, set straight
 * down on the baize, with a luggage tag tied to it.
 *
 * The picture is the lock's own (set in the builder's lock editor), so a
 * briefcase looks like a briefcase. Without one it is a brass padlock,
 * shown shut, or with its shackle up once it has been opened. The padlock
 * and briefcase pictures are rendered from CC-BY models: see the credits.
 */
export default function RailPadlock({ lock, index, isNew, solved }: { lock: LockPublic; index: number; isNew?: boolean; solved?: boolean }) {
  const w = useWords();
  const picture = lock.image_url ?? (solved ? "/desk/station/padlock-open.webp" : "/desk/station/padlock-shut.webp");
  return (
    <Link
      href={`/lock/${lock.id}`}
      aria-label={`${solved ? "Opened" : "Locked"}: ${lock.title}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg` } as React.CSSProperties}
      className={`sm-item group relative block w-[13.5rem] shrink-0 focus:outline-none sm:w-[15rem] ${isNew ? "sm-arrive" : ""}`}
    >
      <div className="sm-lift-free relative h-[10.5rem]">
        {/* Where it touches the table */}
        <span aria-hidden className="sm-contact absolute bottom-[1.6rem] left-[0.6rem] h-5 w-[8rem]" />

        <div className="absolute left-0 top-0 flex h-[8.75rem] w-[9.25rem] rotate-[var(--tilt)] items-end justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picture} alt="" draggable={false} className="sm-object max-h-full max-w-full" />
        </div>

        {/* The string, from the shackle or handle down to the tag */}
        <svg aria-hidden viewBox="0 0 240 168" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <path d="M74 14 C 92 70, 112 96, 134 104" fill="none" stroke="#e8dcc0" strokeWidth="1.6" strokeLinecap="round" opacity=".85" />
        </svg>

        <div className="sm-tag absolute left-[7.6rem] top-[5.9rem] w-[7.4rem] rotate-[-5deg] py-1.5 pl-5 pr-2 sm:w-[8.6rem]">
          <span aria-hidden className="sm-eyelet" />
          <p className="sm-print text-[10px] tracking-[0.1em]">
            {solved ? "OPENED" : "LOCKED"} · {lock.kind === "text" ? w("lock_word") : `${lock.code_length} DIGITS`}
          </p>
          <p className="sm-hand line-clamp-2 text-[14px] leading-tight">{lock.title}</p>
        </div>
      </div>
    </Link>
  );
}
