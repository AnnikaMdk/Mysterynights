"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import type { LeaderboardRow } from "@/lib/types";
import { useFeatureGate } from "@/lib/caseSettings";

/**
 * Where every room stands.
 *
 * Rooms, not people. A team is two names on one board and it is the room
 * that solves things, so the standings show a room name and a number and
 * nothing else about anybody.
 *
 * It polls rather than subscribing. Sixty players each holding an open
 * Realtime channel for a table that changes every few minutes is a great
 * deal of connection for very little news, and a scoreboard that is twelve
 * seconds stale is not wrong in any way a player would notice.
 */
const POLL_MS = 12_000;

export default function ScoreboardPage() {
  // Back to the desk if this case does not have standings.
  useFeatureGate("standings");
  const { session, loading: sessionLoading } = useSession();

  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: lError } = await supabase.rpc("leaderboard");

    if (lError) {
      setError(
        `${lError.message} — run supabase/schema-v18.sql if you have not yet.`,
      );
      setLoaded(true);
      return;
    }

    setRows((data ?? []) as LeaderboardRow[]);
    setError(null);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (sessionLoading) return;

    let active = true;
    void Promise.resolve().then(() => (active ? load() : undefined));
    const timer = window.setInterval(() => {
      if (active) void load();
    }, POLL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [sessionLoading, load]);

  const busy = sessionLoading || !loaded;

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />

      <SettingsMenu />

      <div className="relative z-10 mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-14">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--th-brass)]/30 pb-4">
          <div>
            <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-mute-warm)]">
              EVERY ROOM ON THIS CASE
            </p>
            <h1 className="typewriter mt-1 text-xl leading-tight tracking-[0.1em] text-[var(--th-text-bright)] sm:text-3xl">
              STANDINGS
            </h1>
          </div>
          <Link href="/table" className="btn btn-ghost btn-sm">
            ‹ BACK TO THE DESK
          </Link>
        </header>

        {error && (
          <p className="mt-6 font-mono text-[13px] text-[var(--th-err)]">{error}</p>
        )}

        {busy ? (
          <p className="typewriter mt-20 text-center text-xs tracking-[0.18em] text-[var(--th-mute)]">
            COUNTING…
          </p>
        ) : rows.length === 0 ? (
          <p className="dossier-body mt-10 text-center">
            Nothing to compare yet.
          </p>
        ) : (
          <ol className="mt-6 flex flex-col gap-1.5">
            {rows.map((r, i) => (
              <li
                key={r.session_id}
                className={`flex items-center gap-3 border px-3 py-2.5 sm:px-4 ${
                  r.is_mine
                    ? "border-[var(--th-mark)]/70 bg-[var(--th-mark)]/10"
                    : "border-[var(--th-brass)]/25"
                }`}
              >
                <span className="typewriter w-7 shrink-0 text-[15px] tracking-[0.1em] text-[var(--th-label)]">
                  {i + 1}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="typewriter block truncate text-[15px] tracking-[0.1em] text-[var(--th-text-bright)]">
                    {r.room.toUpperCase()}
                    {r.is_mine && (
                      <span className="ml-2 text-[12px] text-[var(--th-mark)]">
                        (YOURS)
                      </span>
                    )}
                  </span>
                  {/* How they got there, in the roughest terms. Never which
                      lock, which scene, or who said what.

                      The code is on this room's own line and nobody else's.
                      A join code is not a label, it is the way into a board:
                      printing all of them here would let any player walk into
                      any other team's case. */}
                  <span className="typewriter mt-0.5 block text-[12px] tracking-[0.1em] text-[var(--th-mute)]">
                    {r.is_mine && session?.join_code && (
                      <span className="text-[var(--th-mark)]">
                        CODE {session.join_code} ·{" "}
                      </span>
                    )}
                    {r.locks_opened} OPENED · {r.scenes_found} FOUND
                    {r.named_right > 0 && ` · ${r.named_right} NAMED THEM`}
                  </span>
                </span>

                <span className="typewriter shrink-0 text-[17px] tracking-[0.08em] text-[var(--th-brass-lit)] sm:text-xl">
                  {r.score}
                </span>
              </li>
            ))}
          </ol>
        )}

        <p className="typewriter mt-8 text-center text-[12px] leading-relaxed tracking-[0.1em] text-[var(--th-mute)]">
          A LOCK IS 10 ON THE FIRST TRY, DOWN TO 5 ON THE LAST · 0 IF IT
          NEVER OPENS
          <br />
          SOMETHING FOUND IN A SCENE IS 5 · NAMING THEM IS 25, AND ONLY
          COUNTS ONCE THE CASE IS SETTLED
        </p>

        {!session && !busy && (
          <p className="dossier-body mt-6 text-center text-[13px]">
            You are not on a case, so there is nothing highlighted as yours.
          </p>
        )}
      </div>
    </main>
  );
}
