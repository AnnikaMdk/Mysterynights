"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import { useSettings } from "@/lib/settings";
import { useTheme } from "@/components/ThemeProvider";
import NoirBeatCard from "@/components/beats/NoirBeatCard";
import CyberBeatCard from "@/components/beats/CyberBeatCard";
import { playSfx, SFX } from "@/lib/sfx";
import type { StorylineBeat } from "@/lib/types";

/**
 * The night, running itself.
 *
 * Two jobs. It asks the database now and then whether the case has moved on —
 * advance_session() decides that for itself from the clock and the lock
 * progress, so nothing here can bring a beat forward by asking harder. And it
 * shows what landed, once, as a card on the desk.
 *
 * Which beats *this* player has read is kept in localStorage rather than a
 * table: it's a display concern, everyone on the case gets the same beats, and
 * somebody joining an hour late should not be handed nine slides in a row.
 */

/** Slow. The triggers are minutes apart, and the desk updates over Realtime. */
const POLL_MS = 25_000;

const seenKey = (playerId: string) => `mn.beats.seen.v1.${playerId}`;

function readSeen(playerId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(seenKey(playerId));
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

export default function StoryBeats() {
  const { player, session } = useSession();
  const { settings } = useSettings();
  const { theme } = useTheme();

  const [queue, setQueue] = useState<StorylineBeat[]>([]);
  const [ready, setReady] = useState(false);

  const sessionId = session?.id ?? null;
  const playerId = player?.id ?? null;
  const autoRun = session?.auto_run ?? false;

  /** Everything this case has had, minus what this player has already read. */
  const refresh = useCallback(async () => {
    if (!sessionId || !playerId) return;

    const { data, error } = await supabase
      .from("session_beats")
      .select("fired_at, beat:storyline_beats(*)")
      .eq("session_id", sessionId)
      .order("fired_at");

    if (error || !data) return;

    const seen = readSeen(playerId);
    const beats = (data as unknown as { beat: StorylineBeat | null }[])
      .map((r) => r.beat)
      .filter((b): b is StorylineBeat => Boolean(b))
      .filter((b) => !seen.has(b.id))
      .sort((a, b) => a.sort_order - b.sort_order);

    setQueue(beats);
    setReady(true);
  }, [sessionId, playerId]);

  // Ask whether the case has moved on. Cheap, idempotent, and the only thing
  // that makes a manager-free night advance at all.
  const advance = useCallback(async () => {
    if (!sessionId || !autoRun) return;
    const { error } = await supabase.rpc("advance_session", {
      p_session_id: sessionId,
    });
    // A case still on schema-v8 has no such function; that isn't worth
    // shouting about on a screen somebody is playing on.
    if (error && !/function .* does not exist/i.test(error.message)) {
      console.error("[mn] could not advance the case:", error.message);
    }
  }, [sessionId, autoRun]);

  useEffect(() => {
    if (!sessionId || !playerId) return;

    let alive = true;
    const tick = async () => {
      await advance();
      if (alive) await refresh();
    };
    tick();

    const timer = window.setInterval(tick, POLL_MS);

    // A beat fired by somebody else's poll should reach this screen at once,
    // rather than waiting out the rest of our own interval.
    const channel = supabase
      .channel(`beats:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "session_beats",
          filter: `session_id=eq.${sessionId}`,
        },
        () => refresh(),
      )
      .subscribe();

    return () => {
      alive = false;
      window.clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [sessionId, playerId, advance, refresh]);

  const current = queue[0] ?? null;

  // The paper landing is worth hearing, and it's the same sheet of paper the
  // dossier uses.
  useEffect(() => {
    if (current && settings.sfx) playSfx(SFX.pageFlip, settings.volume);
  }, [current, settings.sfx, settings.volume]);

  function dismiss() {
    if (!current || !playerId) return;
    const seen = readSeen(playerId);
    seen.add(current.id);
    try {
      window.localStorage.setItem(
        seenKey(playerId),
        JSON.stringify([...seen]),
      );
    } catch {
      /* private mode — they'll see it again, which is survivable */
    }
    setQueue((q) => q.slice(1));
  }

  if (!ready || !current) return null;

  /**
   * Which card, not whether. Everything above this line — the polling, the
   * queue, the record of what this player has already read, the sound — is
   * the same in both worlds, and a beat that behaved differently depending on
   * the theme would be a second copy of the rules about what the night does.
   */
  return theme === "cyber_cia" ? (
    <CyberBeatCard
      beat={current}
      remaining={queue.length - 1}
      onDismiss={dismiss}
    />
  ) : (
    <NoirBeatCard
      beat={current}
      remaining={queue.length - 1}
      onDismiss={dismiss}
    />
  );
}
