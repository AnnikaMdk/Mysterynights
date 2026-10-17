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
  reward,
  onResult,
}: {
  lock: LockPublic;
  attemptsLeft: number;
  solved: boolean;
  reward: string | null;
  onResult: (result: LockAttemptResult) => void;
}) {
  const { settings } = useSettings();
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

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
            <p className="typewriter text-[9px] tracking-[0.24em] text-[var(--th-label)]">
              INSCRIPTION
            </p>
            <p className="dossier-body mt-2">{lock.prompt}</p>
          </div>
        </div>
      )}

      {/* The case */}
      <div
        className={`mt-6 w-full rounded-md border-2 border-[#6d5122] p-5 shadow-[0_24px_60px_rgba(0,0,0,.85)] ${
          shake ? "animate-[lockShake_.5s_ease-in-out]" : ""
        }`}
        style={{
          background:
            "linear-gradient(160deg, #3b2f16 0%, #241c11 55%, #16110a 100%)",
        }}
      >
        {/* Readout */}
        <div className="rounded-sm border border-[#6d5122] bg-[var(--th-night)] px-4 py-3 text-center">
          <p
            className={`font-mono text-2xl tracking-[0.5em] ${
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
        <p className="typewriter mt-3 text-center text-[10px] tracking-[0.18em] text-[var(--th-mute-warm)]">
          {solved
            ? "OPEN"
            : spent
              ? "NO ATTEMPTS LEFT"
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
              className="typewriter w-full rounded-sm border border-[#6d5122] bg-[var(--th-night)] px-3 py-2 text-center text-lg text-[var(--th-text-bright)] placeholder:text-[var(--th-panel)] focus:border-[var(--th-brass-lit)] focus:outline-none"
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
          {solved && (
            <p className="typewriter mt-3 text-[10px] leading-relaxed tracking-[0.16em] text-[var(--th-ok-lit)]">
              THE CASE HAS MOVED ON. OPEN THE BRIEFING TO CONTINUE.
            </p>
          )}
        </div>
      )}

      {spent && !solved && (
        <p className="typewriter mt-4 text-center text-[10px] leading-relaxed tracking-[0.14em] text-[var(--th-mute)]">
          THE GAME MANAGER CAN GIVE YOU ANOTHER GO.
        </p>
      )}
    </div>
  );
}
