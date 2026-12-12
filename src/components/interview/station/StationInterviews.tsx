"use client";

/* eslint-disable @next/next/no-img-element -- the pictures may be remote
   Supabase Storage URLs, which next/image is not configured for. */

import type { InterviewGridProps } from "@/components/interview/InterviewGrid";
import type { Folder } from "@/lib/types";
import { useWords } from "@/lib/words";

const TILTS = [-2.2, 1.4, -0.8, 2.4, -1.6, 0.9, 1.9];
const DROPS = [0, 2.2, 0.8, 1.6, 0.3, 2.6, 1.1];

/** Nobody has photographed them yet: a figure against the light. */
export function NoPhotograph() {
  return (
    <svg aria-hidden viewBox="0 0 160 100" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
      <rect width="160" height="100" fill="#3b4038" />
      <rect x="84" y="10" width="54" height="62" fill="#c9b784" opacity=".55" />
      <path d="M102 10v62M120 10v62M84 40h54" stroke="#2c2f28" strokeWidth="2.5" />
      <path
        d="M28 100c0-27 10-36 25-38 5-1 5-5 3-8-12-14-5-32 8-32s20 18 8 32c-2 3-2 7 3 8 15 2 25 11 25 38z"
        fill="#171a16"
      />
    </svg>
  );
}

/**
 * The people in the case, pinned up on the waiting room wall.
 *
 * Whoever is ready to talk comes first and is bigger, because that is the
 * thing on this screen to act on. Everyone else is smaller, below them.
 * Same props and same words as the directory the other themes use.
 */
export default function StationInterviews({
  people,
  roster = {},
  picksLeft = 0,
  busy,
  error,
  onOpen,
  onAskAtDesk,
  onBack,
}: InterviewGridProps) {
  const w = useWords();
  const stateOf = (p: Folder) => roster[p.id]?.state ?? "available";
  const ready = people.filter((p) => stateOf(p) === "open");
  const rest = people.filter((p) => stateOf(p) !== "open");

  const print = (person: Folder, i: number, big: boolean) => {
    const state = stateOf(person);
    const toAsk = state === "available";
    const who = `${person.title}${person.subject ? `, ${person.subject}` : ""}`;
    const label =
      state === "open"
        ? `Enter the interview room for ${who}`
        : state === "closed"
          ? `Read your notes on ${who}`
          : toAsk
            ? `Ask the request desk for an interview with ${who}`
            : `${who}. No interview left at this stage of the case`;
    const picture = person.interview_room_url ?? person.interview_figure_url;
    return (
      <li
        key={person.id}
        style={{ marginTop: `${DROPS[i % DROPS.length]}rem` }}
        className={big ? "w-full max-w-[23rem]" : "w-[46%] max-w-[14.5rem] min-w-[9.5rem]"}
      >
        <button
          type="button"
          disabled={state === "unavailable"}
          onClick={() => (toAsk && onAskAtDesk ? onAskAtDesk() : onOpen(person.id))}
          aria-label={label}
          style={{ "--tilt": `${TILTS[i % TILTS.length]}deg` } as React.CSSProperties}
          className="sr-print w-full"
        >
          <span className="relative block aspect-[8/5] overflow-hidden bg-[#2b2a24]">
            {picture ? (
              <img
                src={picture}
                alt=""
                className={`h-full w-full ${person.interview_room_url ? "object-cover" : "object-contain object-bottom"}`}
              />
            ) : (
              <NoPhotograph />
            )}
            {(state === "open" || state === "closed") && (
              <span
                className={`sr-stamp absolute right-2 bottom-2 bg-[#f6f1e4]/90 ${big ? "text-[14px]" : "text-[11px]"} ${
                  state === "open" ? "text-[#1c5a3c]" : "text-[#5b3a86]"
                }`}
              >
                {state === "open" ? w("interview_open") : "INTERVIEWED"}
              </span>
            )}
          </span>

          <span className={`sr-hand mt-2 block leading-tight ${big ? "text-[22px]" : "text-[16px]"}`}>
            {person.title}
          </span>
          {person.subject && (
            <span className={`sr-read block leading-snug ${big ? "text-[15px]" : "text-[13px]"}`}>{person.subject}</span>
          )}
          <span className="sr-type mt-1.5 flex flex-wrap justify-between gap-x-3 text-[12px] font-bold">
            {person.is_suspect && <span className="text-[#a3221f]">PRIORITY SUSPECT</span>}
            <span className="ml-auto">
              {state === "open"
                ? "ENTER ROOM ›"
                : state === "closed"
                  ? "READ THE SUMMARY ›"
                  : toAsk
                    ? "ASK AT THE DESK ›"
                    : "NOT NOW"}
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <main className="sr-wall min-h-screen overflow-x-hidden px-4 pb-44 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start gap-x-10 gap-y-5 pt-16 pr-14 sm:pr-16">
          <h1 className="sr-board text-[26px] sm:text-[36px]">{w("interviews_title")}</h1>
          <div className="flex max-w-md flex-col items-start gap-4">
            <button type="button" onClick={onBack} className="sr-slip-link">
              ‹ RETURN TO DESK
            </button>
            {people.length > 0 && (
              <p
                className="sm-slip sr-read text-[15px] leading-snug"
                style={{ "--slip-tilt": "0.8deg" } as React.CSSProperties}
              >
                {picksLeft > 0
                  ? `${picksLeft === 1 ? "ONE INTERVIEW" : `${picksLeft} INTERVIEWS`} AT THIS STAGE, REQUESTED AT THE DESK. THEY CANNOT BE TAKEN BACK.`
                  : "NO INTERVIEW LEFT UNTIL THE CASE MOVES ON."}
              </p>
            )}
          </div>
        </header>

        {error && (
          <p role="alert" className="sm-slip sr-read mt-8 text-[15px]">
            <strong className="text-[#a3221f]">{w("room_fault")}</strong> {error}
          </p>
        )}

        {busy ? (
          <p role="status" aria-label="Loading" className="mt-24 text-center text-[28px] text-[#f6f1e4]">
            …
          </p>
        ) : people.length === 0 ? (
          <div
            className="sr-print mx-auto mt-16 max-w-md px-7 py-6"
            style={{ "--tilt": "-1.2deg" } as React.CSSProperties}
          >
            <h2 className="sr-hand text-[20px] leading-tight">{w("interviews_none")}</h2>
            <p className="sr-read mt-3 text-[16px] leading-relaxed">{w("interviews_none_text")}</p>
          </div>
        ) : (
          <>
            {ready.length > 0 && (
              <ul className="mt-12 flex flex-wrap items-start justify-center gap-x-10 gap-y-8 sm:justify-start">
                {ready.map((p, i) => print(p, i, true))}
              </ul>
            )}
            {rest.length > 0 && (
              <ul className="mt-12 flex flex-wrap items-start justify-center gap-x-5 gap-y-6 sm:justify-start sm:gap-x-8">
                {rest.map((p, i) => print(p, i + 3, false))}
              </ul>
            )}
          </>
        )}
      </div>
    </main>
  );
}
