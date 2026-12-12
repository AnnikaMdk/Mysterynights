"use client";

/* eslint-disable @next/next/no-img-element -- the pictures may be remote
   Supabase Storage URLs, which next/image is not configured for. */

import { useState } from "react";
import { figureFor, type InterviewRoomProps } from "@/components/interview/InterviewRoom";
import { useAnswerCard, useTyped } from "@/components/interview/hooks";
import Spoken from "@/components/interview/Spoken";
import { NoPhotograph } from "@/components/interview/station/StationInterviews";
import { useWords } from "@/lib/words";

/**
 * Modern India's interview room: the person where they are, filling the
 * screen, and the statement sheet you are writing on laid over the side.
 *
 * Same props and same rules as the chamber the other themes use. Prepared
 * questions and their answers only appear when the manager has handed them
 * over.
 */
export default function StationRoom({
  person,
  questions,
  asked,
  open,
  replies,
  chosen,
  heard,
  onReply,
  onAsk,
  onType,
  askResult,
  onClose,
  onBack,
  busy,
  error,
}: InterviewRoomProps) {
  const w = useWords();
  const [draft, setDraft] = useState("");
  const { lastTriggerRef, dialogRef, closeBtnRef } = useAnswerCard(open, onClose);
  const answer = useTyped(open?.answer ?? "", open?.id ?? "");
  const comeback = useTyped(chosen?.response ?? "", chosen?.id ?? "");
  const askedCount = questions.filter((q) => asked.has(q.id)).length;
  const posture = open ? figureFor(person, open, chosen) : person.interview_figure_url;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#15110e] lg:h-screen lg:overflow-hidden">
      {/* The person. On a wide screen the photograph runs under the edge of
          the sheet, and fades into the dark behind it. */}
      <div className="relative aspect-[16/11] w-full overflow-hidden lg:absolute lg:inset-y-0 lg:left-0 lg:aspect-auto lg:w-[calc(100%-25rem)]">
        {person.interview_room_url ? (
          <img
            src={person.interview_room_url}
            alt={person.title}
            className="absolute inset-0 h-full w-full object-cover object-[38%_30%]"
          />
        ) : (
          !posture && (
            <div className="absolute inset-0">
              <NoPhotograph />
            </div>
          )
        )}
        {posture && (
          <img
            key={posture}
            src={posture}
            alt={person.title}
            className="interview-cutout-enter absolute inset-x-0 bottom-0 mx-auto max-h-[92%] object-contain object-bottom"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,9,7,.55),transparent_22%,transparent_65%,rgba(12,9,7,.7))] lg:bg-[linear-gradient(180deg,rgba(12,9,7,.5),transparent_20%,transparent_70%,rgba(12,9,7,.75)),linear-gradient(270deg,#15110e,transparent_22%)]"
        />
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to the interview list"
          className="sr-slip-link absolute top-5 left-5 z-10 sm:left-8"
        >
          ‹ ROSTER
        </button>
        {/* Who this is, on the lower edge of their own photograph. */}
        <div className="absolute bottom-9 left-5 z-10 max-w-[80%] sm:left-8 lg:bottom-8">
          <h1 className="font-[family-name:var(--font-mukta)] text-[26px] leading-tight font-bold text-[#fff6e8] sm:text-[38px]">
            {person.title}
          </h1>
          {person.subject && (
            <p className="font-[family-name:var(--font-mukta)] text-[16px] text-[#eadcc4] sm:text-[18px]">
              {person.subject}
            </p>
          )}
        </div>
      </div>

      {/* The statement sheet. */}
      <section
        aria-label="Prepared lines of questioning"
        className="sr-sheet relative z-20 mx-3 -mt-5 mb-10 min-h-[20rem] pt-7 pr-5 pb-10 pl-12 sm:mx-8 lg:absolute lg:top-8 lg:right-[5.5rem] lg:bottom-0 lg:m-0 lg:w-[27rem] lg:rotate-[0.6deg] lg:overflow-y-auto"
      >
        {person.is_suspect && <p className="sr-stamp absolute top-5 right-5 text-[13px] text-[#a3221f]">SUSPECT</p>}
        {person.interview_intro && (
          <p className={`sr-read text-[16px] leading-7 italic ${person.is_suspect ? "pr-24" : ""}`}>
            {person.interview_intro}
          </p>
        )}
        {error && (
          <p role="alert" className="sr-read mt-4 text-[15px] leading-7 text-[#a3221f]">
            <strong>{w("room_fault")}</strong> {error}
          </p>
        )}

        <form
          className={person.interview_intro ? "mt-7" : "mt-10"}
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim() || busy) return;
            void onType(draft.trim());
            setDraft("");
          }}
        >
          <label htmlFor="ask" className="sr-read text-[15px] font-bold">
            PUT A QUESTION
          </label>
          <div className="flex items-end gap-3">
            <input
              id="ask"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask them anything…"
              autoComplete="off"
              disabled={busy}
              className="sr-line min-w-0 flex-1"
            />
            <button type="submit" disabled={busy || !draft.trim()} className="sr-send shrink-0 text-[15px]">
              ASK
            </button>
          </div>
        </form>

        <div aria-live="polite">
          {askResult && (
            <div className="mt-7">
              <p className="sr-hand text-[18px] leading-7">You said: {askResult.asked}</p>
              {askResult.result.matched && askResult.result.question && (
                <p className="sr-type text-[13px] leading-7">TAKEN AS: {askResult.result.question}</p>
              )}
              <p className="sr-read mt-3 text-[17px] leading-7 whitespace-pre-wrap">{askResult.result.answer}</p>
              {askResult.result.tell && (
                <p className="sr-read mt-3 text-[16px] leading-7 text-[#8a3d12] italic">{askResult.result.tell}</p>
              )}
              {(askResult.result.replies ?? []).length > 0 && (
                <>
                  <p className="sr-read mt-6 text-[15px] font-bold">YOU COULD ASK</p>
                  <ul className="mt-1 space-y-2">
                    {(askResult.result.replies ?? []).map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onType(r.reply)}
                          className="sr-pen py-1 text-[17px] leading-6"
                        >
                          {r.reply}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        {questions.length === 0 ? (
          !askResult && (
            <p className="sr-read mt-7 text-[16px] leading-7">
              Nothing has been written out for you. Put your own questions to {person.title} in the box, in your own
              words. They will answer what they are willing to answer and no more.
            </p>
          )
        ) : (
          <div className="mt-9">
            <h2 className="sr-read flex flex-wrap justify-between text-[15px] font-bold">
              PREPARED QUESTIONS
              <span className="sr-type text-[13px]">
                {askedCount} OF {questions.length} PUT
              </span>
            </h2>
            <ol className="mt-2 space-y-2">
              {questions.map((q) => (
                <li key={q.id} className="relative">
                  {/* Ticked in the margin once it has been put to them. */}
                  {asked.has(q.id) && (
                    <span aria-hidden className="sr-hand absolute top-0.5 -left-8 text-[20px] !text-[#a3221f]">
                      ✓
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      // Safari does not focus a button on click, so name the
                      // trigger here for focus to come back to.
                      lastTriggerRef.current = e.currentTarget;
                      onAsk(q);
                    }}
                    aria-label={`${q.question}${asked.has(q.id) ? " (already asked)" : ""}`}
                    className={`sr-pen py-1 text-[17px] leading-6 ${asked.has(q.id) ? "!text-[#5d6178]" : ""}`}
                  >
                    {q.question}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {open && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[65] flex items-end justify-center overflow-y-auto bg-black/55 p-3 sm:items-center sm:p-8"
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="station-answer"
            className="sr-sheet max-h-[88vh] w-full max-w-2xl overflow-y-auto py-8 pr-6 pl-12 sm:rotate-[-0.5deg] sm:pr-10"
          >
            <h3 id="station-answer" className="sr-hand text-[21px] leading-7">
              {open.question}
            </h3>
            <div className="mt-5" onClick={answer.done ? undefined : answer.skip}>
              <Spoken className="sr-read" full={open.answer} shown={answer.shown} done={answer.done} />
            </div>

            {answer.done && replies.length > 0 && (
              <div className="mt-7">
                <p className="sr-read text-[15px] font-bold">{chosen ? "YOU SAID" : "WHAT DO YOU SAY?"}</p>
                {chosen && (
                  <>
                    <p className="sr-hand mt-1 text-[18px] leading-7">{chosen.reply}</p>
                    <div className="mt-3">
                      <Spoken className="sr-read" full={chosen.response} shown={comeback.shown} done={comeback.done} />
                    </div>
                  </>
                )}
                <ul className="mt-2 space-y-2">
                  {replies
                    .filter((r) => r.id !== chosen?.id)
                    .map((r) => (
                      <li key={r.id}>
                        <button type="button" onClick={() => onReply(r)} className="sr-pen py-1 text-[17px] leading-6">
                          {r.reply}
                          {heard.has(r.id) && <span className="sr-type ml-3 text-[12px]">HEARD</span>}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            )}

            <button ref={closeBtnRef} type="button" onClick={onClose} className="sr-send mt-8 text-[15px]">
              DISMISS STATEMENT ›
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
