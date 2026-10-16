"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import { useSettings } from "@/lib/settings";
import { useTheme } from "@/components/ThemeProvider";
import NoirBeatCard from "@/components/beats/NoirBeatCard";
import CyberBeatCard from "@/components/beats/CyberBeatCard";
import { playSfx, SFX } from "@/lib/sfx";
import type { StorylineBeat } from "@/lib/types";

/**
 * The slides, as a deck each player clicks through on their own laptop.
 *
 * Nothing shows until the player presses START on the desk; then the deck
 * opens at slide 1, and NEXT and BACK move through every slide the room has
 * had. NEXT on the last one asks for the slide after it (next_slide() in
 * schema-v37), which lands only if that slide waits on 'ready'. A slide that
 * waits on a lock is not skipped: the player is told there is nothing more
 * yet and goes back to the desk. A slide that lands later — a solved lock, or
 * the other player pressing NEXT first — opens the deck at that slide.
 *
 * Which slides *this* player has read is kept in localStorage rather than a
 * table: it's a display concern, and it only decides what pushes the deck
 * open. BACK can always reach every slide the room has had.
 */

/**
 * A backstop, not a heartbeat.
 *
 * This used to be 25s, which at a table of eight is nothing and in a hall of
 * seventy is around a hundred and seventy calls a minute — and
 * advance_session() is not a cheap read.
 *
 * Nothing a player can see waits for this now. A solved lock fires its slide
 * from a database trigger, the opening slides fire when the case opens, and a
 * 'ready' slide fires when a player presses NEXT. What is left for the poll
 * is the two kinds of slide that have nothing to announce them — 'elapsed',
 * which only a clock can notice, and 'accusation_revealed' — so it stays,
 * slowly, rather than letting a slide silently never land. Falling Star uses
 * neither.
 */
const POLL_MS = 180_000;

const seenKey = (playerId: string) => `mn.beats.seen.v1.${playerId}`;
const startedKey = (playerId: string, sessionId: string) =>
  `mn.deck.started.v1.${playerId}.${sessionId}`;

