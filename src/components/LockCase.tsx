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
            <p className="typewriter text-[9px] tracking-[0.24em] text-[#6b5836]">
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
        <div className="rounded-sm border border-[#6d5122] bg-[#0b0a09] px-4 py-3 text-center">
          <p
            className={`font-mono text-2xl tracking-[0.5em] ${
              solved ? "text-[#9ecb6e]" : "text-[#d8b268]"
            }`}
          >
            {digits
              ? (guess + "·".repeat(Math.max(0, lock.code_length - guess.length)))
                  .slice(0, Math.max(lock.code_length, guess.length))
              : guess || "—"}
          </p>
        </div>

        {/* Attempts */}
        <p className="typewriter mt-3 text-center text-[10px] tracking-[0.18em] text-[#8a7b60]">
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
                  className="typewriter rounded-sm border border-[#6d5122] bg-[#241c11] py-3 text-lg text-[#e8dcc4] transition hover:bg-[#3b2f16] active:translate-y-px"
                >
                  {k}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setGuess("")}
                className="typewriter rounded-sm border border-[#7d1f16] bg-[#241c11] py-3 text-[10px] tracking-[0.14em] text-[#b4231a] transition hover:bg-[#7d1f16]/30"
              >
                CLEAR
              </button>
              <button
                type="button"
                onClick={() => press("0")}
                className="typewriter rounded-sm border border-[#6d5122] bg-[#241c11] py-3 text-lg text-[#e8dcc4] transition hover:bg-[#3b2f16] active:translate-y-px"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => submit()}
                disabled={busy || guess.length === 0}
                className="typewriter rounded-sm border border-[#5f8a3a] bg-[#241c11] py-3 text-[10px] tracking-[0.14em] text-[#9ecb6e] transition hover:bg-[#5f8a3a]/30 disabled:opacity-35"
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
              className="typewriter w-full rounded-sm border border-[#6d5122] bg-[#0b0a09] px-3 py-2 text-center text-lg text-[#e8dcc4] placeholder:text-[#4a3a2a] focus:border-[#d8b268] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !guess.trim()}
              className="typewriter mt-3 w-full rounded-sm border border-[#5f8a3a] py-2.5 text-[11px] tracking-[0.2em] text-[#9ecb6e] transition hover:bg-[#5f8a3a]/25 disabled:opacity-35"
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
              ? "border-[#5f8a3a]/60 bg-[#5f8a3a]/10"
              : "border-[#7d1f16]/60 bg-[#7d1f16]/10"
          }`}
        >
          <p
            className={`dossier-body ${solved ? "text-[#9ecb6e]" : "text-[#e08b82]"}`}
          >
            {solved ? (reward ?? message) : message}
          </p>
        </div>
      )}

      {spent && !solved && (
        <p className="typewriter mt-4 text-center text-[10px] leading-relaxed tracking-[0.14em] text-[#6b5f4a]">
          THE GAME MANAGER CAN GIVE YOU ANOTHER GO.
        </p>
      )}
    </div>
  );
}
