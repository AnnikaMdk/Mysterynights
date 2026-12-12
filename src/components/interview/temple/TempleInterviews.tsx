"use client";

/* eslint-disable @next/next/no-img-element -- the pictures may be remote
   Supabase Storage URLs, which next/image is not configured for. */

import { Diya, Niche, NoPortrait } from "@/components/desk/temple/Arch";
import type { InterviewGridProps } from "@/components/interview/InterviewGrid";
import type { Folder } from "@/lib/types";
import { useWords } from "@/lib/words";

// Madder, peacock, leaf, indigo, lotus.
const BANDS = ["#8c2a26", "#1f5a5a", "#3f6b4c", "#2c3e74", "#9c3f5c"];
const BIG = ["w-[16rem]", "w-[14.75rem]", "w-[15.5rem]"];
const SMALL = ["w-[8rem] sm:w-[10.75rem]", "w-[7.4rem] sm:w-[9.75rem]", "w-[7.7rem] sm:w-[10.25rem]"];

/**
 * The people in the case, each in a painted niche along one wall, over a
 * single stone ledge.
 *
 * Whoever is ready to talk comes first and is bigger, with a lamp lit in
 * front of them. Same props and same words as the directory the other
 * themes use.
 */
export default function TempleInterviews({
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

  const niche = (person: Folder, i: number, big: boolean) => {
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
    const size = (big ? BIG : SMALL)[i % 3];
    return (
      <li key={person.id} className={big ? "w-full sm:w-[19rem]" : "w-1/2 sm:w-[13.5rem]"}>
        <button
          type="button"
          disabled={state === "unavailable"}
          onClick={() => (toAsk && onAskAtDesk ? onAskAtDesk() : onOpen(person.id))}
          aria-label={label}
          className="tn-person"
        >
          <span className={`flex items-end justify-center ${big ? "h-[18rem]" : "h-[10rem] sm:h-[12.25rem]"}`}>
            <Niche band={BANDS[i % BANDS.length]} className={size}>
              {picture ? (
                <img
                  src={picture}
                  alt=""
                  className={`h-full w-full ${
                    person.interview_room_url ? "object-cover object-[19%_30%]" : "object-contain object-bottom"
                  }`}
                />
              ) : (
                <NoPortrait />
              )}
            </Niche>
          </span>
          <span className="tn-ledge block">
            {(state === "open" || state === "closed") && (
              <Diya lit={state === "open"} className={`absolute bottom-[9px] ${big ? "left-5 w-14" : "left-2 w-9"}`} />
            )}
          </span>

          <span className="block px-3 pt-5 text-center">
            <span className={`tn-ink block leading-tight ${big ? "text-[25px]" : "text-[18px]"}`}>{person.title}</span>
            {person.subject && (
              <span className={`tn-read mt-0.5 block leading-snug ${big ? "text-[15px]" : "text-[13px]"}`}>
                {person.subject}
              </span>
            )}
            {person.is_suspect && (
              <span className="tn-read mt-1 block text-[12px] font-bold !text-[#8c1712]">PRIORITY SUSPECT</span>
            )}
            {(state === "open" || state === "closed") && (
              <span className={`tn-read mt-1 block font-bold ${big ? "text-[13px]" : "text-[12px]"}`}>
                {state === "open" ? w("interview_open") : "INTERVIEWED"}
              </span>
            )}
            {state === "unavailable" ? (
              <span className="tn-read mt-2 block text-[12px] font-semibold">NOT NOW</span>
            ) : (
              <span
                className={`tn-read mt-2 inline-block border-b-2 border-[#8c2a26] pb-0.5 font-bold ${
                  big ? "text-[14px]" : "text-[12px]"
                }`}
              >
                {state === "open" ? "ENTER ROOM ›" : state === "closed" ? "READ THE SUMMARY ›" : "ASK AT THE DESK ›"}
              </span>
            )}
          </span>
        </button>
      </li>
    );
  };

  return (
    <main className="tn-gallery min-h-screen overflow-x-hidden pb-24">
      <div aria-hidden className="tn-toran" />
      <div className="mx-auto max-w-6xl px-4 pr-14 sm:px-8 sm:pr-20">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pt-6">
          <h1 className="tn-ink text-[38px] leading-none sm:text-[58px]">{w("interviews_title")}</h1>
          <button type="button" onClick={onBack} className="tn-cart tn-ink text-[16px]">
            ‹ RETURN TO DESK
          </button>
        </header>
        {people.length > 0 && (
          <p className="tn-read mt-4 max-w-xl text-[15px] leading-relaxed font-semibold">
            {picksLeft > 0
              ? `${picksLeft === 1 ? "ONE INTERVIEW" : `${picksLeft} INTERVIEWS`} AT THIS STAGE, REQUESTED AT THE DESK. THEY CANNOT BE TAKEN BACK.`
              : "NO INTERVIEW LEFT UNTIL THE CASE MOVES ON."}
          </p>
        )}

        {error && (
          <p role="alert" className="tn-read mt-6 bg-[#f4e6c3] px-5 py-3 text-[15px]">
            <strong className="text-[#8c1712]">{w("room_fault")}</strong> {error}
          </p>
        )}

        {busy ? (
          <p role="status" aria-label="Loading" className="tn-ink mt-24 text-center text-[28px]">
            …
          </p>
        ) : people.length === 0 ? (
          <div className="mt-16 max-w-lg">
            <h2 className="tn-ink text-[26px] leading-tight">{w("interviews_none")}</h2>
            <p className="tn-read mt-3 text-[16px] leading-relaxed">{w("interviews_none_text")}</p>
          </div>
        ) : (
          <>
            {ready.length > 0 && (
              <ul className="mt-9 flex flex-wrap items-start gap-y-12">{ready.map((p, i) => niche(p, i, true))}</ul>
            )}
            {rest.length > 0 && (
              <ul className="mt-14 flex flex-wrap items-start gap-y-12">{rest.map((p, i) => niche(p, i + 2, false))}</ul>
            )}
          </>
        )}
      </div>
    </main>
  );
}