function readSeen(playerId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(seenKey(playerId));
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

function writeSeen(playerId: string, seen: Set<string>) {
  try {
    window.localStorage.setItem(seenKey(playerId), JSON.stringify([...seen]));
  } catch {
    /* private mode — a slide may push open twice, which is survivable */
  }
}

function readStarted(playerId: string, sessionId: string): boolean {
  try {
    return window.localStorage.getItem(startedKey(playerId, sessionId)) === "1";
  } catch {
    return false;
  }
}

export default function StoryBeats() {
  const { player, session } = useSession();
  const { settings } = useSettings();
  const { theme } = useTheme();

  const [beats, setBeats] = useState<StorylineBeat[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [started, setStarted] = useState(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [nothingYet, setNothingYet] = useState(false);

  const sessionId = session?.id ?? null;
  const playerId = player?.id ?? null;
  const autoRun = session?.auto_run ?? false;
  const caseOpen = session?.status === "open";

  // Read inside refresh() without making it a dependency of the polling.
  const startedRef = useRef(false);
  const openRef = useRef(false);
  useEffect(() => {
    startedRef.current = started;
    openRef.current = open;
  }, [started, open]);

  useEffect(() => {
    if (!sessionId || !playerId) return;
    void Promise.resolve().then(() =>
      setStarted(readStarted(playerId, sessionId)),
    );
  }, [sessionId, playerId]);

  /** Every slide the room has had, in deck order. */
  const refresh = useCallback(async (): Promise<StorylineBeat[] | null> => {
    if (!sessionId || !playerId) return null;

    const { data, error } = await supabase
      .from("session_beats")
      .select("fired_at, beat:storyline_beats(*)")
      .eq("session_id", sessionId)
      .order("fired_at");

    if (error || !data) return null;

    const all = (data as unknown as { beat: StorylineBeat | null }[])
      .map((r) => r.beat)
      .filter((b): b is StorylineBeat => Boolean(b))
      .sort((a, b) => a.sort_order - b.sort_order);

    setBeats(all);
    setLoaded(true);

    // Something new landed for a player who has already started: open the
    // deck at the first slide they have not read.
    if (startedRef.current && !openRef.current) {
      const seen = readSeen(playerId);
      const first = all.findIndex((b) => !seen.has(b.id));
      if (first >= 0) {
        setIndex(first);
        setNothingYet(false);
        setOpen(true);
      }
    }

    return all;
  }, [sessionId, playerId]);

  // The backstop for slides nothing announces. See POLL_MS.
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

    // A slide landed by somebody else should reach this screen at once.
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

  const current = open ? (beats[index] ?? null) : null;

  // Mark what is on screen as read, so a slide only ever pushes open once.
  useEffect(() => {
    if (!current || !playerId) return;
    const seen = readSeen(playerId);
    if (seen.has(current.id)) return;
    seen.add(current.id);
    writeSeen(playerId, seen);
  }, [current, playerId]);

  // The paper landing is worth hearing.
  useEffect(() => {
    if (current && settings.sfx) playSfx(SFX.pageFlip, settings.volume);
  }, [current, settings.sfx, settings.volume]);

  function start() {
    if (!sessionId || !playerId) return;
    try {
      window.localStorage.setItem(startedKey(playerId, sessionId), "1");
    } catch {
      /* they will be shown START again after a reload; harmless */
    }
    setStarted(true);
    setIndex(0);
    setNothingYet(false);
    setOpen(true);
  }

  function reopen() {
    setIndex(Math.max(0, beats.length - 1));
    setNothingYet(false);
    setOpen(true);
  }

  function back() {
    setNothingYet(false);
    setIndex((i) => Math.max(0, i - 1));
  }

  async function next() {
    if (index < beats.length - 1) {
      setIndex(index + 1);
      return;
    }

    // The last slide the room has had. Ask for the one after it.
    if (!sessionId || !current || busy) return;
    setBusy(true);
    const { error } = await supabase.rpc("next_slide", {
      p_session_id: sessionId,
      p_after_beat: current.id,
    });

    if (error) {
      setBusy(false);
      console.error("[mn] could not move to the next slide:", error.message);
      return;
    }

    // Read the deck back rather than trusting the count: if the other player
    // pressed first, this press landed nothing but there is still a slide to
    // step on to.
    const all = await refresh();
    setBusy(false);
    const at = all?.findIndex((b) => b.id === current.id) ?? -1;
    if (all && at >= 0 && at < all.length - 1) {
      setIndex(at + 1);
    } else {
      setNothingYet(true);
    }
  }

  function close() {
    setNothingYet(false);
    setOpen(false);
  }

  if (!loaded || !caseOpen || beats.length === 0) return null;

  // Closed: the desk shows START, or a way back into the deck.
  if (!current) {
    return (
      <button
        type="button"
        onClick={started ? reopen : start}
        /* Bottom RIGHT, not left. Bottom-left is where the browser puts its
           own furniture — the Next dev badge sits exactly there and covers
           this button on every machine running the dev server. */
        className={`fixed bottom-5 right-4 z-[60] sm:right-5 ${
          started ? "btn btn-ghost btn-sm" : "btn btn-go"
        }`}
      >
        {started ? "SLIDES" : "START"}
      </button>
    );
  }

  /**
   * Which card, not whether. Everything above this line is the same in both
   * worlds, and a deck that behaved differently depending on the theme would
   * be a second copy of the rules about what the night does.
   */
  const props = {
    beat: current,
    position: index + 1,
    total: beats.length,
    onNext: next,
    onBack: index > 0 ? back : undefined,
    onClose: close,
    busy,
    nothingYet,
  };

  return theme === "cyber_cia" ? (
    <CyberBeatCard {...props} />
  ) : (
    <NoirBeatCard {...props} />
  );
}
