"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";

/**
 * "We're done here." The thing that moves a self-running case along.
 *
 * Everyone still on the case has to say it, not just the first person to get
 * bored — one player should not be able to pull the next file out from under
 * somebody who is still reading. Whoever presses last sees it land.
 *
 * Nothing here decides anything. It writes one row saying this player is
 * done, and asks the database to look; advance_session() reads the roster and
 * makes the call itself.
 */
export default function DeskReady() {
  const { player, session } = useSession();

  const [ready, setReady] = useState<Set<string>>(new Set());
  const [roster, setRoster] = useState<{ id: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);

  const sessionId = session?.id ?? null;
  const autoRun = session?.auto_run ?? false;

  const refresh = useCallback(async () => {
    if (!sessionId) return;
    const [readyRes, rosterRes] = await Promise.all([
      supabase.from("session_ready").select("player_id").eq("session_id", sessionId),
      supabase
        .from("players")
        .select("id, name")
        .eq("current_session_id", sessionId),
    ]);
    setReady(
      new Set(
        ((readyRes.data ?? []) as { player_id: string }[]).map((r) => r.player_id),
      ),
    );
    setRoster((rosterRes.data ?? []) as { id: string; name: string }[]);
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId || !autoRun) return;

    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();

    const channel = supabase
      .channel(`ready:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_ready",
          filter: `session_id=eq.${sessionId}`,
        },
        () => refresh(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId, autoRun, refresh]);

  if (!autoRun || !sessionId || !player) return null;

  const mine = ready.has(player.id);
  const waiting = roster.filter((m) => !ready.has(m.id) && m.id !== player.id);

  async function toggle() {
    if (!sessionId) return;
    setBusy(true);
    const { error } = await supabase.rpc("mark_ready", {
      p_session_id: sessionId,
      p_ready: !mine,
    });
    if (error) console.error("[mn] could not mark ready:", error.message);
    await refresh();
    setBusy(false);
  }

  return (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[var(--th-brass)]/25 pt-5">
      <div className="min-w-0">
        <p className="typewriter text-[10px] tracking-[0.24em] text-[var(--th-mute-warm)]">
          {mine ? "WAITING ON THE OTHERS" : "FINISHED WITH ALL THIS?"}
        </p>
        <p className="typewriter mt-1 text-[11px] leading-snug tracking-[0.06em] text-[var(--th-mute)]">
          {roster.length <= 1
            ? "Nothing arrives until you say you're done with what's here."
            : mine && waiting.length > 0
              ? `Still reading — ${waiting.map((m) => m.name).join(", ")}.`
              : `${ready.size} of ${roster.length} ready. The case moves when everyone is.`}
        </p>
      </div>

      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className={`btn ${mine ? "btn-ghost" : "btn-go"}`}
      >
        {busy ? "…" : mine ? "WAIT, I'M NOT" : "WE'RE DONE — CARRY ON"}
      </button>
    </div>
  );
}
