"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import { useTheme } from "@/components/ThemeProvider";
import TempleDesk from "@/components/desk/TempleDesk";
import StationDesk from "@/components/desk/StationDesk";
import NoirDesk from "@/components/desk/NoirDesk";
import WaitingRoom from "@/components/desk/WaitingRoom";
import CyberDesk from "@/components/desk/CyberDesk";
import HouseRules from "@/components/desk/HouseRules";
import { BEATS_READ_EVENT, countUnread } from "@/lib/beats";
import { useCaseSettings } from "@/lib/caseSettings";
import type {
  Accusation,
  AccusationStage,
  DeskItem,
  DevicePublic,
  Folder,
  FloorPlan,
  LockPublic,
  Place,
  Player,
} from "@/lib/types";
import { useScreenLoading } from "@/lib/screenReady";

/**
 * The desk, or one place on the map.
 *
 * Both are the same screen: what has been released, filtered by where it
 * is. With `placeId` null it is the desk, and shows everything that is not in
 * a place. With a place, it shows only what is in that place. A case with no
 * places has no map, and its desk shows everything, as it always did.
 */
export default function DeskScreen({ placeId }: { placeId: string | null }) {
  const { settings } = useSettings();
  const { theme } = useTheme();
  const { player, session, isAdmin, loading: sessionLoading } = useSession();

  const { on } = useCaseSettings();
  // With the map switched off, places are ignored and everything is on the desk.
  const mapOn = on("map");
  const [allItems, setItems] = useState<DeskItem[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [placesLoaded, setPlacesLoaded] = useState(false);
  /** Slides that have reached this case. A place can close after one. */
  const [fired, setFired] = useState<Set<string>>(new Set());
  /**
   * Slides this room has had that this player has not read.
   *
   * The desk holds everything back while this is above zero: the files for
   * an arc are not meant to be readable before the arc is. It is counted
   * here rather than inside the deck because the desk is what has to know,
   * and both read the same localStorage key through @/lib/beats.
   */
  const [briefingUnread, setBriefingUnread] = useState(0);
  const [solvedLocks, setSolvedLocks] = useState<Set<string>>(new Set());
  const [openedDevices, setOpenedDevices] = useState<Set<string>>(new Set());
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
      deviceGroup,
      deviceProgress,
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
        // Devices are released to the whole case only; there is no personal
        // grant for them. devices_public, never devices: the password column
        // is not the desk's business.
        supabase
          .from("session_device_access")
          .select("device:devices_public(*)")
          .eq("session_id", sessionId),
        supabase
          .from("player_device_progress")
          .select("device_id, unlocked")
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

    // A database without schema-v25 has no device tables at all. That is a
    // case with no devices, not a broken desk, so its error is not fatal.
    const deviceRows = (deviceGroup.error ? [] : deviceGroup.data ?? []) as unknown as {
      device: DevicePublic | null;
    }[];
    const uniqueDevices = new Map<string, DevicePublic>();
    for (const r of deviceRows) if (r.device) uniqueDevices.set(r.device.id, r.device);

    setOpenedDevices(
      new Set(
        ((deviceProgress.error ? [] : deviceProgress.data ?? []) as {
          device_id: string;
          unlocked: boolean;
        }[])
          .filter((r) => r.unlocked)
          .map((r) => r.device_id),
      ),
    );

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
      ...[...uniqueDevices.values()].map(
        (data): DeskItem => ({ kind: "device", sortOrder: data.sort_order, data }),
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
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_device_access",
          filter: `session_id=eq.${session.id}`,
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

  // The case's places. They change only when the game manager edits the
  // map, so they are read once rather than kept live.
  useEffect(() => {
    const storylineId = session?.storyline_id;
    if (!storylineId) return;
    let alive = true;
    void supabase
      .from("places")
      .select("*")
      .eq("storyline_id", storylineId)
      .order("sort_order")
      .then(({ data, error: placeError }) => {
        // No schema-v59 on this database: no map, and nothing is in a place.
        if (!alive) return;
        if (!placeError) setPlaces((data ?? []) as Place[]);
        setPlacesLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [session?.storyline_id]);

  const place = placeId ? (places.find((p) => p.id === placeId) ?? null) : null;
  const placeClosed = !!place?.closes_after_beat_id && fired.has(place.closes_after_beat_id);
  const placeIds = new Set(places.map((p) => p.id));
  // Something put in a place that has since been deleted belongs on the desk.
  // Until the places have loaded, trust the item: otherwise everything in a
  // place flashes onto the desk for a moment first.
  const whereIs = (i: DeskItem) =>
    mapOn && i.data.place_id && (!placesLoaded || placeIds.has(i.data.place_id))
      ? i.data.place_id
      : null;
  const items = allItems.filter((i) => whereIs(i) === placeId);

  // The interview rooms and the request desk are on the desk unless a place
  // has been given them, and then they are only there.
  const showInterviews =
    on("interviews") &&
    (place ? place.has_interviews : !(mapOn && places.some((p) => p.has_interviews)));
  const showRequests =
    on("requests") &&
    (place ? place.has_requests : !(mapOn && places.some((p) => p.has_requests)));

  const busy = sessionLoading || (loading && !!session);
  // Modern India's train waits for this before it shows the desk.
  useScreenLoading(busy);

  /**
   * Everything above this line is the desk's data: what has been released,
   * what has been solved, who still owes an accusation, and the Realtime
   * subscriptions that keep all three current. None of it differs between
   * the two worlds, so none of it lives in either of them.
   *
   * What differs is the furniture. The 1947 case gets manila folders on
   * wood; the CIA case gets a terminal. Both take the same props, so a third
   * world would be one more component and one more branch here.
   */
  useEffect(() => {
    const sid = session?.id;
    const pid = player?.id;
    if (!sid || !pid) return;

    let alive = true;
    const recount = async () => {
      const { data } = await supabase
        .from("session_beats")
        .select("beat_id")
        .eq("session_id", sid);
      if (!alive) return;
      const ids = (data ?? []).map((r) => r.beat_id as string);
      setFired(new Set(ids));
      setBriefingUnread(countUnread(ids, pid));
    };
    void recount();

    // A slide read in the deck, and a slide landing for the room.
    window.addEventListener(BEATS_READ_EVENT, recount);
    const channel = supabase
      .channel(`desk-beats:${sid}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "session_beats",
          filter: `session_id=eq.${sid}`,
        },
        () => void recount(),
      )
      .subscribe();

    return () => {
      alive = false;
      window.removeEventListener(BEATS_READ_EVENT, recount);
      supabase.removeChannel(channel);
    };
  }, [session?.id, player?.id]);

  const deskProps = {
    player,
    session,
    items,
    solvedLocks,
    openedDevices,
    justArrived,
    briefingUnread,
    stage,
    filed,
    waitingOn,
    live,
    busy,
    error,
    isAdmin,
    grain: settings.grain,
    place,
    hasMap: mapOn && places.length > 0,
    showEvidence: on("evidence"),
    showStandings: on("standings"),
    showInterviews,
    showRequests,
  };

  // Before it begins, and while it is held, the desk is the wrong screen —
  // there is nothing on it to do and the story is somewhere else. Both states
  // land on the same waiting room, which knows the difference.
  if (session && (session.status === "waiting" || session.status === "paused")) {
    return <WaitingRoom session={session} />;
  }

  // The story has moved on and this place is shut. What the team put in the
  // bag before it closed is still in the bag.
  if (placeClosed && place) {
    return (
      <main className="grid min-h-screen place-items-center bg-[var(--th-night)] px-4 text-center text-[var(--th-text)]">
        <div className="max-w-md font-mono">
          <p className="text-[12px] tracking-[0.18em] text-[var(--th-text-dim)]">CLOSED</p>
          <h1 className="mt-2 text-2xl font-bold tracking-[0.1em] text-[var(--th-text-bright)]">
            {place.title.toUpperCase()}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--th-text-dim)]">
            This place is closed, and you cannot go back there.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/map" className="rounded border border-[var(--th-accent)] px-4 py-2 text-[13px] font-bold tracking-wider text-[var(--th-accent)] hover:bg-[var(--th-accent)] hover:text-[var(--th-night)]">
              THE MAP ›
            </Link>
            <Link href="/table" className="rounded border border-[var(--th-line)] px-4 py-2 text-[13px] font-bold tracking-wider text-[var(--th-text-dim)] hover:text-[var(--th-text)]">
              ‹ YOUR DESK
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      {/* The house rules, read once before the terminal is any use. */}
      {player && session && (
        <HouseRules playerId={player.id} sessionId={session.id} />
      )}
      {theme === "cyber_cia" ? (
        <CyberDesk {...deskProps} />
      ) : theme === "bazaar" ? (
        <StationDesk {...deskProps} />
      ) : theme === "pichwai" ? (
        <TempleDesk {...deskProps} />
      ) : (
        <NoirDesk {...deskProps} />
      )}
    </>
  );
}
