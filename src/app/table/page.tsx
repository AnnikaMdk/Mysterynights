"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import DeskFolder from "@/components/DeskFolder";
import DeskFloorPlan from "@/components/DeskFloorPlan";
import DeskLock from "@/components/DeskLock";
import DeskAccusation from "@/components/DeskAccusation";
import DeskNotepad from "@/components/DeskNotepad";
import DeskReady from "@/components/DeskReady";
import type {
  Accusation,
  AccusationStage,
  Folder,
  FloorPlan,
  LockPublic,
  Player,
} from "@/lib/types";

type DeskItem =
  | { kind: "folder"; sortOrder: number; data: Folder }
  | { kind: "floorplan"; sortOrder: number; data: FloorPlan }
  | { kind: "lock"; sortOrder: number; data: LockPublic };

export default function TablePage() {
  const { settings } = useSettings();
  const { player, session, isAdmin, loading: sessionLoading } = useSession();

  const [items, setItems] = useState<DeskItem[]>([]);
  const [solvedLocks, setSolvedLocks] = useState<Set<string>>(new Set());
  const [stage, setStage] = useState<AccusationStage>("closed");
  const [filed, setFiled] = useState(false);
  const [waitingOn, setWaitingOn] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [justArrived, setJustArrived] = useState<Set<string>>(new Set());
  const seenRef = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);

  /**
   * Anything on the desk reaches it two ways: released to the whole case, or
   * handed to this player alone. Either is enough, so each object type is a
   * union of its two grant tables, and the desk is those two lists merged.
   */
  const loadDesk = useCallback(async (sessionId: string, playerId: string) => {
    const [
      folderGroup,
      folderPersonal,
      planGroup,
      planPersonal,
      lockGroup,
      lockPersonal,
      lockProgress,
    ] = await Promise.all([
        supabase
          .from("session_access")
          .select("folder:folders(*)")
          .eq("session_id", sessionId),
        supabase
          .from("player_access")
          .select("folder:folders(*)")
          .eq("player_id", playerId),
        supabase
          .from("session_floor_plan_access")
          .select("floor_plan:floor_plans(*)")
          .eq("session_id", sessionId),
        supabase
          .from("player_floor_plan_access")
          .select("floor_plan:floor_plans(*)")
          .eq("player_id", playerId),
        supabase
          .from("session_lock_access")
          .select("lock:locks_public(*)")
          .eq("session_id", sessionId),
        supabase
          .from("player_lock_access")
          .select("lock:locks_public(*)")
          .eq("player_id", playerId),
        supabase
          .from("player_lock_progress")
          .select("lock_id, solved")
          .eq("player_id", playerId),
      ]);

    const failure =
      folderGroup.error ??
      folderPersonal.error ??
      planGroup.error ??
      planPersonal.error ??
      lockGroup.error ??
      lockPersonal.error;
    if (failure) {
      setError(failure.message);
      setLoading(false);
      return;
    }

    const folderRows = [
      ...(folderGroup.data ?? []),
      ...(folderPersonal.data ?? []),
    ] as unknown as { folder: Folder | null }[];
    const uniqueFolders = new Map<string, Folder>();
    for (const r of folderRows) if (r.folder) uniqueFolders.set(r.folder.id, r.folder);

    const planRows = [
      ...(planGroup.data ?? []),
      ...(planPersonal.data ?? []),
    ] as unknown as { floor_plan: FloorPlan | null }[];
    const uniquePlans = new Map<string, FloorPlan>();
    for (const r of planRows) if (r.floor_plan) uniquePlans.set(r.floor_plan.id, r.floor_plan);

    const lockRows = [
      ...(lockGroup.data ?? []),
      ...(lockPersonal.data ?? []),
    ] as unknown as { lock: LockPublic | null }[];
    const uniqueLocks = new Map<string, LockPublic>();
    for (const r of lockRows) if (r.lock) uniqueLocks.set(r.lock.id, r.lock);

    setSolvedLocks(
      new Set(
        ((lockProgress.data ?? []) as { lock_id: string; solved: boolean }[])
          .filter((r) => r.solved)
          .map((r) => r.lock_id),
      ),
    );

    const next: DeskItem[] = [
      ...[...uniqueFolders.values()].map(
        (data): DeskItem => ({ kind: "folder", sortOrder: data.sort_order, data }),
      ),
      ...[...uniquePlans.values()].map(
        (data): DeskItem => ({ kind: "floorplan", sortOrder: data.sort_order, data }),
      ),
      ...[...uniqueLocks.values()].map(
        (data): DeskItem => ({ kind: "lock", sortOrder: data.sort_order, data }),
      ),
    ].sort((a, b) => a.sortOrder - b.sortOrder);

    // Anything that wasn't here a moment ago gets the arrival animation.
    if (!firstLoad.current) {
      const fresh = next
        .filter((i) => !seenRef.current.has(i.data.id))
        .map((i) => i.data.id);
      if (fresh.length) setJustArrived((prev) => new Set([...prev, ...fresh]));
    }
    firstLoad.current = false;
    seenRef.current = new Set(next.map((i) => i.data.id));

    setItems(next);
    setLoading(false);
  }, []);

  /**
   * How far through the ending this case is. Separate from the desk loader
   * because it turns over on a different clock — the manager moves the stage
   * by hand, and everyone's answers land while the desk itself is unchanged.
   */
  const loadAccusation = useCallback(
    async (sessionId: string, playerId: string) => {
      const [sessionRes, accusationRes, memberRes] = await Promise.all([
        supabase
          .from("sessions")
          .select("accusation_stage")
          .eq("id", sessionId)
          .maybeSingle(),
        // Before the reveal this comes back holding only our own row, which
        // is exactly what "have I answered yet" needs.
        supabase
          .from("accusations")
          .select("player_id")
          .eq("session_id", sessionId),
        // Who is on the case *now*. session_members keeps a row behind when
        // somebody is moved off, and waiting on them would never end.
        supabase
          .from("players")
          .select("id, name")
          .eq("current_session_id", sessionId),
      ]);

      const nextStage = ((
        sessionRes.data as { accusation_stage: AccusationStage } | null
      )?.accusation_stage ?? "closed") as AccusationStage;

      const answered = new Set(
        ((accusationRes.data ?? []) as Pick<Accusation, "player_id">[]).map(
          (a) => a.player_id,
        ),
      );
      const members = (memberRes.data ?? []) as Pick<Player, "id" | "name">[];

      setStage(nextStage);
      setFiled(answered.has(playerId));
      setWaitingOn(
        members.filter((m) => !answered.has(m.id)).map((m) => m.name),
      );
    },
    [],
  );

  useEffect(() => {
    if (!session || !player) return;

    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDesk(session.id, player.id);
    loadAccusation(session.id, player.id);

    // Refetch on any grant change rather than patching state by hand — four
    // sources feeding one list makes incremental updates easy to get wrong.
    const channel = supabase
      .channel(`desk:${session.id}:${player.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_access",
          filter: `session_id=eq.${session.id}`,
        },
        () => loadDesk(session.id, player.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "player_access",
          filter: `player_id=eq.${player.id}`,
        },
        () => loadDesk(session.id, player.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_floor_plan_access",
          filter: `session_id=eq.${session.id}`,
        },
        () => loadDesk(session.id, player.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "player_floor_plan_access",
          filter: `player_id=eq.${player.id}`,
        },
        () => loadDesk(session.id, player.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_lock_access",
          filter: `session_id=eq.${session.id}`,
        },
        () => loadDesk(session.id, player.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "player_lock_access",
          filter: `player_id=eq.${player.id}`,
        },
        () => loadDesk(session.id, player.id),
      )
      // The ending. The stage moving is what puts the call on the desk and
      // what takes it off again; the answers arriving is what turns "still
      // writing" into a shorter list.
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${session.id}`,
        },
        () => loadAccusation(session.id, player.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "accusations",
          filter: `session_id=eq.${session.id}`,
        },
        () => loadAccusation(session.id, player.id),
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, player, loadDesk, loadAccusation]);

  const busy = sessionLoading || (loading && !!session);

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <Notebook showStud={false} />
      <StoryBeats />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 pr-16 sm:px-6 sm:py-14 sm:pr-20">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#8a6a2e]/30 pb-4">
          <div>
            <p className="typewriter text-[10px] tracking-[0.32em] text-[#8a7b60]">
              THE TABLE{session ? ` · ${session.name.toUpperCase()}` : ""}
            </p>
            <h1 className="typewriter mt-1 text-xl leading-tight tracking-[0.14em] text-[#e8dcc4] sm:text-3xl sm:tracking-[0.16em]">
              {player ? `EVENING, ${player.name.toUpperCase()}` : "…"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="flex items-center gap-2 font-mono text-[10px] text-[#8a7b60]">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  live ? "animate-pulse bg-[#5f8a3a]" : "bg-[#7d1f16]"
                }`}
              />
              {live ? "LIVE" : "OFFLINE"}
            </span>
            {isAdmin && (
              <Link
                href="/manager"
                className="btn btn-danger btn-sm"
              >
                CONTROL ROOM
              </Link>
            )}
            <Link
              href="/pinboard"
              className="btn btn-primary"
            >
              PINBOARD ›
            </Link>
          </div>
        </header>

        {error && (
          <p className="mt-8 font-mono text-xs text-[#b4231a]">
            {error} — have you run every file in supabase/, in order?
          </p>
        )}

        {!busy && (
          <DeskAccusation stage={stage} filed={filed} waitingOn={waitingOn} />
        )}

        {busy ? (
          <p className="typewriter mt-24 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
            SEARCHING THE DRAWER…
          </p>
        ) : items.length === 0 ? (
          <div className="mt-20 flex flex-col items-center text-center">
            <div className="paper grain animate-[riseIn_.6s_ease-out] w-full max-w-md rotate-[-1deg] p-7 shadow-[0_20px_50px_rgba(0,0,0,.8)] sm:p-8">
              <div className="relative z-10">
                <p className="typewriter text-[10px] tracking-[0.26em] text-[#6b5836]">
                  NOTE, LEFT ON THE DESK
                </p>
                <p className="dossier-body mt-4">
                  {
                    "Nothing has been released to you yet.\n\nThe table stays as it is until the manager opens a\ndrawer. When they do, it will appear here — you\nwon't need to do anything."
                  }
                </p>
                <p className="typewriter mt-6 text-[10px] tracking-[0.2em] text-[#7d1f16]">
                  — THE HOUSE
                </p>
              </div>
            </div>

            {/* The one thing on this desk that doesn't wait on the manager. */}
            <div className="mt-16">
              <DeskNotepad index={0} />
            </div>
          </div>
        ) : (
          <div className="mt-12 flex flex-wrap items-start justify-center gap-x-8 gap-y-14 sm:mt-14 sm:justify-start sm:gap-x-10 sm:gap-y-16">
            {items.map((item, i) =>
              item.kind === "folder" ? (
                <DeskFolder
                  key={item.data.id}
                  folder={item.data}
                  index={i}
                  isNew={justArrived.has(item.data.id)}
                />
              ) : item.kind === "floorplan" ? (
                <DeskFloorPlan
                  key={item.data.id}
                  plan={item.data}
                  index={i}
                  isNew={justArrived.has(item.data.id)}
                />
              ) : (
                <DeskLock
                  key={item.data.id}
                  lock={item.data}
                  index={i}
                  isNew={justArrived.has(item.data.id)}
                  solved={solvedLocks.has(item.data.id)}
                />
              ),
            )}

            {/* Always on the desk, released or not — it's yours, not theirs. */}
            <DeskNotepad index={items.length} />
          </div>
        )}

        {/* Only ever shown on a case that runs itself. This is the thing that
            moves it along, in place of a manager reaching for a switch. */}
        {!busy && <DeskReady />}
      </div>
    </main>
  );
}
