"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type {
  Accusation,
  AccusationStage,
  DevicePublic,
  Evidence,
  Folder,
  FloorPlan,
  LockPublic,
  Player,
  PlayerLockProgress,
  Session,
  Storyline,
} from "@/lib/types";

type Row = {
  session: Session;
  storyline: Storyline | null;
  members: Player[];
};

const key = (ownerId: string, itemId: string) => `${ownerId}:${itemId}`;

/**
 * How far one press moves a room's score.
 *
 * These are for what the app cannot see: a team that worked something out on
 * paper, a group that helped another, a point back for a nudge that was too
 * large a hint. The earned score is computed from locks, scenes and the
 * accusation and is not editable, so everything here is a small correction
 * rather than a scoring system of its own.
 */
const STEPS = [-2, -1, 1, 2] as const;

/**
 * Running a game: who's in which case, and what's been released to them.
 * This is the screen you sit on while people are playing.
 */
export default function SessionsPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [plans, setPlans] = useState<FloorPlan[]>([]);

  // What the last press of RUN NEXT did, per room, shown for a moment.
  const [ran, setRan] = useState<Record<string, "LANDED" | "BANKED">>({});
  // How many in each open room have pressed READY, so a stuck room shows.
  const [readiness, setReadiness] = useState<
    Record<string, { ready: number; players: number }>
  >({});

  const loadReadiness = useCallback(async () => {
    const { data, error } = await supabase.rpc("room_readiness");
    if (error) return; // before schema-v36 there is nothing to show
    const next: Record<string, { ready: number; players: number }> = {};
    for (const r of (data ?? []) as {
      session_id: string;
      ready: number;
      players: number;
    }[]) {
      next[r.session_id] = { ready: r.ready, players: r.players };
    }
    setReadiness(next);
  }, []);

  // One manager's screen, so a short poll is cheap: it is what tells you
  // which of thirty-five rooms is sitting on one pair of hands.
  useEffect(() => {
    void Promise.resolve().then(loadReadiness);
    const t = window.setInterval(() => void loadReadiness(), 10_000);
    return () => window.clearInterval(t);
  }, [loadReadiness]);

  const [folderAccess, setFolderAccess] = useState<Set<string>>(new Set());
  const [folderPersonal, setFolderPersonal] = useState<Set<string>>(new Set());
  const [planAccess, setPlanAccess] = useState<Set<string>>(new Set());
  const [planPersonal, setPlanPersonal] = useState<Set<string>>(new Set());

  const [locks, setLocks] = useState<LockPublic[]>([]);
  // Devices need schema-v25 and interview picks schema-v26. Without them
  // these stay empty and their sections simply don't show.
  const [devices, setDevices] = useState<DevicePublic[]>([]);
  const [deviceAccess, setDeviceAccess] = useState<Set<string>>(new Set());
  const [interviewPicks, setInterviewPicks] = useState<Set<string>>(new Set());
  const [pickedByTeam, setPickedByTeam] = useState<Set<string>>(new Set());
  const [lockAccess, setLockAccess] = useState<Set<string>>(new Set());
  const [lockPersonal, setLockPersonal] = useState<Set<string>>(new Set());
  /** Everyone's progress, keyed player:lock — how far they've got, and stuck. */
  const [lockProgress, setLockProgress] = useState<
    Record<string, PlayerLockProgress>
  >({});

  const [foundOn, setFoundOn] = useState<Record<string, Set<string>>>({});

  /** Everyone's answer, keyed by session. The admin sees these all along. */
  const [accusations, setAccusations] = useState<Record<string, Accusation[]>>(
    {},
  );
  /**
   * Kept apart from the panel's main error: the accusation tables arrived in
   * schema-v7, so a database that hasn't had it run yet should say exactly
   * that rather than blanking the whole screen over it.
   */
  const [accusationError, setAccusationError] = useState<string | null>(null);

  /**
   * Set of folder IDs that have at least one evidence card. Used so the
   * "Release All Evidence" button only touches folders that carry clues.
   */
  const [evidenceFolderIds, setEvidenceFolderIds] = useState<Set<string>>(new Set());
  const [evidenceItems, setEvidenceItems] = useState<Evidence[]>([]);

  const [soloFor, setSoloFor] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  /**
   * What this panel has nudged a score by since it loaded. Only so the
   * buttons can show that a press landed — the real total is computed by
   * leaderboard() and is not this panel's to hold.
   */
  const [nudged, setNudged] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    const [
      sessionRes,
      storyRes,
      folderRes,
      planRes,
      folderAccessRes,
      folderPersonalRes,
      planAccessRes,
      planPersonalRes,
      lockRes,
      lockAccessRes,
      lockPersonalRes,
      lockProgressRes,
      playersRes,
      foundRes,
      accusationRes,
      evidenceRes,
      deviceRes,
      deviceAccessRes,
      picksRes,
    ] = await Promise.all([
      supabase.from("sessions").select("*").order("created_at", { ascending: false }),
      supabase.from("storylines").select("*"),
      supabase.from("folders").select("*").order("sort_order"),
      supabase.from("floor_plans").select("*").order("sort_order"),
      supabase.from("session_access").select("session_id, folder_id"),
      supabase.from("player_access").select("player_id, folder_id"),
      supabase.from("session_floor_plan_access").select("session_id, floor_plan_id"),
      supabase.from("player_floor_plan_access").select("player_id, floor_plan_id"),
      supabase.from("locks_public").select("*").order("sort_order"),
      supabase.from("session_lock_access").select("session_id, lock_id"),
      supabase.from("player_lock_access").select("player_id, lock_id"),
      supabase.from("player_lock_progress").select("*"),
      supabase.from("players").select("*"),
      // Who has a correct attempt, per scene — pacing info only, nothing here
      // unlocks anything by itself.
      supabase
        .from("player_hotspot_attempts")
        .select("player_id, floor_plan_id")
        .eq("was_correct", true),
      supabase.from("accusations").select("*").order("created_at"),
      // Admin reads all evidence regardless of RLS (is_admin() is true here).
      supabase.from("evidence").select("id, folder_id, title, sort_order").order("sort_order"),
      supabase.from("devices_public").select("*").order("sort_order"),
      supabase.from("session_device_access").select("session_id, device_id"),
      supabase.from("session_interview_picks").select("session_id, folder_id, picked_by"),
    ]);

    const firstError =
      sessionRes.error ??
      storyRes.error ??
      folderRes.error ??
      planRes.error ??
      folderAccessRes.error ??
      planAccessRes.error;
    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    const ev = (evidenceRes.data ?? []) as Evidence[];
    setEvidenceItems(ev);
    setEvidenceFolderIds(
      new Set(
        ev
          .map((e) => e.folder_id)
          .filter((id): id is string => id !== null),
      ),
    );

    const storylines = new Map(
      ((storyRes.data ?? []) as Storyline[]).map((s) => [s.id, s]),
    );

    // Who is on a case *now* comes from players.current_session_id, not from
    // session_members — that row is kept as history when someone steps off, so
    // reading it here left people listed after they'd been moved.
    const membersBySession = new Map<string, Player[]>();
    for (const p of (playersRes.data ?? []) as Player[]) {
      if (!p.current_session_id) continue;
      const list = membersBySession.get(p.current_session_id) ?? [];
      list.push(p);
      membersBySession.set(p.current_session_id, list);
    }

    setRows(
      ((sessionRes.data ?? []) as Session[]).map((s) => ({
        session: s,
        storyline: storylines.get(s.storyline_id) ?? null,
        members: membersBySession.get(s.id) ?? [],
      })),
    );
    setFolders((folderRes.data ?? []) as Folder[]);
    setPlans((planRes.data ?? []) as FloorPlan[]);

    setFolderAccess(
      new Set(
        (folderAccessRes.data ?? []).map(
          (r: { session_id: string; folder_id: string }) =>
            key(r.session_id, r.folder_id),
        ),
      ),
    );
    setFolderPersonal(
      new Set(
        (folderPersonalRes.data ?? []).map(
          (r: { player_id: string; folder_id: string }) =>
            key(r.player_id, r.folder_id),
        ),
      ),
    );
    setPlanAccess(
      new Set(
        (planAccessRes.data ?? []).map(
          (r: { session_id: string; floor_plan_id: string }) =>
            key(r.session_id, r.floor_plan_id),
        ),
      ),
    );
    setPlanPersonal(
      new Set(
        (planPersonalRes.data ?? []).map(
          (r: { player_id: string; floor_plan_id: string }) =>
            key(r.player_id, r.floor_plan_id),
        ),
      ),
    );

    setLocks((lockRes.data ?? []) as LockPublic[]);
    setDevices(deviceRes.error ? [] : ((deviceRes.data ?? []) as DevicePublic[]));
    setDeviceAccess(
      new Set(
        (deviceAccessRes.error ? [] : deviceAccessRes.data ?? []).map(
          (r: { session_id: string; device_id: string }) =>
            key(r.session_id, r.device_id),
        ),
      ),
    );
    const picks = (picksRes.error ? [] : picksRes.data ?? []) as {
      session_id: string;
      folder_id: string;
      picked_by: string | null;
    }[];
    setInterviewPicks(new Set(picks.map((r) => key(r.session_id, r.folder_id))));
    setPickedByTeam(
      new Set(
        picks.filter((r) => r.picked_by).map((r) => key(r.session_id, r.folder_id)),
      ),
    );
    setLockAccess(
      new Set(
        (lockAccessRes.data ?? []).map(
          (r: { session_id: string; lock_id: string }) =>
            key(r.session_id, r.lock_id),
        ),
      ),
    );
    setLockPersonal(
      new Set(
        (lockPersonalRes.data ?? []).map(
          (r: { player_id: string; lock_id: string }) =>
            key(r.player_id, r.lock_id),
        ),
      ),
    );
    setLockProgress(
      Object.fromEntries(
        ((lockProgressRes.data ?? []) as PlayerLockProgress[]).map((g) => [
          key(g.player_id, g.lock_id),
          g,
        ]),
      ),
    );

    const found: Record<string, Set<string>> = {};
    for (const r of (foundRes.data ?? []) as {
      player_id: string;
      floor_plan_id: string;
    }[]) {
      const set = found[r.floor_plan_id] ?? new Set<string>();
      set.add(r.player_id);
      found[r.floor_plan_id] = set;
    }
    setFoundOn(found);

    setAccusationError(accusationRes.error?.message ?? null);

    const byCase: Record<string, Accusation[]> = {};
    for (const a of (accusationRes.data ?? []) as Accusation[]) {
      (byCase[a.session_id] ??= []).push(a);
    }
    setAccusations(byCase);

    setLoading(false);
  }, []);

  useEffect(() => {
    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function toggleGroup(
    table:
      | "session_access"
      | "session_floor_plan_access"
      | "session_lock_access"
      | "session_device_access"
      | "session_interview_picks",
    itemColumn: "folder_id" | "floor_plan_id" | "lock_id" | "device_id",
    set: Set<string>,
    setSet: (s: Set<string>) => void,
    sessionId: string,
    itemId: string,
    force?: boolean,
  ) {
    const k = key(sessionId, itemId);
    const granted = set.has(k);
    const grant = force ?? !granted;
    if (grant === granted) return;

    const optimistic = new Set(set);
    if (grant) optimistic.add(k);
    else optimistic.delete(k);
    setSet(optimistic);
    setPending((prev) => new Set(prev).add(k));
    setError(null);

    const { error } = grant
      ? await supabase.from(table).insert({ session_id: sessionId, [itemColumn]: itemId })
      : await supabase
          .from(table)
          .delete()
          .eq("session_id", sessionId)
          .eq(itemColumn, itemId);

    if (error) {
      const rollback = new Set(set);
      setSet(rollback);
      setError(error.message);
    }

    setPending((prev) => {
      const next = new Set(prev);
      next.delete(k);
      return next;
    });
  }

  async function togglePersonal(
    table:
      | "player_access"
      | "player_floor_plan_access"
      | "player_lock_access",
    itemColumn: "folder_id" | "floor_plan_id" | "lock_id",
    set: Set<string>,
    setSet: (s: Set<string>) => void,
    playerId: string,
    itemId: string,
  ) {
    const k = key(playerId, itemId);
    const granted = set.has(k);

    const optimistic = new Set(set);
    if (granted) optimistic.delete(k);
    else optimistic.add(k);
    setSet(optimistic);
    setError(null);

    const { error } = granted
      ? await supabase.from(table).delete().eq("player_id", playerId).eq(itemColumn, itemId)
      : await supabase.from(table).insert({ player_id: playerId, [itemColumn]: itemId });

    if (error) {
      const rollback = new Set(set);
      setSet(rollback);
      setError(error.message);
    }
  }

  /**
   * Start the case, hold it, or let it go again.
   *
   * Through an RPC rather than an update, because SECURITY DEFINER is where
   * the is_admin() check is stated — and because every desk in the room finds
   * out over Realtime, so this one press is what makes "everybody begins
   * together" true.
   */
  async function setCaseStatus(
    session: Session,
    status: "waiting" | "open" | "paused" | "closed",
  ) {
    setRows((prev) =>
      prev.map((r) =>
        r.session.id === session.id
          ? { ...r, session: { ...r.session, status } }
          : r,
      ),
    );

    const { error } = await supabase.rpc("set_case_status", {
      p_session_id: session.id,
      p_status: status,
    });

    if (error) {
      setError(error.message);
      load();
    }
  }

  /**
   * Move a room's score by hand.
   *
   * Everything the app counts on its own — locks, scenes, the accusation —
   * is computed and cannot be edited. This is the other kind of point: a
   * team that worked something out on paper, a group that helped another, a
   * penalty for looking over a shoulder. The reason lives with the number so
   * that a total nobody can explain afterwards is at least attributable.
   */
  async function adjustScore(session: Session, delta: number) {
    const note = window.prompt(
      `${delta > 0 ? "Add" : "Take away"} ${Math.abs(delta)} ${
        Math.abs(delta) === 1 ? "point" : "points"
      } — what for?

(Optional, but it is the only record of why.)`,
    );
    // Cancel means cancel. An empty string is a deliberate "no reason".
    if (note === null) return;

    setError(null);
    const { error } = await supabase.rpc("adjust_score", {
      p_session_id: session.id,
      p_delta: delta,
      p_note: note || null,
    });

    if (error) setError(error.message);
    else setNudged((prev) => ({ ...prev, [session.id]: (prev[session.id] ?? 0) + delta }));
  }

  /**
   * Delete a case outright.
   *
   * Everything hanging off it goes with it — the board and its threads, what
   * had been released, who was on it, the accusations — because every one of
   * those tables cascades from sessions. players.current_session_id is the
   * one exception: it is ON DELETE SET NULL, so anybody still sitting at the
   * desk is released rather than left pointing at a case that is gone.
   *
   * There is no undo, so it asks twice: once for the consequence, and once
   * for the name, because these are listed together and the wrong row is an
   * easy click.
   */
  async function deleteSession(session: Session) {
    if (
      !window.confirm(
        `Delete "${session.name}" completely?` +
          "\n\n" +
          "The board goes too — every pin, thread and note on it — along with " +
          "what has been released, who was on it, and their accusations. " +
          "Anyone still on the case is put back at the front door.\n\n" +
          "This cannot be undone. Closing it instead keeps everything and " +
          "just stops new players joining.",
      )
    )
      return;

    const typed = window.prompt(
      `Type the case name to confirm:\n\n${session.name}`,
    );
    if (typed === null) return;
    if (typed.trim().toLowerCase() !== session.name.trim().toLowerCase()) {
      setError("That name did not match, so nothing was deleted.");
      return;
    }

    setError(null);
    const { error } = await supabase.from("sessions").delete().eq("id", session.id);

    if (error) {
      setError(error.message);
      return;
    }

    // Drop it from the list rather than reloading everything: the rest of the
    // panel's state is still valid, and a full reload here loses whichever
    // case the manager had expanded.
    setRows((prev) => prev.filter((r) => r.session.id !== session.id));
    setOpenId((current) => (current === session.id ? null : current));
  }

  /**
   * Hand one player more tries at a lock, without touching anyone else.
   *
   * The number is asked for rather than fixed. Three was the right answer to
   * "they mistyped it", and the wrong one to "they have the idea and have run
   * out of room to prove it" — which is the case that actually comes up at a
   * table, and which sometimes wants one try and sometimes wants ten.
   */
  async function grantAttempts(player: Player, lockId: string, lockTitle: string) {
    const typed = window.prompt(
      `How many more attempts should ${player.name} have at "${lockTitle}"?`,
      "3",
    );
    // Cancel means cancel.
    if (typed === null) return;

    const extra = Number.parseInt(typed.trim(), 10);
    if (!Number.isFinite(extra) || extra < 1) {
      setError("That needs to be a whole number of attempts, at least one.");
      return;
    }

    setError(null);
    const { error } = await supabase.rpc("grant_lock_attempts", {
      p_player_id: player.id,
      p_lock_id: lockId,
      p_extra: extra,
    });

    if (error) {
      setError(error.message);
      return;
    }
    load();
  }

  /**
   * Push a stuck room on to its next waiting slide.
   *
   * A 'ready' slide fires by itself once both players press READY. This is
   * for the room where one of them has walked off and never will.
   *
   * A press that lands before the room has reached a waiting slide is banked,
   * not lost, and the next one to come up claims it.
   */
  /**
   * Let a room past a lock they cannot open.
   *
   * The team earns this away from the screen — a spin of the wheel, a speed
   * round, whatever the night is running — and this is where it is paid out.
   * The lock is marked solved for everybody in the room so the slide waiting
   * on it fires, and marked passed so it scores nothing: they get the story,
   * not the points. See supabase/schema-v46.sql.
   */
  async function passLock(session: Session, lockId: string, lockTitle: string) {
    if (
      !window.confirm(
        `Let this room past "${lockTitle}" without opening it?\n\n` +
          "The slide waiting on it will fire. The lock scores nothing.",
      )
    )
      return;

    const { data, error } = await supabase.rpc("pass_lock", {
      p_session_id: session.id,
      p_lock_id: lockId,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setNote(
      (data as number) > 0
        ? `Let them past "${lockTitle}". The next slide is on their desk.`
        : `Let them past "${lockTitle}". No slide was waiting on it.`,
    );
    load();
  }

  /**
   * Hand this room the prepared questions, or take them back.
   *
   * The rows are withheld by the policy, so flipping this is what lets them
   * reach the browser at all. Typing never depended on it.
   */
  async function toggleQuestions(session: Session, next: boolean) {
    setRows((prev) =>
      prev.map((r) =>
        r.session.id === session.id
          ? { ...r, session: { ...r.session, show_interview_questions: next } }
          : r,
      ),
    );

    const { error } = await supabase
      .from("sessions")
      .update({ show_interview_questions: next })
      .eq("id", session.id);

    if (error) {
      setError(error.message);
      load();
    }
  }

  async function runNextBeat(session: Session) {
    const { data, error } = await supabase.rpc("release_next_beat", {
      p_session_id: session.id,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setRan((prev) => ({
      ...prev,
      [session.id]: (data as number) > 0 ? "LANDED" : "BANKED",
    }));
    window.setTimeout(
      () =>
        setRan((prev) => {
          const next = { ...prev };
          delete next[session.id];
          return next;
        }),
      2200,
    );

    load();
    void loadReadiness();
  }

  /**
   * Hand the case over to itself, or take it back.
   *
   * Switching it on advances immediately rather than leaving the table on an
   * empty desk until somebody's browser next asks — the opening beat should
   * be there by the time they look.
   */
  async function toggleAutoRun(session: Session, next: boolean) {
    setRows((prev) =>
      prev.map((r) =>
        r.session.id === session.id
          ? { ...r, session: { ...r.session, auto_run: next } }
          : r,
      ),
    );

    const { error } = await supabase
      .from("sessions")
      .update({ auto_run: next })
      .eq("id", session.id);

    if (error) {
      setError(error.message);
      load();
      return;
    }

    if (next) {
      const { error: advanceError } = await supabase.rpc("advance_session", {
        p_session_id: session.id,
      });
      if (advanceError) setError(advanceError.message);
    }
  }

  /**
   * Put a case back to its first beat.
   *
   * This has to unwind what the triggers read, not just which beats have
   * fired. Forgetting the beats alone re-fires every lock_solved beat at
   * once, because the locks are still open — which is what it did before.
   */
  async function restartCase(session: Session) {
    if (
      !window.confirm(
        `Restart ${session.name} from the first beat?\n\n` +
          `This takes back everything released, wipes the locks they have opened and their attempts, and clears the accusation.\n\n` +
          `Their pinboard is left alone.`,
      )
    )
      return;

    const { error } = await supabase.rpc("restart_session", {
      p_session_id: session.id,
    });

    if (error) {
      setError(error.message);
      return;
    }

    // restart_session clears session_beats, so the count of presses already
    // answered falls to zero on its own. The banked count has to come down
    // with it, or a replayed room runs its waiting slides off unpressed.
    const { error: pressError } = await supabase.rpc("clear_beat_presses", {
      p_session_id: session.id,
    });
    if (pressError) setError(pressError.message);

    load();
  }

  /** Move a case between closed / open / revealed. Settling is separate. */
  async function moveStage(session: Session, stage: AccusationStage) {
    if (
      stage === "revealed" &&
      !window.confirm(
        "Call it in? Everyone sees everyone's answer, and nobody can change theirs afterwards.",
      )
    )
      return;

    setRows((prev) =>
      prev.map((r) =>
        r.session.id === session.id
          ? { ...r, session: { ...r.session, accusation_stage: stage } }
          : r,
      ),
    );

    const { error } = await supabase.rpc("set_accusation_stage", {
      p_session_id: session.id,
      p_stage: stage,
    });

    if (error) {
      setError(error.message);
      load();
    }
  }

  /**
   * The end of the night. Only this marks anybody right or wrong, and it is
   * meant to come after the last lock is open — not before.
   */
  async function settle(session: Session) {
    if (
      !window.confirm(
        "Settle the case? This names the culprit and marks who had them. Do it after the last lock is open, not before.",
      )
    )
      return;

    const { error } = await supabase.rpc("settle_case", {
      p_session_id: session.id,
    });

    if (error) {
      setError(error.message);
      return;
    }
    load();
  }

  /**
   * Grant all folders that have at least one evidence card to a session.
   * One press puts every clue in the drawer at once.
   */
  async function grantAllEvidence(sessionId: string) {
    const foldersWithEvidence = folders.filter((f) => evidenceFolderIds.has(f.id));
    if (foldersWithEvidence.length === 0) return;
    await Promise.all(
      foldersWithEvidence.map((f) =>
        toggleGroup(
          "session_access",
          "folder_id",
          folderAccess,
          setFolderAccess,
          sessionId,
          f.id,
          true,
        ),
      ),
    );
  }

  /**
   * Revoke all evidence-holding folders from a session, then delete every
   * evidence pin already placed on the board. Calls the revoke_evidence_access
   * RPC introduced in schema-v12.
   */
  async function revokeAllEvidence(sessionId: string) {
    if (
      !window.confirm(
        "Retract all evidence? This removes the clue folders from the group\u2019s desk AND deletes any evidence cards they have already pinned to the board.",
      )
    )
      return;

    const { error: rpcError } = await supabase.rpc("revoke_evidence_access", {
      p_session_id: sessionId,
    });

    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    // Optimistically clear local folder-access state for evidence folders.
    setFolderAccess((prev) => {
      const next = new Set(prev);
      for (const folderId of evidenceFolderIds) {
        next.delete(key(sessionId, folderId));
      }
      return next;
    });
  }

  /** Frees a player to pick again — the only way past the one-way choice. */
  /**
   * Hold every room, or let every room go.
   *
   * One statement in the database rather than a press per case. Thirty
   * presses take as long as they take, and the rooms at the bottom of the
   * list carry on playing while the ones at the top have already stopped —
   * which is precisely the thing a break is meant not to do.
   *
   * The two directions are not symmetrical, and the function enforces that:
   * holding only touches rooms that are open, carrying on only touches rooms
   * that are paused. So this cannot fling a table still reading the code off
   * the projector straight into slide one.
   */
  async function holdEverything(to: "paused" | "open") {
    setBusyAll(true);
    setError(null);

    const { data, error } = await supabase.rpc("set_all_case_status", {
      p_to: to,
    });

    if (error) setError(error.message);
    else
      setNote(
        `${data ?? 0} ${data === 1 ? "room" : "rooms"} ${
          to === "paused" ? "held" : "carried on"
        }.`,
      );

    await load();
    setBusyAll(false);
  }

  /**
   * The accusation, across the whole hall.
   *
   * Each of these is the bulk twin of a button that already exists on a
   * single room, and they move in the same order: ask, call in, settle. The
   * database refuses anything else, so a press that would skip a step comes
   * back as an error rather than a surprise.
   *
   * Rooms that are closed are left alone, and so are rooms that are not yet
   * at the stage before the one being asked for. That is what makes the count
   * in the note worth reading: it is the number of rooms that actually moved,
   * not the number that were asked to.
   */
  async function askEveryRoom(to: "open" | "revealed") {
    const what =
      to === "open"
        ? "Ask every room in play to name somebody?"
        : "Put every room's answer on the table at once?";

    if (!window.confirm(what)) return;

    setBusyAll(true);
    setError(null);

    const { data, error } = await supabase.rpc("set_all_accusation_stage", {
      p_to: to,
    });

    if (error) setError(error.message);
    else
      setNote(
        `${data ?? 0} ${data === 1 ? "room was" : "rooms were"} ${
          to === "open" ? "asked" : "called in"
        }.`,
      );

    await load();
    setBusyAll(false);
  }

  /**
   * Settle the hall.
   *
   * The last press of the morning, and the only one that writes whether
   * anybody was right. An answer that was typed rather than picked from the
   * folders stays unmarked, exactly as it does room by room.
   */
  async function settleEveryRoom() {
    if (
      !window.confirm(
        "Settle every room that has been asked?" +
          "\n\n" +
          "This marks every answer against its own case and reveals who it " +
          "was. It is the end of the game, and going back afterwards is done " +
          "one room at a time.",
      )
    )
      return;

    setBusyAll(true);
    setError(null);

    const { data, error } = await supabase.rpc("settle_all_cases");

    if (error) setError(error.message);
    else
      setNote(`${data ?? 0} ${data === 1 ? "room is" : "rooms are"} settled.`);

    await load();
    setBusyAll(false);
  }

  /**
   * Open every waiting room at once.
   *
   * Its own call rather than a wider set_all_case_status, because that one is
   * behind CARRY ON at the end of the break and must never be able to start a
   * room that has not begun. Starting the hall happens once, at the front of
   * the morning, with the manager looking at the room; resuming happens under
   * time pressure with sixty people coming back through a door. They should
   * not be the same button reaching the same code.
   *
   * A room with nobody marked ready is not blocked — a table that forgot to
   * press it should not hold up the hall — but it is counted in the
   * confirmation, so starting anyway is a decision rather than a surprise.
   */
  async function startEverything() {
    const { data: readiness } = await supabase.rpc("waiting_room_readiness");
    const stat = Array.isArray(readiness) ? readiness[0] : readiness;

    const total = stat?.rooms_waiting ?? waiting;
    const allReady = stat?.rooms_all_ready ?? 0;
    const noneReady = stat?.rooms_none_ready ?? 0;

    if (total === 0) return;

    if (
      !window.confirm(
        `Open ${total} ${total === 1 ? "room" : "rooms"} now?` +
          "\n\n" +
          `${allReady} fully ready · ${noneReady} with nobody ready yet.` +
          "\n\n" +
          "Every desk in those rooms gets the first slide at the same moment.",
      )
    )
      return;

    setBusyAll(true);
    setError(null);

    const { data, error } = await supabase.rpc("start_all_cases");

    if (error) setError(error.message);
    else
      setNote(`${data ?? 0} ${data === 1 ? "room is" : "rooms are"} under way.`);

    await load();
    setBusyAll(false);
  }

  async function releasePlayer(player: Player) {
    if (
      !window.confirm(
        `Take ${player.name} off this case? They'll be able to pick or join another.`,
      )
    )
      return;

    // Through an RPC, not a direct update: players.current_session_id is no
    // longer writable from a browser by anyone, admin included, because a
    // player could otherwise write their own and walk onto any case they
    // knew the id of. See supabase/schema-v15.sql.
    const { error } = await supabase.rpc("remove_from_session", {
      p_player_id: player.id,
    });

    if (error) {
      setError(error.message);
      return;
    }
    load();
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[var(--th-mute)]">
        PULLING THE LEDGER…
      </p>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="typewriter mt-16 text-center text-xs leading-relaxed tracking-[0.18em] text-[var(--th-mute)]">
        NO CASES IN PROGRESS.
        <br />
        ONE APPEARS AS SOON AS A PLAYER STARTS A STORYLINE.
      </p>
    );
  }

  const storyFolders = (storylineId: string | undefined) =>
    folders.filter((f) => !storylineId || f.storyline_id === storylineId);
  const storyPlans = (storylineId: string | undefined) =>
    plans.filter((p) => !storylineId || p.storyline_id === storylineId);

  const storyLocks = (storylineId: string | undefined) =>
    locks.filter((l) => !storylineId || l.storyline_id === storylineId);
  const storyDevices = (storylineId: string | undefined) =>
    devices.filter((d) => !storylineId || d.storyline_id === storylineId);

  const playing = rows.filter((r) => r.session.status === "open").length;
  const held = rows.filter((r) => r.session.status === "paused").length;
  const waiting = rows.filter((r) => r.session.status === "waiting").length;

  // Accusation stages, counted only across rooms that are still live. A
  // closed room cannot be asked, called in or settled, so counting it here
  // would light a button that then reports nothing moved.
  const live = rows.filter((r) => r.session.status !== "closed");
  const unasked = live.filter(
    (r) => (r.session.accusation_stage ?? "closed") === "closed",
  ).length;
  const writing = live.filter(
    (r) => r.session.accusation_stage === "open",
  ).length;
  const onTable = live.filter(
    (r) => r.session.accusation_stage === "revealed",
  ).length;
  const settled = live.filter(
    (r) => r.session.accusation_stage === "settled",
  ).length;

  return (
    <div className="mt-6">
      {error && (
        <p className="mb-4 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 font-mono text-[11px] text-[var(--th-err)]">
          {error}
        </p>
      )}

      {/* The whole hall. Above the list on purpose: at 10:50 with sixty
          students waiting, this is the only control that matters, and it
          should not have to be found among thirty rows of buttons. */}
      <div className="mb-5 flex flex-wrap items-center gap-3 border border-dashed border-[var(--th-label)]/50 p-4">
        <div className="mr-auto">
          <p className="typewriter text-[9px] tracking-[0.22em] text-[var(--th-label)]">
            EVERY ROOM AT ONCE
          </p>
          <p className="dossier-body mt-0.5 text-[11px]">
            {playing} in play · {held} held · {waiting} still in the waiting room
          </p>
        </div>

        <button
          type="button"
          onClick={startEverything}
          disabled={busyAll || waiting === 0}
          title="Open every room that is still waiting. Rooms already in play, held or closed are left alone."
          className="btn btn-go btn-sm"
        >
          {busyAll ? "…" : "START EVERY ROOM"}
        </button>

        <button
          type="button"
          onClick={() => holdEverything("paused")}
          disabled={busyAll || playing === 0}
          title="Freeze every room that is in play. Rooms still waiting are left alone."
          className="btn btn-danger btn-sm"
        >
          {busyAll ? "…" : "HOLD EVERY ROOM"}
        </button>

        <button
          type="button"
          onClick={() => holdEverything("open")}
          disabled={busyAll || held === 0}
          title="Let every held room carry on. Rooms that never started are left alone."
          className="btn btn-go btn-sm"
        >
          {busyAll ? "…" : "CARRY ON, ALL"}
        </button>
      </div>

      {/* The end of the morning, kept apart from the running controls above.
          These are pressed once each, in this order, and two of them cannot
          be taken back across the hall — so they do not sit beside the
          button used every time somebody comes back from the break. */}
      <div className="mb-5 flex flex-wrap items-center gap-3 border border-dashed border-[var(--th-thread)]/40 p-4">
        <div className="mr-auto">
          <p className="typewriter text-[9px] tracking-[0.22em] text-[var(--th-label)]">
            THE ACCUSATION, EVERY ROOM
          </p>
          <p className="dossier-body mt-0.5 text-[11px]">
            {unasked} not asked · {writing} writing · {onTable} on the
            table · {settled} settled
          </p>
        </div>

        <button
          type="button"
          onClick={() => askEveryRoom("open")}
          disabled={busyAll || unasked === 0}
          title="Ask every live room that has not been asked yet to name somebody. Rooms already writing, on the table or settled are left alone."
          className="btn btn-danger btn-sm"
        >
          {busyAll ? "…" : "ASK EVERY ROOM"}
        </button>

        <button
          type="button"
          onClick={() => askEveryRoom("revealed")}
          disabled={busyAll || writing === 0}
          title="Put every writing room's answer on the table at the same moment. Rooms that have not been asked are left alone."
          className="btn btn-danger btn-sm"
        >
          {busyAll ? "…" : "CALL IN EVERY ROOM"}
        </button>

        <button
          type="button"
          onClick={settleEveryRoom}
          disabled={busyAll || writing + onTable === 0}
          title="Mark every asked room against its own case and reveal who it was. Rooms that were never asked are left alone."
          className="btn btn-go btn-sm"
        >
          {busyAll ? "…" : "SETTLE EVERY ROOM"}
        </button>
      </div>

      {note && !error && (
        <p className="mb-4 font-mono text-[11px] text-[var(--th-ok)]">{note}</p>
      )}

      <div className="grid gap-4">
        {rows.map(({ session, storyline, members }) => {
          const open = openId === session.id;
          const relevantFolders = storyFolders(storyline?.id);
          const relevantPlans = storyPlans(storyline?.id);
          const relevantLocks = storyLocks(storyline?.id);
          const relevantDevices = storyDevices(storyline?.id);
          const groupedInterviews = relevantFolders.filter((f) => f.interview_group);
          const solo = soloFor[session.id];

          return (
            <article
              key={session.id}
              className="border border-[var(--th-panel)] bg-white/[0.02]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="typewriter text-base tracking-[0.08em] text-[var(--th-text-bright)]">
                      {session.name}
                    </h3>
                    <span
                      className={`typewriter border px-2 py-0.5 text-[9px] tracking-[0.14em] ${
                        session.status === "open"
                          ? "border-[var(--th-ok)]/60 text-[var(--th-ok-lit)]"
                          : "border-[var(--th-danger)]/60 text-[var(--th-thread)]"
                      }`}
                    >
                      {session.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="typewriter mt-0.5 text-[10px] tracking-[0.14em] text-[var(--th-mute-warm)]">
                    {storyline?.title ?? "—"}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[var(--th-brass-lit)]">
                    CODE {session.join_code}
                    <span className="text-[var(--th-mute)]">
                      {" · "}
                      {members.length} PLAYER{members.length === 1 ? "" : "S"}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* The case pacing itself, or you pacing it. */}
                  <label className="flex items-center gap-2 border border-[var(--th-panel-dark)] px-2.5 py-1.5">
                    <span className="typewriter text-[9px] leading-tight tracking-[0.14em] text-[var(--th-mute-warm)]">
                      RUNS
                      <br />
                      ITSELF
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={session.auto_run}
                      aria-label={`${session.auto_run ? "Take back" : "Hand over"} the pacing of ${session.name}`}
                      onClick={() => toggleAutoRun(session, !session.auto_run)}
                      className={`h-6 w-12 shrink-0 rounded-full border transition ${
                        session.auto_run
                          ? "border-[var(--th-ok)] bg-[var(--th-ok)]/30"
                          : "border-[var(--th-panel)] bg-black/40"
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full transition-transform ${
                          session.auto_run
                            ? "translate-x-[1.6rem] bg-[var(--th-ok-lit)]"
                            : "translate-x-1 bg-[var(--th-mute)]"
                        }`}
                      />
                    </button>
                  </label>

                  {/* Handing a stuck team the prepared questions. Off for
                      everybody until somebody is getting nowhere. */}
                  <label className="flex items-center gap-2 border border-[var(--th-panel-dark)] px-2.5 py-1.5">
                    <span className="typewriter text-[9px] leading-tight tracking-[0.14em] text-[var(--th-mute-warm)]">
                      SHOW
                      <br />
                      QUESTIONS
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={session.show_interview_questions}
                      aria-label={`${session.show_interview_questions ? "Take back" : "Hand over"} the prepared questions for ${session.name}`}
                      onClick={() =>
                        toggleQuestions(session, !session.show_interview_questions)
                      }
                      className={`h-6 w-12 shrink-0 rounded-full border transition ${
                        session.show_interview_questions
                          ? "border-[var(--th-ok)] bg-[var(--th-ok)]/30"
                          : "border-[var(--th-panel)] bg-black/40"
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full transition-transform ${
                          session.show_interview_questions
                            ? "translate-x-[1.6rem] bg-[var(--th-ok-lit)]"
                            : "translate-x-1 bg-[var(--th-mute)]"
                        }`}
                      />
                    </button>
                  </label>

                  <button
                    type="button"
                    onClick={() => restartCase(session)}
                    title="Put this case back to its first beat: take back what has been released, wipe the locks they have opened, and clear the accusation. Their pinboard is left alone."
                    className="btn btn-danger btn-sm"
                  >
                    RESTART
                  </button>

                  {/* The slides that wait for you. Only useful once the
                      case is actually running. */}
                  {session.status === "open" && (
                    <span className="flex items-center gap-1.5">
                      {readiness[session.id] && (
                        <span
                          className={`typewriter text-[9px] tracking-[0.14em] ${
                            readiness[session.id].players > 0 &&
                            readiness[session.id].ready >=
                              readiness[session.id].players
                              ? "text-[var(--th-ok)]"
                              : "text-[var(--th-mute-warm)]"
                          }`}
                        >
                          {readiness[session.id].ready}/
                          {readiness[session.id].players} READY
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => runNextBeat(session)}
                        title="Push this room on to its next waiting slide, for when one player has gone and will not press READY. If no slide is waiting yet, the press is kept and the next one takes it."
                        className="btn btn-go btn-sm"
                      >
                        RUN NEXT ›
                      </button>
                      {ran[session.id] && (
                        <span
                          className={`typewriter text-[9px] tracking-[0.14em] ${
                            ran[session.id] === "LANDED"
                              ? "text-[var(--th-ok)]"
                              : "text-[var(--th-mute-warm)]"
                          }`}
                        >
                          {ran[session.id] === "LANDED" ? "LANDED" : "KEPT"}
                        </span>
                      )}
                    </span>
                  )}

                  {/* The run of the night, in the order it happens: the room
                      fills, you start it, you hold it at the break, you let
                      it go again. */}
                  {session.status === "waiting" && (
                    <button
                      type="button"
                      onClick={() => setCaseStatus(session, "open")}
                      title="Open the case on every desk at this table at once."
                      className="btn btn-go btn-sm"
                    >
                      START THE CASE
                    </button>
                  )}

                  {session.status === "open" && (
                    <button
                      type="button"
                      onClick={() => setCaseStatus(session, "paused")}
                      title="Hold it. Nothing advances and no beat fires until you let it go."
                      className="btn btn-ghost btn-sm"
                    >
                      HOLD
                    </button>
                  )}

                  {session.status === "paused" && (
                    <button
                      type="button"
                      onClick={() => setCaseStatus(session, "open")}
                      title="Back from the break."
                      className="btn btn-go btn-sm"
                    >
                      CARRY ON
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setCaseStatus(
                        session,
                        session.status === "closed" ? "waiting" : "closed",
                      )
                    }
                    className="btn btn-ghost btn-sm"
                  >
                    {session.status === "closed" ? "REOPEN" : "CLOSE"}
                  </button>
                  {/* Points by hand. The earned score is computed and cannot
                      be edited; this is for what the app cannot see. */}
                  <span className="flex items-center gap-1">
                    {/* Ones and twos. Five at a time was too blunt for what
                        this is actually used for — a point for working
                        something out on paper, a point back for a nudge. */}
                    {STEPS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => adjustScore(session, d)}
                        title={
                          d < 0
                            ? `Take ${-d} ${-d === 1 ? "point" : "points"} off this room.`
                            : `Give this room ${d} ${d === 1 ? "point" : "points"}.`
                        }
                        className="btn btn-ghost btn-sm"
                      >
                        {d < 0 ? `−${-d}` : `+${d}`}
                      </button>
                    ))}
                    {nudged[session.id] !== undefined && nudged[session.id] !== 0 && (
                      <span className="typewriter text-[9px] tracking-[0.14em] text-[var(--th-ok)]">
                        {nudged[session.id] > 0 ? "+" : ""}
                        {nudged[session.id]}
                      </span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => deleteSession(session)}
                    title="Delete this case and its board for good. Closing it instead keeps everything."
                    className="btn btn-ghost btn-sm text-[var(--th-danger)]"
                  >
                    DELETE
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : session.id)}
                    className={`btn ${open ? "btn-ghost" : "btn-primary"}`}
                  >
                    {open ? "HIDE" : "RELEASE THINGS"}
                  </button>
                </div>
              </div>

              {open && (
                <div className="border-t border-[var(--th-panel)] p-4">
                  {/* Players */}
                  <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-mute-warm)]">
                    ON THIS CASE
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {members.map((m) => (
                      <li
                        key={m.id}
                        className="flex items-center gap-2 border border-[var(--th-panel-dark)] px-2 py-1"
                      >
                        <span className="typewriter text-[11px] text-[var(--th-text-bright)]">
                          {m.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => releasePlayer(m)}
                          title="Take them off this case"
                          className="typewriter text-[9px] text-[var(--th-danger)] underline hover:text-[var(--th-thread)]"
                        >
                          TAKE OFF
                        </button>
                      </li>
                    ))}
                    {members.length === 0 && (
                      <li className="typewriter text-[10px] text-[var(--th-mute)]">
                        NOBODY YET
                      </li>
                    )}
                  </ul>

                  {/* Evidence — bulk release / retract */}
                  {(() => {
                    const evidenceFoldersHere = relevantFolders.filter((f) =>
                      evidenceFolderIds.has(f.id),
                    );
                    const allReleased =
                      evidenceFoldersHere.length > 0 &&
                      evidenceFoldersHere.every((f) =>
                        folderAccess.has(key(session.id, f.id)),
                      );
                    return (
                      <div className="mb-6 border-b border-[var(--th-panel-dark)] pb-6">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-brass-lit)]">
                              EVIDENCE
                            </p>
                            <p className="typewriter mt-0.5 text-[9px] leading-relaxed tracking-[0.12em] text-[var(--th-hairline)]">
                              {evidenceItems.filter(
                                (e) =>
                                  e.folder_id &&
                                  relevantFolders.some((f) => f.id === e.folder_id),
                              ).length}{" "}
                              CLUE
                              {evidenceItems.filter(
                                (e) =>
                                  e.folder_id &&
                                  relevantFolders.some((f) => f.id === e.folder_id),
                              ).length === 1
                                ? ""
                                : "S"}{" "}
                              ACROSS {evidenceFoldersHere.length} FOLDER
                              {evidenceFoldersHere.length === 1 ? "" : "S"}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={allReleased || evidenceFoldersHere.length === 0}
                              onClick={() => grantAllEvidence(session.id)}
                              className="btn btn-go btn-sm disabled:opacity-40"
                            >
                              RELEASE ALL
                            </button>
                            <button
                              type="button"
                              disabled={evidenceFoldersHere.length === 0}
                              onClick={() => revokeAllEvidence(session.id)}
                              className="btn btn-danger btn-sm disabled:opacity-40"
                            >
                              RETRACT ALL + WIPE PINS
                            </button>
                          </div>
                        </div>

                        {evidenceFoldersHere.length > 0 ? (
                          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                            {evidenceFoldersHere.map((f) => {
                              const released = folderAccess.has(
                                key(session.id, f.id),
                              );
                              const clueCount = evidenceItems.filter(
                                (e) => e.folder_id === f.id,
                              ).length;
                              return (
                                <li key={f.id}>
                                  <label className="flex items-center justify-between gap-3 border border-[var(--th-panel-dark)] px-3 py-2">
                                    <span className="typewriter min-w-0 flex-1 text-[12px] leading-tight tracking-[0.06em] text-[var(--th-brass-lit)]">
                                      {f.cover_label ?? f.title}
                                      <span className="block text-[9px] tracking-[0.1em] text-[var(--th-hairline)]">
                                        {clueCount} CLUE{clueCount === 1 ? "" : "S"}
                                      </span>
                                    </span>
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={released}
                                      aria-label={`${released ? "Retract" : "Release"} evidence in ${f.cover_label ?? f.title}`}
                                      disabled={pending.has(key(session.id, f.id))}
                                      onClick={() =>
                                        toggleGroup(
                                          "session_access",
                                          "folder_id",
                                          folderAccess,
                                          setFolderAccess,
                                          session.id,
                                          f.id,
                                        )
                                      }
                                      className={`h-7 w-14 shrink-0 rounded-full border transition disabled:opacity-50 ${
                                        released
                                          ? "border-[var(--th-ok)] bg-[var(--th-ok)]/30"
                                          : "border-[var(--th-panel)] bg-black/40"
                                      }`}
                                    >
                                      <span
                                        className={`block h-5 w-5 rounded-full transition-transform ${
                                          released
                                            ? "translate-x-[1.9rem] bg-[var(--th-ok-lit)]"
                                            : "translate-x-1 bg-[var(--th-mute)]"
                                        }`}
                                      />
                                    </button>
                                  </label>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p className="typewriter mt-2 text-[10px] text-[var(--th-mute)]">
                            THIS STORYLINE HAS NO EVIDENCE YET.
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {/* Files */}
                  <ReleaseGroupGrid
                    title="FILES RELEASED TO THE WHOLE GROUP"
                    items={relevantFolders.map((f) => ({
                      id: f.id,
                      label: f.cover_label ?? f.title,
                    }))}
                    access={folderAccess}
                    pending={pending}
                    sessionId={session.id}
                    onToggle={(itemId, force) =>
                      toggleGroup(
                        "session_access",
                        "folder_id",
                        folderAccess,
                        setFolderAccess,
                        session.id,
                        itemId,
                        force,
                      )
                    }
                    emptyText="THIS STORYLINE HAS NO FILES YET."
                  />

                  {/* Floor plan scenes */}
                  <ReleaseGroupGrid
                    title="SCENES RELEASED TO THE WHOLE GROUP"
                    items={relevantPlans.map((p) => ({ id: p.id, label: p.title }))}
                    access={planAccess}
                    pending={pending}
                    sessionId={session.id}
                    onToggle={(itemId, force) =>
                      toggleGroup(
                        "session_floor_plan_access",
                        "floor_plan_id",
                        planAccess,
                        setPlanAccess,
                        session.id,
                        itemId,
                        force,
                      )
                    }
                    emptyText="THIS STORYLINE HAS NO SCENES YET."
                    className="mt-6"
                  />

                  {/* Locks */}
                  <ReleaseGroupGrid
                    title="LOCKS RELEASED TO THE WHOLE GROUP"
                    items={relevantLocks.map((l) => ({ id: l.id, label: l.title }))}
                    access={lockAccess}
                    pending={pending}
                    sessionId={session.id}
                    onToggle={(itemId, force) =>
                      toggleGroup(
                        "session_lock_access",
                        "lock_id",
                        lockAccess,
                        setLockAccess,
                        session.id,
                        itemId,
                        force,
                      )
                    }
                    emptyText="THIS STORYLINE HAS NO LOCKS YET."
                    className="mt-6"
                  />

                  {/* Devices: the phone and laptop, handed over like a file. */}
                  {relevantDevices.length > 0 && (
                    <ReleaseGroupGrid
                      title="DEVICES RELEASED TO THE WHOLE GROUP"
                      items={relevantDevices.map((d) => ({ id: d.id, label: d.label }))}
                      access={deviceAccess}
                      pending={pending}
                      sessionId={session.id}
                      onToggle={(itemId, force) =>
                        toggleGroup(
                          "session_device_access",
                          "device_id",
                          deviceAccess,
                          setDeviceAccess,
                          session.id,
                          itemId,
                          force,
                        )
                      }
                      emptyText=""
                      className="mt-6"
                    />
                  )}

                  {/* "Choose two of four." On means this team can question
                      them: either they chose them, or you have granted them
                      over and above the choice. Turning on somebody they
                      did not choose is how the other two come back. */}
                  {groupedInterviews.length > 0 && (
                    <ReleaseGroupGrid
                      title="INTERVIEWS OPEN TO THIS TEAM (CHOSEN, OR GRANTED BY YOU)"
                      items={groupedInterviews.map((f) => ({
                        id: f.id,
                        label: `${f.title}${
                          pickedByTeam.has(key(session.id, f.id)) ? " · CHOSEN" : ""
                        } · ${f.interview_group}`,
                      }))}
                      access={interviewPicks}
                      pending={pending}
                      sessionId={session.id}
                      onToggle={(itemId, force) =>
                        toggleGroup(
                          "session_interview_picks",
                          "folder_id",
                          interviewPicks,
                          setInterviewPicks,
                          session.id,
                          itemId,
                          force,
                        )
                      }
                      emptyText=""
                      className="mt-6"
                    />
                  )}

                  {/* How everyone is getting on with the locks. Attempts are
                      per player, so this is where you spot someone stuck. */}
                  {relevantLocks.length > 0 && members.length > 0 && (
                    <div className="mt-6 border-t border-[var(--th-panel-dark)] pt-4">
                      <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-mute-warm)]">
                        WHO IS STUCK ON WHAT
                      </p>
                      <ul className="mt-2 grid gap-2">
                        {relevantLocks.map((l) => (
                          <li key={l.id} className="border border-[var(--th-panel-dark)] p-3">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="typewriter text-[11px] tracking-[0.08em] text-[var(--th-brass-lit)]">
                                {l.title}
                              </p>
                              {/* Paid out after they have earned it in the
                                  room. Only offered once somebody is
                                  actually out of goes. */}
                              {members.some((m) => {
                                const g = lockProgress[key(m.id, l.id)];
                                if (g?.solved) return false;
                                const left =
                                  l.max_attempts +
                                  (g?.extra_attempts ?? 0) -
                                  (g?.attempts_used ?? 0);
                                return left <= 0;
                              }) && (
                                <button
                                  type="button"
                                  onClick={() => passLock(session, l.id, l.title)}
                                  title="Let the whole room past this lock. The slide waiting on it fires and the lock scores nothing."
                                  className="typewriter text-[9px] tracking-[0.12em] text-[var(--th-err)] underline hover:text-[var(--th-danger)]"
                                >
                                  LET THEM PAST
                                </button>
                              )}
                            </div>
                            <ul className="mt-2 flex flex-wrap gap-2">
                              {members.map((m) => {
                                const g = lockProgress[key(m.id, l.id)];
                                const used = g?.attempts_used ?? 0;
                                const left =
                                  l.max_attempts + (g?.extra_attempts ?? 0) - used;
                                const solved = g?.solved ?? false;
                                const out = !solved && left <= 0;

                                return (
                                  <li
                                    key={m.id}
                                    className={`flex items-center gap-2 border px-2 py-1 ${
                                      solved
                                        ? "border-[var(--th-ok)]/60 text-[var(--th-ok-lit)]"
                                        : out
                                          ? "border-[var(--th-danger)]/60 text-[var(--th-err)]"
                                          : "border-[var(--th-panel-dark)] text-[var(--th-mute-warm)]"
                                    }`}
                                  >
                                    <span className="typewriter text-[10px]">
                                      {m.name}
                                    </span>
                                    <span className="font-mono text-[9px]">
                                      {solved
                                        ? "OPENED"
                                        : out
                                          ? "OUT OF TRIES"
                                          : `${left} LEFT`}
                                    </span>
                                    {!solved && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          grantAttempts(m, l.id, l.title)
                                        }
                                        title="Give this player more attempts"
                                        className="typewriter text-[9px] text-[var(--th-brass-lit)] underline hover:text-[var(--th-lit-cream)]"
                                      >
                                        +3
                                      </button>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Who has found what, per scene — pacing info only */}
                  {relevantPlans.length > 0 && (
                    <div className="mt-6 border-t border-[var(--th-panel-dark)] pt-4">
                      <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-mute-warm)]">
                        WHO HAS FOUND THE CORRECT SPOT
                      </p>
                      <ul className="mt-2 grid gap-2">
                        {relevantPlans.map((p) => {
                          const finders = [...(foundOn[p.id] ?? [])]
                            .map((pid) => members.find((m) => m.id === pid)?.name)
                            .filter((n): n is string => Boolean(n));
                          return (
                            <li
                              key={p.id}
                              className="flex flex-wrap items-center justify-between gap-2 border border-[var(--th-panel-dark)] px-3 py-2"
                            >
                              <span className="typewriter text-[12px] text-[var(--th-brass-lit)]">
                                {p.title}
                              </span>
                              <span className="typewriter text-[10px] tracking-[0.1em] text-[var(--th-ok-lit)]">
                                {finders.length > 0
                                  ? finders.join(", ").toUpperCase()
                                  : "NOBODY YET"}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                      <p className="typewriter mt-2 text-[9px] leading-relaxed tracking-[0.12em] text-[var(--th-hairline)]">
                        THIS IS FOR YOU TO SEE — FINDING A SPOT DOESN&apos;T
                        UNLOCK ANYTHING. RELEASE WHATEVER IT LEADS TO
                        YOURSELF, WHEN YOU&apos;RE READY.
                      </p>
                    </div>
                  )}

                  {/* Per-player overrides */}
                  {members.length > 0 &&
                    (relevantFolders.length > 0 || relevantPlans.length > 0) && (
                      <div className="mt-6 border-t border-[var(--th-panel-dark)] pt-4">
                        <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-mute-warm)]">
                          JUST FOR ONE PERSON
                        </p>
                        <p className="typewriter mt-1 text-[9px] leading-relaxed tracking-[0.12em] text-[var(--th-hairline)]">
                          ON TOP OF THE GROUP RELEASE ABOVE. NOBODY ELSE SEES
                          IT.
                        </p>

                        <select
                          value={solo ?? ""}
                          onChange={(e) =>
                            setSoloFor((prev) => ({
                              ...prev,
                              [session.id]: e.target.value,
                            }))
                          }
                          className="typewriter mt-2 w-full max-w-xs border border-[var(--th-panel)] bg-[var(--th-room)] px-2 py-1.5 text-[11px] text-[var(--th-brass-lit)] focus:outline-none"
                        >
                          <option value="">Pick a player…</option>
                          {members.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>

                        {solo && (
                          <>
                            <ReleasePersonalGrid
                              title="FILES"
                              items={relevantFolders.map((f) => ({
                                id: f.id,
                                label: f.cover_label ?? f.title,
                              }))}
                              personal={folderPersonal}
                              groupAccess={folderAccess}
                              playerId={solo}
                              sessionId={session.id}
                              onToggle={(itemId) =>
                                togglePersonal(
                                  "player_access",
                                  "folder_id",
                                  folderPersonal,
                                  setFolderPersonal,
                                  solo,
                                  itemId,
                                )
                              }
                            />
                            <ReleasePersonalGrid
                              title="SCENES"
                              items={relevantPlans.map((p) => ({
                                id: p.id,
                                label: p.title,
                              }))}
                              personal={planPersonal}
                              groupAccess={planAccess}
                              playerId={solo}
                              sessionId={session.id}
                              onToggle={(itemId) =>
                                togglePersonal(
                                  "player_floor_plan_access",
                                  "floor_plan_id",
                                  planPersonal,
                                  setPlanPersonal,
                                  solo,
                                  itemId,
                                )
                              }
                              className="mt-3"
                            />
                            <ReleasePersonalGrid
                              title="LOCKS"
                              items={relevantLocks.map((l) => ({
                                id: l.id,
                                label: l.title,
                              }))}
                              personal={lockPersonal}
                              groupAccess={lockAccess}
                              playerId={solo}
                              sessionId={session.id}
                              onToggle={(itemId) =>
                                togglePersonal(
                                  "player_lock_access",
                                  "lock_id",
                                  lockPersonal,
                                  setLockPersonal,
                                  solo,
                                  itemId,
                                )
                              }
                              className="mt-3"
                            />
                          </>
                        )}
                      </div>
                    )}

                </div>
              )}

              {/* Outside the accordion on purpose. This is how the night
                  ends, and it was unreachable in practice while it sat at
                  the bottom of a long panel behind another button. */}
              <AccusationPanel
                session={session}
                members={members}
                accusations={accusations[session.id] ?? []}
                schemaError={accusationError}
                onMove={(stage) => moveStage(session, stage)}
                onSettle={() => settle(session)}
              />
            </article>
          );
        })}
      </div>

      <p className="typewriter mt-8 text-[10px] leading-relaxed tracking-[0.14em] text-[var(--th-hairline)]">
        RELEASING SOMETHING WRITES TO THE ACCESS TABLE FOR IT. EVERY PLAYER IN
        THAT CASE SEES IT LAND ON THEIR DESK OVER REALTIME — NO REFRESH.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------

type Item = { id: string; label: string };

function ReleaseGroupGrid({
  title,
  items,
  access,
  pending,
  sessionId,
  onToggle,
  emptyText,
  className = "",
}: {
  title: string;
  items: Item[];
  access: Set<string>;
  pending: Set<string>;
  sessionId: string;
  onToggle: (itemId: string, force?: boolean) => void;
  emptyText: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-mute-warm)]">
          {title}
        </p>
        {items.length > 0 && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => items.forEach((i) => onToggle(i.id, true))}
              className="btn btn-go btn-sm"
            >
              ALL
            </button>
            <button
              type="button"
              onClick={() => items.forEach((i) => onToggle(i.id, false))}
              className="btn btn-danger btn-sm"
            >
              NONE
            </button>
          </div>
        )}
      </div>

      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const k = key(sessionId, item.id);
          const granted = access.has(k);
          return (
            <li key={item.id}>
              <label className="flex items-center justify-between gap-3 border border-[var(--th-panel-dark)] px-3 py-2">
                <span className="typewriter min-w-0 flex-1 text-[12px] leading-tight tracking-[0.06em] text-[var(--th-brass-lit)]">
                  {item.label}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={granted}
                  aria-label={`${granted ? "Revoke" : "Release"} ${item.label}`}
                  disabled={pending.has(k)}
                  onClick={() => onToggle(item.id)}
                  className={`h-7 w-14 shrink-0 rounded-full border transition disabled:opacity-50 ${
                    granted
                      ? "border-[var(--th-ok)] bg-[var(--th-ok)]/30"
                      : "border-[var(--th-panel)] bg-black/40"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full transition-transform ${
                      granted
                        ? "translate-x-[1.9rem] bg-[var(--th-ok-lit)]"
                        : "translate-x-1 bg-[var(--th-mute)]"
                    }`}
                  />
                </button>
              </label>
            </li>
          );
        })}
        {items.length === 0 && (
          <li className="typewriter text-[10px] text-[var(--th-mute)]">{emptyText}</li>
        )}
      </ul>
    </div>
  );
}

/**
 * The ending, run from here.
 *
 * The order is the point: ask, then call it in, then — once the last lock is
 * open — settle. Nothing on a player's screen marks anybody right until that
 * final press, so revealing early costs you the reveal but not the ending.
 */
function AccusationPanel({
  session,
  members,
  accusations,
  schemaError,
  onMove,
  onSettle,
}: {
  session: Session;
  members: Player[];
  accusations: Accusation[];
  /** Set when the accusation tables aren't there yet. */
  schemaError: string | null;
  onMove: (stage: AccusationStage) => void;
  onSettle: () => void;
}) {
  // A database still on schema-v6 has no accusation_stage column, so this
  // arrives undefined. Falling back to 'closed' keeps the opening button on
  // screen — pressing it then fails loudly, which is the useful outcome.
  const stage: AccusationStage = session.accusation_stage ?? "closed";
  const answered = new Set(accusations.map((a) => a.player_id));
  const waiting = members.filter((m) => !answered.has(m.id));
  const nameOf = (id: string) =>
    members.find((m) => m.id === id)?.name ?? "Someone";

  const STAGE_COPY: Record<AccusationStage, string> = {
    closed: "NOT ASKED YET",
    open: "WRITING — NOBODY SEES ANYONE ELSE'S",
    revealed: "ON THE TABLE, ALL AT ONCE",
    settled: "CLOSED",
  };

  return (
    <div className="border-t border-[var(--th-panel)] bg-black/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-mute-warm)]">
          THE ACCUSATION
        </p>
        <span
          className={`typewriter border px-2 py-0.5 text-[9px] tracking-[0.14em] ${
            stage === "settled"
              ? "border-[var(--th-ok)]/60 text-[var(--th-ok-lit)]"
              : stage === "closed"
                ? "border-[var(--th-panel)] text-[var(--th-mute)]"
                : "border-[var(--th-thread)]/60 text-[var(--th-err)]"
          }`}
        >
          {STAGE_COPY[stage]}
        </span>
      </div>

      {schemaError && (
        <p className="mt-2 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 font-mono text-[11px] leading-relaxed text-[var(--th-err)]">
          {schemaError}
          <br />
          <span className="typewriter tracking-[0.12em]">
            THE ACCUSATION ARRIVED IN SCHEMA-V7.SQL — RUN IT IN THE SUPABASE
            SQL EDITOR, THEN RELOAD THIS PAGE.
          </span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {stage === "closed" && (
          <button
            type="button"
            onClick={() => onMove("open")}
            className="btn btn-danger btn-sm"
          >
            ASK THE ROOM
          </button>
        )}

        {stage === "open" && (
          <>
            <button
              type="button"
              onClick={() => onMove("revealed")}
              disabled={accusations.length === 0}
              className="btn btn-danger btn-sm"
            >
              CALL IT IN
            </button>
            <button
              type="button"
              onClick={() => onMove("closed")}
              className="btn btn-ghost btn-sm"
            >
              CALL IT OFF
            </button>
          </>
        )}

        {stage === "revealed" && (
          <>
            <button
              type="button"
              onClick={onSettle}
              className="btn btn-go btn-sm"
            >
              SETTLE THE CASE
            </button>
            <button
              type="button"
              onClick={() => onMove("open")}
              className="btn btn-ghost btn-sm"
            >
              REOPEN FOR AMENDMENTS
            </button>
          </>
        )}

        {stage === "settled" && (
          <button
            type="button"
            onClick={() => onMove("revealed")}
            className="btn btn-ghost btn-sm"
          >
            UNSETTLE
          </button>
        )}
      </div>

      {stage === "open" && (
        <p className="typewriter mt-3 text-[9px] leading-relaxed tracking-[0.12em] text-[var(--th-hairline)]">
          {waiting.length === 0
            ? members.length === 0
              ? "NOBODY IS ON THIS CASE YET."
              : "EVERYONE HAS ANSWERED. CALL IT IN WHEN YOU'RE READY."
            : `STILL WRITING — ${waiting
                .map((m) => m.name.toUpperCase())
                .join(", ")}`}
        </p>
      )}

      {stage === "revealed" && (
        <p className="typewriter mt-3 text-[9px] leading-relaxed tracking-[0.12em] text-[var(--th-hairline)]">
          NOTHING ON THEIR SCREENS SAYS WHO IS RIGHT. OPEN THE LAST LOCK
          FIRST, THEN SETTLE.
        </p>
      )}

      {accusations.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {accusations.map((a) => (
            <li key={a.id} className="border border-[var(--th-panel-dark)] px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="typewriter text-[11px] tracking-[0.08em] text-[var(--th-text-bright)]">
                  {nameOf(a.player_id)}
                </span>
                <span
                  className={`typewriter text-[11px] tracking-[0.06em] ${
                    a.was_correct === true
                      ? "text-[var(--th-ok-lit)]"
                      : a.was_correct === false
                        ? "text-[var(--th-err)]"
                        : "text-[var(--th-brass-lit)]"
                  }`}
                >
                  {a.suspect_name}
                  {a.was_correct === true ? " ✓" : ""}
                </span>
              </div>
              <p className="dossier-body mt-1 text-[10px] text-[var(--th-mute-warm)]">
                {a.reason}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReleasePersonalGrid({
  title,
  items,
  personal,
  groupAccess,
  playerId,
  sessionId,
  onToggle,
  className = "",
}: {
  title: string;
  items: Item[];
  personal: Set<string>;
  groupAccess: Set<string>;
  playerId: string;
  sessionId: string;
  onToggle: (itemId: string) => void;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <div className={className}>
      <p className="typewriter text-[9px] tracking-[0.18em] text-[var(--th-mute)]">
        {title}
      </p>
      <ul className="mt-1 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const solo = personal.has(key(playerId, item.id));
          const group = groupAccess.has(key(sessionId, item.id));
          return (
            <li key={item.id}>
              <label
                className={`flex items-center justify-between gap-3 border px-3 py-2 ${
                  group ? "border-[var(--th-rule-dark)] opacity-45" : "border-[var(--th-panel-dark)]"
                }`}
              >
                <span className="typewriter min-w-0 flex-1 text-[12px] leading-tight tracking-[0.06em] text-[var(--th-brass-lit)]">
                  {item.label}
                  {group && (
                    <span className="block text-[8px] tracking-[0.14em] text-[var(--th-hairline)]">
                      ALREADY WITH THE GROUP
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={solo}
                  aria-label={`${solo ? "Revoke" : "Give"} ${item.label} to this player only`}
                  onClick={() => onToggle(item.id)}
                  className={`h-7 w-14 shrink-0 rounded-full border transition ${
                    solo
                      ? "border-[var(--th-brass-lit)] bg-[var(--th-brass)]/40"
                      : "border-[var(--th-panel)] bg-black/40"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full transition-transform ${
                      solo
                        ? "translate-x-[1.9rem] bg-[var(--th-lit-cream)]"
                        : "translate-x-1 bg-[var(--th-mute)]"
                    }`}
                  />
                </button>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
