"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { playSfx, SFX } from "@/lib/sfx";
import { useSettings } from "@/lib/settings";
import type { LockAttemptResult, LockPublic } from "@/lib/types";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

/**
 * A lock the players have to crack.
 *
 * The answer is never here. Every guess goes to try_lock(), which compares it
 * server-side, spends one of that player's attempts, and returns only whether
 * it opened and how many tries are left. Nothing in this component's props or
 * network traffic would help someone who opened devtools.
 */
export default function LockCase({
  lock,
  attemptsLeft,
  solved,
  movedOn = false,
  reward,
  onResult,
}: {
  lock: LockPublic;
  attemptsLeft: number;
  solved: boolean;
  /** A slide was fired by this lock. Only then is there anything to go to. */
  movedOn?: boolean;
  reward: string | null;
  onResult: (result: LockAttemptResult) => void;
}) {
  const { settings } = useSettings();
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  /** The analyst's door, open only once every try in the room is gone.
   *  `pieces` is the answer in shuffled parts — its words, or its letters if
   *  it is one word — and `picked` is the order they have put them in. The
   *  answer never reaches here any other way: the server serves the pieces
   *  only when it agrees there is nothing left to try. */
  const [pieces, setPieces] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [salvaging, setSalvaging] = useState(false);
  const [salvageNote, setSalvageNote] = useState<string | null>(null);

  const asLetters = !!pieces && pieces.every((x) => x.length === 1);
  const assembled = (pieces ?? [])
    .filter((_, i) => picked.includes(i))
    .length
    ? picked.map((i) => pieces![i]).join(asLetters ? "" : " ")
    : "";

  async function askForAnalyst() {
    setSalvaging(true);
    setSalvageNote(null);
    const { data, error } = await supabase.rpc("lock_salvage", {
      p_lock_id: lock.id,
    });
    setSalvaging(false);

    const row = (Array.isArray(data) ? data[0] : data) as
      | { ok: boolean; pieces: string[] | null; message: string }
      | null;

    if (error || !row?.ok) {
      setSalvageNote(error?.message ?? row?.message ?? "That did not go through.");
      return;
    }
    setPieces(row.pieces ?? []);
    setPicked([]);
    setSalvageNote(row.message);
  }

  async function submitSalvage() {
    if (!pieces || picked.length !== pieces.length) return;
    setSalvaging(true);
    const { data, error } = await supabase.rpc("submit_salvage", {
      p_lock_id: lock.id,
      p_guess: assembled,
    });
    setSalvaging(false);

    const row = (Array.isArray(data) ? data[0] : data) as
      | { ok: boolean; message: string; reward: string | null }
      | null;

    if (error || !row?.ok) {
      setSalvageNote(error?.message ?? row?.message ?? "Not in that order.");
      setPicked([]);
      setShake(true);
      return;
    }

    if (settings.sfx) playSfx(SFX.pageFlip, settings.volume);
    onResult({
      correct: true,
      attempts_left: 0,
      message: row.message,
      reward_text: row.reward,
    });
  }

  const digits = lock.kind !== "text";
  const spent = attemptsLeft <= 0 && !solved;

  useEffect(() => {
    if (!shake) return;
    const id = window.setTimeout(() => setShake(false), 500);
    return () => window.clearTimeout(id);
  }, [shake]);

  function press(key: string) {
    if (busy || solved || spent) return;
    if (guess.length >= lock.code_length) return;
    setGuess((g) => g + key);
    setMessage(null);
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || solved || spent) return;

    const value = guess.trim();
    if (!value) return;

    setBusy(true);
    setMessage(null);

    const { data, error } = await supabase
      .rpc("try_lock", { p_lock_id: lock.id, p_guess: value })
      .single<LockAttemptResult>();

    setBusy(false);

    if (error || !data) {
      setMessage(error?.message ?? "The lock didn't respond.");
      return;
    }

    onResult(data);
    setMessage(data.message);

    if (data.correct) {
      if (settings.sfx) playSfx(SFX.pageFlip, settings.volume);
    } else {
      setShake(true);
      setGuess("");
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center">
      {/* The puzzle */}
      {lock.prompt && (
        <div className="paper grain w-full rotate-[-0.5deg] p-5 shadow-[0_18px_44px_rgba(0,0,0,.8)] sm:p-6">
          <div className="relative z-10">
            <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
              INSCRIPTION
            </p>
            <p className="dossier-body mt-2">{lock.prompt}</p>
          </div>
        </div>
      )}

      {/* The case */}
      <div
        className={`mt-6 w-full rounded-md border-2 border-[var(--th-box-edge)] p-5 shadow-[0_24px_60px_rgba(0,0,0,.85)] ${
          shake ? "animate-[lockShake_.5s_ease-in-out]" : ""
        }`}
        style={{
          background:
            "linear-gradient(160deg, var(--th-box) 0%, var(--th-box-deep) 55%, var(--th-box-deepest) 100%)",
        }}
      >
        {/* Readout */}
        <div className="rounded-sm border border-[var(--th-box-edge)] bg-[var(--th-night)] px-4 py-3 text-center">
          <p
            className={`font-mono text-2xl tracking-[0.18em] ${
              solved ? "text-[var(--th-ok-lit)]" : "text-[var(--th-brass-lit)]"
            }`}
          >
            {digits
              ? (guess + "·".repeat(Math.max(0, lock.code_length - guess.length)))
                  .slice(0, Math.max(lock.code_length, guess.length))
              : guess || "—"}
          </p>
        </div>

        {/* Attempts */}
        <p className="typewriter mt-3 text-center text-[12px] tracking-[0.1em] text-[var(--th-mute-warm)]">
          {solved
            ? "OPEN"
            : spent
              ? "NO ATTEMPTS LEFT"
              : lock.max_attempts > 20
                ? "NO LIMIT ON TRIES"
                : `${attemptsLeft} ATTEMPT${attemptsLeft === 1 ? "" : "S"} LEFT`}
        </p>

        {solved || spent ? null : digits ? (
          <>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {KEYS.slice(0, 9).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => press(k)}
                  className="btn btn-ghost py-3 text-lg tracking-normal"
                >
                  {k}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setGuess("")}
                className="btn btn-danger py-3"
              >
                CLEAR
              </button>
              <button
                type="button"
                onClick={() => press("0")}
                className="btn btn-ghost py-3 text-lg tracking-normal"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => submit()}
                disabled={busy || guess.length === 0}
                className="btn btn-go py-3"
              >
                {busy ? "…" : "TRY"}
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={submit} className="mt-4">
            <input
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              maxLength={80}
              autoComplete="off"
              placeholder="Write the answer"
              className="typewriter w-full rounded-sm border border-[var(--th-box-edge)] bg-[var(--th-night)] px-3 py-2 text-center text-lg text-[var(--th-text-bright)] placeholder:text-[var(--th-panel)] focus:border-[var(--th-brass-lit)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !guess.trim()}
              className="btn btn-go mt-3 w-full"
            >
              {busy ? "TRYING…" : "TRY IT"}
            </button>
          </form>
        )}
      </div>

      {/* What the lock said back */}
      {(message || solved) && (
        <div
          className={`mt-5 w-full border p-4 ${
            solved
              ? "border-[var(--th-ok)]/60 bg-[var(--th-ok)]/10"
              : "border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10"
          }`}
        >
          <p
            className={`dossier-body ${solved ? "text-[var(--th-ok-lit)]" : "text-[var(--th-err)]"}`}
          >
            {solved ? (reward ?? message) : message}
          </p>

          {/* A solved lock usually fires a slide, and a player who stays on
              this screen never learns that. The deck opens itself when one
              lands, but only on a screen that is listening — so say it. */}
          {solved && movedOn && (
            <p className="typewriter mt-3 text-[12px] leading-relaxed tracking-[0.1em] text-[var(--th-ok-lit)]">
              THE CASE HAS MOVED ON. OPEN THE SLIDES TO CONTINUE.
            </p>
          )}
        </div>
      )}

      {spent && !solved && (
        <div className="mt-5 w-full border border-[var(--th-hairline)] bg-[var(--th-panel-dark)] p-4">
          <p className="typewriter text-[12px] tracking-[0.14em] text-[var(--th-label)]">
            NOTHING LEFT TO TRY
          </p>

          {!pieces ? (
            <>
              <p className="dossier-body mt-2">
                An analyst can bring the answer back in pieces. Putting them
                back in the right order opens the lock. It is worth no points,
                and the case carries on from there.
              </p>
              <button
                type="button"
                onClick={askForAnalyst}
                disabled={salvaging}
                className="btn btn-ghost mt-3 w-full"
              >
                {salvaging ? "ASKING…" : "ASK FOR AN ANALYST"}
              </button>
            </>
          ) : (
            <>
              <p className="dossier-body mt-2">
                Here it is, out of order. Put it back together.
              </p>

              <p className="typewriter mt-3 min-h-[2.2rem] border-b border-[var(--th-hairline)] pb-2 text-center text-lg tracking-[0.12em] text-[var(--th-text-bright)]">
                {assembled || "—"}
              </p>

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {pieces.map((piece, i) => {
                  const used = picked.includes(i);
                  return (
                    <button
                      key={`${piece}-${i}`}
                      type="button"
                      disabled={used || salvaging}
                      onClick={() => setPicked((q) => [...q, i])}
                      className={`typewriter rounded-sm border px-3 py-2 text-base tracking-[0.1em] transition ${
                        used
                          ? "border-[var(--th-hairline)] text-[var(--th-panel)]"
                          : "border-[var(--th-brass)] text-[var(--th-text-bright)] hover:border-[var(--th-brass-lit)]"
                      }`}
                    >
                      {piece}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPicked((q) => q.slice(0, -1))}
                  disabled={!picked.length || salvaging}
                  className="btn btn-ghost flex-1"
                >
                  UNDO
                </button>
                <button
                  type="button"
                  onClick={() => setPicked([])}
                  disabled={!picked.length || salvaging}
                  className="btn btn-ghost flex-1"
                >
                  START AGAIN
                </button>
              </div>

              <button
                type="button"
                onClick={submitSalvage}
                disabled={salvaging || picked.length !== pieces.length}
                className="btn btn-go mt-2 w-full"
              >
                {salvaging ? "CHECKING…" : "OPEN IT"}
              </button>
            </>
          )}

          {salvageNote && (
            <p className="dossier-body mt-3 text-[var(--th-mute-warm)]">
              {salvageNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
