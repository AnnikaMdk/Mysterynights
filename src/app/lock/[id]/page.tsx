"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import LockCase from "@/components/LockCase";
import type {
  LockAttemptResult,
  LockPublic,
  PlayerLockProgress,
} from "@/lib/types";

export default function LockPage() {
  const { id } = useParams<{ id: string }>();
  const { settings } = useSettings();
  const { player, session, loading: sessionLoading } = useSession();

  const [lock, setLock] = useState<LockPublic | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(0);
  const [solved, setSolved] = useState(false);
  const [reward, setReward] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "denied" | "ready" | "missing">(
    "loading",
  );

  useEffect(() => {
    if (sessionLoading) return;
    if (!session || !player) return;

    let cancelled = false;

    (async () => {
      const [
        { data: groupGrant },
        { data: personalGrant },
        { data: lockRow },
        { data: progressRow },
      ] = await Promise.all([
        supabase
          .from("session_lock_access")
          .select("lock_id")
          .eq("session_id", session.id)
          .eq("lock_id", id)
          .maybeSingle(),
        supabase
          .from("player_lock_access")
          .select("lock_id")
          .eq("player_id", player.id)
          .eq("lock_id", id)
          .maybeSingle(),
        supabase.from("locks_public").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("player_lock_progress")
          .select("*")
          .eq("player_id", player.id)
          .eq("lock_id", id)
          .maybeSingle(),
      ]);

      if (cancelled) return;

      if (!groupGrant && !personalGrant) {
        setState("denied");
        return;
      }
      if (!lockRow) {
        setState("missing");
        return;
      }

      const theLock = lockRow as LockPublic;
      const progress = progressRow as PlayerLockProgress | null;

      setLock(theLock);
      setSolved(progress?.solved ?? false);
      setAttemptsLeft(
        theLock.max_attempts +
          (progress?.extra_attempts ?? 0) -
          (progress?.attempts_used ?? 0),
      );
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [id, player, session, sessionLoading]);

  function handleResult(result: LockAttemptResult) {
    setAttemptsLeft(result.attempts_left);
    if (result.correct) {
      setSolved(true);
      setReward(result.reward_text);
    }
  }

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <Notebook />
      <StoryBeats />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3 pr-14 sm:pr-16">
          <Link
            href="/table"
            className="typewriter text-[11px] tracking-[0.2em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
          >
            ‹ BACK TO THE TABLE
          </Link>
          {lock && (
            <h1 className="typewriter text-[11px] tracking-[0.14em] text-[var(--th-text-bright)] sm:text-base sm:tracking-[0.16em]">
              {lock.title}
            </h1>
          )}
        </header>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          {(state === "loading" || sessionLoading) && (
            <p className="typewriter text-xs tracking-[0.3em] text-[var(--th-mute)]">
              TURNING IT OVER…
            </p>
          )}

          {state === "missing" && (
            <p className="typewriter text-xs tracking-[0.24em] text-[var(--th-thread)]">
              NO SUCH LOCK.
            </p>
          )}

          {state === "denied" && (
            <div className="paper grain animate-[riseIn_.5s_ease-out] max-w-sm rotate-[-1deg] p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,.8)]">
              <div className="relative z-10">
                <span className="stamp inline-block rotate-[-6deg] text-[10px]">
                  Access denied
                </span>
                <p className="dossier-body mt-5">
                  {
                    "You haven't been given this one.\n\nIf you think that's a mistake, it isn't."
                  }
                </p>
              </div>
            </div>
          )}

          {state === "ready" && lock && (
            <LockCase
              lock={lock}
              attemptsLeft={attemptsLeft}
              solved={solved}
              reward={reward}
              onResult={handleResult}
            />
          )}
        </div>
      </div>
    </main>
  );
}
