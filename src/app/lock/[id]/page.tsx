"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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
import BackLink from "@/components/BackLink";

export default function LockPage() {
  const { id } = useParams<{ id: string }>();
  const { settings } = useSettings();
  const { player, session, loading: sessionLoading } = useSession();

  const [lock, setLock] = useState<LockPublic | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(0);
  const [solved, setSolved] = useState(false);
  /**
   * Whether opening this lock fired a slide.
   *
   * Four locks move the story on (the trace, the door, the cabin, the
   * cuttings); the console and the five medical records only pay out the
   * text on this screen. The page used to tell every team "the case has moved
   * on, open the slides" after any lock, and six times out of ten the deck had
   * nothing new in it. A fired slide carries the lock that fired it, and a
   * player can read the slides their room has had, so ask.
   */
  const [movedOn, setMovedOn] = useState(false);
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

  useEffect(() => {
    if (!solved || !session) return;
    let active = true;
    const check = async () => {
      const { data } = await supabase
        .from("session_beats")
        .select("beat:storyline_beats!inner(trigger_lock_id)")
        .eq("session_id", session.id)
        .eq("beat.trigger_lock_id", id)
        .limit(1);
      if (active && data && data.length > 0) setMovedOn(true);
    };
    // Once now, and once more a moment later in case the slide is still
    // being written when the answer comes back.
    void check();
    const again = window.setTimeout(() => void check(), 2500);
    return () => {
      active = false;
      window.clearTimeout(again);
    };
  }, [solved, session, id]);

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
          <BackLink
            source={{ table: "locks_public", value: id }}
            className="typewriter text-[13px] tracking-[0.12em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
            deskLabel="‹ BACK TO THE TABLE"
          />
          {lock && (
            <h1 className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-text-bright)] sm:text-base sm:tracking-[0.1em]">
              {lock.title}
            </h1>
          )}
        </header>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          {(state === "loading" || sessionLoading) && (
            <p className="typewriter text-xs tracking-[0.18em] text-[var(--th-mute)]">
              TURNING IT OVER…
            </p>
          )}

          {state === "missing" && (
            <p className="typewriter text-xs tracking-[0.12em] text-[var(--th-thread)]">
              NO SUCH LOCK.
            </p>
          )}

          {state === "denied" && (
            <div className="paper grain animate-[riseIn_.5s_ease-out] max-w-sm rotate-[-1deg] p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,.8)]">
              <div className="relative z-10">
                <span className="stamp inline-block rotate-[-6deg] text-[12px]">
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
              movedOn={movedOn}
              reward={reward}
              onResult={handleResult}
            />
          )}
        </div>
      </div>
    </main>
  );
}
