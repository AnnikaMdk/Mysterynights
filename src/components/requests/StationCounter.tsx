"use client";

import Link from "next/link";
import type { RequestDeskProps } from "@/components/requests/RequestDesk";
import type { RequestMenuRow } from "@/lib/types";

const TILTS = [-0.9, 0.7, -0.4, 1.1, -1.2];

/** An answer, handed back as a card ticket with a stamp across it. */
function Ticket({ row, now, tilt }: { row: RequestMenuRow; now?: boolean; tilt: number }) {
  return (
    <div className="sr-ticket-wrap" style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <div className="sr-ticket">
        <div className="flex items-start justify-between gap-4">
          <p className="sr-read text-[17px] leading-snug font-bold">{row.label}</p>
          <span className={`sr-stamp shrink-0 text-[13px] ${row.granted ? "text-[#1c5a3c]" : "text-[#a3221f]"}`}>
            {row.granted ? "APPROVED" : "DENIED"}
          </span>
        </div>
        {now && <p className="sr-type mt-1 text-[13px] font-bold">JUST NOW</p>}
        {row.response && (
          <p className="sr-read mt-2 text-[16px] leading-relaxed whitespace-pre-wrap">{row.response}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Modern India's request desk: the booking office window, and the counter
 * in front of it. You mark a line in the register, hand it in, and the
 * answer comes back through the bars as a stamped ticket.
 *
 * Same props and same words as the desk the other themes use. The register
 * replaces their dropdown: a case can have thirty requests, and a team
 * reads the list together.
 */
export default function StationCounter({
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
    <main className="sr-counter min-h-screen overflow-x-hidden pb-24">
      <div className="sr-window">
        <div aria-hidden className="sr-bars" />
        <div className="absolute inset-x-0 top-12 z-10 flex justify-center px-16">
          <h1 className="sr-board text-[26px] sm:text-[36px]">REQUEST DESK</h1>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        {backHref && (
          <Link href={backHref} className="sr-slip-link mt-7">
            {backLabel}
          </Link>
        )}

        {loaded && menu.length === 0 && !error ? (
          <div className="mt-12">
            <p className="sm-slip sr-read text-[17px]">THE DESK IS NOT TAKING REQUESTS ON THIS CASE YET.</p>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <fieldset disabled={busy} className="sr-register min-w-0">
              <legend className="sr-only">SUBMIT A REQUEST</legend>
              <p
                aria-hidden
                className="sr-read border-b-2 border-[#b0342e]/50 py-3 pr-4 pl-[4.2rem] text-[17px] font-bold"
              >
                SUBMIT A REQUEST
              </p>
              <div className="relative max-h-[52vh] overflow-y-auto lg:max-h-[58vh]">
                {open.length === 0 && loaded && (
                  <p className="sr-read py-4 pr-4 pl-[4.2rem] text-[16px]">
                    Nothing further can be requested at this stage.
                  </p>
                )}
                {open.map((m, i) => (
                  <label key={m.request_id} className="sr-row">
                    <input
                      type="radio"
                      name="request"
                      value={m.request_id}
                      checked={choice === m.request_id}
                      onChange={() => onChoose(m.request_id)}
                      className="sr-only"
                    />
                    <span aria-hidden className="text-right">
                      {choice === m.request_id ? (
                        <span className="sr-hand text-[22px] leading-none !text-[#a3221f]">✓</span>
                      ) : (
                        <span className="sr-type text-[14px]">{i + 1}</span>
                      )}
                    </span>
                    <span className="sr-read text-[17px] leading-snug">{m.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-8 lg:sticky lg:top-8">
              <div className="sr-sheet rotate-[0.8deg] py-6 pr-6 pl-12">
                <p className="sr-read text-[16px] leading-7">
                  Choose one from the list. You will be told whether it has been approved, and a refusal is final.
                </p>
                <p className="sr-hand mt-4 min-h-14 text-[20px] leading-7" aria-live="polite">
                  {chosen ? chosen.label : open.length > 0 ? "Select a request…" : ""}
                </p>
                {error && (
                  <p role="alert" className="sr-read mt-2 text-[16px] leading-7 text-[#a3221f]">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  onClick={onSubmit}
                  disabled={!choice || busy}
                  className="sr-send mt-4 text-[16px]"
                >
                  {busy ? "SENDING…" : "SEND TO THE DESK ›"}
                </button>
              </div>
              <div aria-live="polite">{just && <Ticket row={just} now tilt={-1} />}</div>
              <p className="font-[family-name:var(--font-mukta)] text-[15px] leading-relaxed text-[#ecdcc0]">
                One personnel file per stage of the case. Four interviews when the rooms open, and two more at each
                stage after that. Neither can be undone, and the rest of the desk is free.
              </p>
            </div>
          </div>
        )}

        {earlier.length > 0 && (
          <section className="mt-14">
            <h2 className="sm-slip sr-hand text-[18px]">ON YOUR CASE FILE</h2>
            <div className="mt-6 gap-8 md:columns-2">
              {earlier.map((m, i) => (
                <div key={m.request_id} className="mb-6 break-inside-avoid">
                  <Ticket row={m} tilt={TILTS[i % TILTS.length]} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
