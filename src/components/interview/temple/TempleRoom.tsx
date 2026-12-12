"use client";

/* eslint-disable @next/next/no-img-element -- the pictures may be remote
   Supabase Storage URLs, which next/image is not configured for. */

import { useState, type ReactNode } from "react";
import { NoPortrait } from "@/components/desk/temple/Arch";
import { figureFor, type InterviewRoomProps } from "@/components/interview/InterviewRoom";
import { useAnswerCard, useTyped } from "@/components/interview/hooks";
import Spoken from "@/components/interview/Spoken";
import { useWords } from "@/lib/words";

/** Something that can be said, with a lotus petal beside it. */
function Say({ used, children, ...rest }: { used?: boolean; children: ReactNode } & React.ComponentProps<"button">) {
  return (
    <button type="button" className="tn-say" {...rest}>
      <span aria-hidden className="tn-petal" data-on={used || undefined} />
      <span>{children}</span>
    </button>
  );
}

/**
 * Old India's interview room: the person where they are, under a garland
 * hung over the doorway, and a painted scroll unrolled beside them with the
 * questions on it.
 *
 * Same props and same rules as the chamber the other themes use. Prepared
 * questions and their answers only appear when the manager has handed them
 * over.
 */
export default function TempleRoom({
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
    <main className="relative min-h-screen overflow-x-hidden bg-[#2a1511] lg:h-screen lg:overflow-hidden">
      <div aria-hidden className="tn-toran absolute inset-x-0 top-0 z-10" />

      {/* The person. On a wide screen the picture runs under the edge of the
          scroll, and fades into the dark behind it. */}
      <div className="relative aspect-[16/12] w-full overflow-hidden lg:absolute lg:inset-y-0 lg:left-0 lg:aspect-auto lg:w-[calc(100%-25rem)]">
        {person.interview_room_url ? (
          <img
            src={person.interview_room_url}
            alt={person.title}
            className="absolute inset-0 h-full w-full object-cover object-[38%_30%]"
          />
        ) : (
          !posture && (
            <div className="absolute inset-0">
              <NoPortrait />
            </div>
          )
        )}
        {posture && (
          <img
            key={posture}
            src={posture}
            alt={person.title}
            className="interview-cutout-enter absolute inset-x-0 bottom-0 mx-auto max-h-[88%] object-contain object-bottom"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,transparent_60%,rgba(34,14,10,.82))] lg:bg-[linear-gradient(180deg,transparent_66%,rgba(34,14,10,.82)),linear-gradient(270deg,#2a1511,transparent_22%)]"
        />
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to the interview list"
          className="tn-cart tn-ink !absolute top-[4.4rem] left-5 z-10 text-[16px] sm:left-8"
        >
          ‹ ROSTER
        </button>
        {/* Who this is, on the lower edge of their own picture. */}
        <div className="absolute bottom-8 left-5 z-10 max-w-[85%] sm:left-8">
          <h1 className="tn-ink text-[28px] leading-tight !text-[#fdeeca] sm:text-[44px]">{person.title}</h1>
          {person.subject && <p className="tn-read text-[15px] !text-[#f0dcb4] sm:text-[18px]">{person.subject}</p>}
        </div>
      </div>

      {/* The scroll. */}
      <section
        aria-label="Prepared lines of questioning"
        className="tn-scroll z-20 mx-5 -mt-4 mb-10 sm:mx-10 lg:!absolute lg:top-[4.6rem] lg:right-[5.75rem] lg:bottom-6 lg:m-0 lg:w-[27rem]"
      >
        <div className="tn-sheet px-5 py-7 sm:px-7">
          {person.is_suspect && <p className="tn-read mb-2 text-[14px] font-extrabold !text-[#98251d]">SUSPECT</p>}
          {person.interview_intro && (
            <p className="tn-read text-[15.5px] leading-7 italic">{person.interview_intro}</p>
          )}
          {error && (
            <p role="alert" className="tn-read mt-4 text-[15px] leading-7 !text-[#98251d]">
              <strong>{w("room_fault")}</strong> {error}
            </p>
          )}

          <form
            className={person.interview_intro ? "mt-6" : ""}
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim() || busy) return;
              void onType(draft.trim());
              setDraft("");
            }}
          >
            <label htmlFor="ask" className="tn-read text-[14px] font-bold">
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
                className="tn-line min-w-0 flex-1"
              />
              <button type="submit" disabled={busy || !draft.trim()} className="tn-press shrink-0">
                ASK
              </button>
            </div>
          </form>

          <div aria-live="polite">
            {askResult && (
              <div className="mt-7">
                <p className="tn-ink text-[19px] leading-7">You said: {askResult.asked}</p>
                {askResult.result.matched && askResult.result.question && (
                  <p className="tn-read mt-1 text-[13px] leading-6">TAKEN AS: {askResult.result.question}</p>
                )}
                <p className="tn-read mt-3 text-[16px] leading-7 whitespace-pre-wrap">{askResult.result.answer}</p>
                {askResult.result.tell && (
                  <p className="tn-read mt-3 text-[15.5px] leading-7 !text-[#85303f] italic">{askResult.result.tell}</p>
                )}
                {(askResult.result.replies ?? []).length > 0 && (
                  <>
                    <p className="tn-read mt-6 mb-1 text-[14px] font-bold">YOU COULD ASK</p>
                    <ul>
                      {(askResult.result.replies ?? []).map((r) => (
                        <li key={r.id}>
                          <Say disabled={busy} onClick={() => void onType(r.reply)}>
                            {r.reply}
                          </Say>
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
              <p className="tn-read mt-7 text-[15.5px] leading-7">
                Nothing has been written out for you. Put your own questions to {person.title} in the box, in your own
                words. They will answer what they are willing to answer and no more.
              </p>
            )
          ) : (
            <div className="mt-8">
              <h2 className="tn-read mb-1 flex flex-wrap justify-between text-[14px] font-bold">
                PREPARED QUESTIONS
                <span className="font-semibold">
                  {askedCount} OF {questions.length} PUT
                </span>
              </h2>
              <ol>
                {questions.map((q) => (
                  <li key={q.id}>
                    <Say
                      used={asked.has(q.id)}
                      onClick={(e) => {
                        // Safari does not focus a button on click, so name the
                        // trigger here for focus to come back to.
                        lastTriggerRef.current = e.currentTarget;
                        onAsk(q);
                      }}
                      aria-label={`${q.question}${asked.has(q.id) ? " (already asked)" : ""}`}
                    >
                      {q.question}
                    </Say>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      {open && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[65] flex items-end justify-center bg-[#1a0a08]/70 p-5 sm:items-center sm:p-8"
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="temple-answer"
            className="tn-scroll max-h-[88vh] w-full max-w-2xl"
          >
            <div className="tn-sheet px-5 py-8 sm:px-10">
              <h3 id="temple-answer" className="tn-ink text-[23px] leading-snug">
                {open.question}
              </h3>
              <div className="mt-5" onClick={answer.done ? undefined : answer.skip}>
                <Spoken className="tn-read" full={open.answer} shown={answer.shown} done={answer.done} />
              </div>

              {answer.done && replies.length > 0 && (
                <div className="mt-7">
                  <p className="tn-read text-[14px] font-bold">{chosen ? "YOU SAID" : "WHAT DO YOU SAY?"}</p>
                  {chosen && (
                    <>
                      <p className="tn-ink mt-1 text-[19px] leading-7">{chosen.reply}</p>
                      <div className="mt-3 mb-3">
                        <Spoken
                          className="tn-read"
                          full={chosen.response}
                          shown={comeback.shown}
                          done={comeback.done}
                        />
                      </div>
                    </>
                  )}
                  <ul className="mt-1">
                    {replies
                      .filter((r) => r.id !== chosen?.id)
                      .map((r) => (
                        <li key={r.id}>
                          <Say used={heard.has(r.id)} onClick={() => onReply(r)}>
                            {r.reply}
                            {heard.has(r.id) && <span className="tn-read ml-3 text-[12px]">HEARD</span>}
                          </Say>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              <button ref={closeBtnRef} type="button" onClick={onClose} className="tn-press mt-7">
                DISMISS STATEMENT ›
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
