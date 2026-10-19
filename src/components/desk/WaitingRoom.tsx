"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import type { Player, Session } from "@/lib/types";

type Seat = { player: Player; seated: boolean };

/**
 * Before the case begins.
 *
 * Everybody has to start together — the first person through the door should
 * not be on slide one while the last is still typing the code — so joining a
 * case now lands here, and the game manager opens it for the whole table at
 * once.
 *
 * The button says READY, and the column behind it is seated_at rather than
 * anything named ready — mark_ready() and session_ready already mean
 * something else: "I am done with what I have, move the story on". They
 * cannot be the same flag. This one is only ever true before the case opens,
 * and the other is wiped every time a beat fires.
 *
 * It also does double duty as the pause screen. The two states are the same
 * screen with different words: nothing has begun, or nothing is moving. In
 * both, the case is somewhere else and the only thing to do is wait, so a
 * second screen would have been the same screen twice.
 */
export default function WaitingRoom({ session }: { session: Session }) {
  const { player } = useSession();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paused = session.status === "paused";
  const me = seats.find((s) => s.player.id === player?.id);

  const load = useCallback(async () => {
    // session_members is the roster; players carries the names. Read both and
    // join here rather than embedding, so this asks for nothing a policy has
    // not already agreed to hand over.
    const { data: members, error: mError } = await supabase
      .from("session_members")
      .select("player_id, seated_at")
      .eq("session_id", session.id);

    if (mError) {
      setError(mError.message);
      return;
    }

    const ids = (members ?? []).map((m) => m.player_id);
    if (ids.length === 0) {
      setSeats([]);
      return;
    }

    const { data: people } = await supabase
      .from("players")
      .select("*")
      .in("id", ids);

    const seatedBy = new Map(
      (members ?? []).map((m) => [m.player_id, Boolean(m.seated_at)]),
    );

    setSeats(
      ((people ?? []) as Player[])
        .map((p) => ({ player: p, seated: seatedBy.get(p.id) ?? false }))
        .sort((a, b) => a.player.name.localeCompare(b.player.name)),
    );
  }, [session.id]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => (active ? load() : undefined));

    // Somebody else arriving, or sitting down, should show up here without
    // anyone reloading — that is the whole point of a room you watch fill up.
    const channel = supabase
      .channel(`waiting:${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_members",
          filter: `session_id=eq.${session.id}`,
        },
        () => load(),
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [session.id, load]);

  async function toggleSeated() {
    setBusy(true);
    setError(null);
    const { error: sError } = await supabase.rpc("mark_seated", {
      p_seated: !me?.seated,
    });
    if (sError) setError(sError.message);
    else await load();
    setBusy(false);
  }

  const seatedCount = seats.filter((s) => s.seated).length;

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />

      <SettingsMenu />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 py-14 text-center sm:px-6">
        <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-label)] sm:text-xs">
          {paused ? "THE CASE IS HELD" : "THE ROOM IS FILLING"}
        </p>

        <h1 className="typewriter mt-3 text-2xl leading-tight tracking-[0.1em] text-[var(--th-text-bright)] sm:text-4xl">
          {session.name.toUpperCase()}
        </h1>

        <p className="dossier-body mt-4 max-w-md text-[var(--th-text-dim)]">
          {paused
            ? "Everything is exactly where you left it. The board, the files, what you had already worked out — none of it has gone anywhere. Back shortly."
            : "Nobody starts until everybody starts. Mark yourself ready below, and the case opens for the whole table at once."}
        </p>

        {!paused && (
          <>
            <p className="typewriter mt-8 text-[13px] tracking-[0.12em] text-[var(--th-label)]">
              CODE {session.join_code}
            </p>
            <p className="typewriter mt-1 text-[12px] tracking-[0.1em] text-[var(--th-mute)]">
              ANYONE ELSE AT THIS TABLE JOINS WITH THAT
            </p>
          </>
        )}

        {/* Who is here. Fixed-height rows so the list does not jump about as
            people arrive one at a time. */}
        <ul className="mt-8 flex w-full max-w-sm flex-col gap-1.5">
          {seats.length === 0 && (
            <li className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-mute)]">
              NOBODY HERE YET
            </li>
          )}
          {seats.map(({ player: p, seated }) => (
            <li
              key={p.id}
              className="flex items-center justify-between gap-3 border-b border-[var(--th-brass)]/20 px-1 py-2"
            >
              <span className="typewriter truncate text-[14px] tracking-[0.12em] text-[var(--th-text)]">
                {p.name.toUpperCase()}
                {p.id === player?.id && (
                  <span className="ml-2 text-[12px] text-[var(--th-mute)]">
                    (YOU)
                  </span>
                )}
              </span>
              <span
                className={`typewriter shrink-0 text-[12px] tracking-[0.12em] ${
                  seated ? "text-[var(--th-ok)]" : "text-[var(--th-mute)]"
                }`}
              >
                {seated ? "READY" : "WAITING"}
              </span>
            </li>
          ))}
        </ul>

        {error && (
          <p className="mt-4 font-mono text-[13px] text-[var(--th-err)]">{error}</p>
        )}

        {!paused && (
          <>
            <button
              type="button"
              onClick={toggleSeated}
              disabled={busy}
              className={`mt-8 ${me?.seated ? "btn btn-ghost" : "btn btn-primary"}`}
            >
              {busy ? "…" : me?.seated ? "NOT YET" : "READY"}
            </button>

            <p className="typewriter mt-6 text-[12px] tracking-[0.12em] text-[var(--th-mute)]">
              {seatedCount} OF {seats.length} READY · WAITING ON THE GAME
              MANAGER TO OPEN THE CASE
            </p>
          </>
        )}
      </div>
    </main>
  );
}
