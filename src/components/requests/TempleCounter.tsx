"use client";

import Link from "next/link";
import type { RequestDeskProps } from "@/components/requests/RequestDesk";
import type { RequestMenuRow } from "@/lib/types";

const TILTS = [-0.7, 0.6, -0.3, 0.9, -1];

/** An answer: a sheet of handmade paper, with the office's seal on it. */
function Answer({ row, now, tilt }: { row: RequestMenuRow; now?: boolean; tilt: number }) {
  return (
    <div className="tn-paper px-6 py-5" style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="tn-ink text-[19px] leading-snug">{row.label}</p>
          {now && <p className="tn-read mt-1 text-[12px] font-bold">JUST NOW</p>}
        </div>
        <span className={`tn-seal ${row.granted ? "text-[#235238]" : "text-[#98251d]"}`}>
          {row.granted ? "APPROVED" : "DENIED"}
        </span>
      </div>
      {row.response && (
        <p className="tn-read mt-2 text-[15.5px] leading-relaxed whitespace-pre-wrap">{row.response}</p>
      )}
    </div>
  );
}

/**
 * Old India's request desk: the record keeper's place on an indigo
 * dhurrie, the old papers tied in cloth on the shelf behind. Requests are
 * entries in a bahi-khata, the red cloth account book, and the answers come
 * back on handmade paper under a seal.
 *
 * Same props and same words as the desk the other themes use. The book
 * replaces their dropdown: a case can have thirty requests, and a team
 * reads the list together.
 */
export default function TempleCounter({
  menu,
  choice,
  onChoose,
  onSubmit,
  justAnswered,
  loaded,
  busy,
  error,
  backHref,
  backLabel = "‹ BACK TO THE DESK",
}: RequestDeskProps) {
  const open = menu.filter((m) => !m.answered);
  const just = menu.find((m) => m.answered && m.request_id === justAnswered);
  const earlier = menu.filter((m) => m.answered && m !== just);
  const chosen = open.find((m) => m.request_id === choice);

  return (
    <main className="tn-dhurrie min-h-screen overflow-x-hidden pb-24">
      {/* The torn edge of handmade paper, for .tn-paper. */}
      <svg aria-hidden className="absolute h-0 w-0">
        <filter id="tn-rough" x="-3%" y="-6%" width="106%" height="112%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="7" />
        </filter>
      </svg>

      <div className="tn-shelf" />

      <div className="mx-auto max-w-6xl px-4 pr-14 sm:px-8 sm:pr-20">
        <header className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 pt-7">
          <h1 className="tn-ink text-[38px] leading-none !text-[#f8e6bd] sm:text-[54px]">REQUEST DESK</h1>
          {backHref && (
            <Link href={backHref} className="tn-cart tn-ink text-[16px]">
              {backLabel}
            </Link>
          )}
        </header>

        {loaded && menu.length === 0 && !error ? (
          <p className="tn-read mt-10 text-[18px] !text-[#f8e6bd]">THE DESK IS NOT TAKING REQUESTS ON THIS CASE YET.</p>
        ) : (
          <div className="mt-8 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <fieldset disabled={busy} className="tn-bahi min-w-0">
              <legend className="sr-only">SUBMIT A REQUEST</legend>
              <div className="tn-pages">
                <p aria-hidden className="tn-ink border-b border-[#8c2a26]/60 py-3 pr-4 pl-[3.8rem] text-[20px]">
                  SUBMIT A REQUEST
                </p>
                <div className="relative max-h-[52vh] overflow-y-auto py-2 lg:max-h-[56vh]">
                  {open.length === 0 && loaded && (
                    <p className="tn-read py-3 pr-4 pl-[3.8rem] text-[16px]">
                      Nothing further can be requested at this stage.
                    </p>
                  )}
                  {open.map((m, i) => (
                    <label key={m.request_id} className="tn-entry">
                      <input
                        type="radio"
                        name="request"
                        value={m.request_id}
                        checked={choice === m.request_id}
                        onChange={() => onChoose(m.request_id)}
                        className="sr-only"
                      />
                      <span aria-hidden className="tn-ink text-right text-[16px]">
                        {choice === m.request_id ? <span className="tn-petal ml-auto block" data-on /> : i + 1}
                      </span>
                      <span className="tn-read text-[16px] leading-snug">{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>

            <div className="flex flex-col gap-9 lg:sticky lg:top-8">
              <div className="tn-paper px-7 py-6" style={{ "--tilt": "0.6deg" } as React.CSSProperties}>
                <p className="tn-read text-[15.5px] leading-relaxed">
                  Choose one from the list. You will be told whether it has been approved, and a refusal is final.
                </p>
                <p className="tn-ink mt-4 min-h-14 text-[21px] leading-snug" aria-live="polite">
                  {chosen ? chosen.label : open.length > 0 ? "Select a request…" : ""}
                </p>
                {error && (
                  <p role="alert" className="tn-read mt-2 text-[15.5px] leading-relaxed !text-[#98251d]">
                    {error}
                  </p>
                )}
                <button type="button" onClick={onSubmit} disabled={!choice || busy} className="tn-press mt-4">
                  {busy ? "SENDING…" : "SEND TO THE DESK ›"}
                </button>
              </div>
              <div aria-live="polite">{just && <Answer row={just} now tilt={-0.8} />}</div>
              <p className="tn-read text-[15px] leading-relaxed !text-[#f3e3c0]">
                One personnel file per stage of the case. Four interviews when the rooms open, and two more at each
                stage after that. Neither can be undone, and the rest of the desk is free.
              </p>
            </div>
          </div>
        )}

        {earlier.length > 0 && (
          <section className="mt-16">
            <h2 className="tn-cart tn-ink text-[20px]">ON YOUR CASE FILE</h2>
            <div className="mt-7 gap-9 md:columns-2">
              {earlier.map((m, i) => (
                <div key={m.request_id} className="mb-7 break-inside-avoid">
                  <Answer row={m} tilt={TILTS[i % TILTS.length]} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
