"use client";

import Link from "next/link";
import type { LockPublic } from "@/lib/types";

const ROTATIONS = [-2.6, 1.4, -0.8, 2.2, -1.9];

/**
 * A locked brass case on the desk. Reads as an object rather than a document,
 * so it's obvious at a glance that this one isn't for reading.
 */
export default function DeskLock({
  lock,
  index,
  isNew,
  solved,
}: {
  lock: LockPublic;
  index: number;
  isNew?: boolean;
  solved?: boolean;
}) {
  const rotate = ROTATIONS[index % ROTATIONS.length];

  return (
    <Link
      href={`/lock/${lock.id}`}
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
      <div
        aria-hidden
        className="absolute -bottom-2 left-4 right-4 h-6 rounded-[50%] bg-black/60 blur-md transition-all duration-300 group-hover:bottom-[-1.1rem] group-hover:bg-black/70 group-hover:blur-lg"
      />

      <div className="relative transition-transform duration-300 ease-out group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
        <div
          className="relative h-[9.75rem] rounded-md border-2 border-[#6d5122] shadow-[0_10px_30px_rgba(0,0,0,.7)] transition-shadow duration-300 group-hover:shadow-[0_18px_44px_rgba(0,0,0,.8)]"
          style={{
            background:
              "linear-gradient(160deg, #3b2f16 0%, #241c11 55%, #16110a 100%)",
          }}
        >
          {/* Hinges */}
          <div className="absolute left-0 top-6 h-4 w-1.5 rounded-r bg-[#8a6a2e]" />
          <div className="absolute left-0 bottom-6 h-4 w-1.5 rounded-r bg-[#8a6a2e]" />

          {/* Clasp */}
          <div
            className={`absolute right-3 top-1/2 h-8 w-6 -translate-y-1/2 rounded-sm border-2 ${
              solved
                ? "border-[#5f8a3a] bg-[#5f8a3a]/25"
                : "border-[#b08d4f] bg-[#3b2f16]"
            }`}
          >
            <div
              className={`mx-auto mt-1 h-2 w-2 rounded-full ${
                solved ? "bg-[#9ecb6e]" : "bg-[#d8b268]"
              }`}
            />
          </div>

          <div className="relative z-10 flex h-full flex-col justify-between p-4 pr-12">
            <div>
              <p className="typewriter text-[9px] tracking-[0.22em] text-[#b08d4f]">
                {solved ? "OPENED" : "LOCKED"}
              </p>
              <p className="typewriter mt-1 line-clamp-2 text-[15px] leading-tight tracking-[0.06em] text-[#e8dcc4]">
                {lock.title}
              </p>
            </div>

            <div className="flex items-end justify-between gap-2">
              <span className="font-mono text-[9px] text-[#8a7b60]">
                REF/{lock.id.slice(0, 6).toUpperCase()}
              </span>
              <span className="border border-[#b08d4f]/60 px-1.5 py-0.5 font-mono text-[7px] tracking-[0.16em] text-[#b08d4f]">
                {lock.kind === "text" ? "CIPHER" : `${lock.code_length} DIGITS`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
