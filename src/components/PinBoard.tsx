"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import PinEditor from "./PinEditor";
import EvidenceDrawer from "./EvidenceDrawer";
import type {
  Evidence,
  Pin,
  PinConnection,
  Player,
  Session,
} from "@/lib/types";

const PIN_W = 184;

/** Movement under this many px counts as a tap, not a drag. */
const TAP_SLOP = 6;

const MIN_SCALE = 0.3;
const MAX_SCALE = 2.4;

/** Where the pushpin head sits, so threads anchor there. */
const anchorOf = (p: Pin) => ({ x: p.x + PIN_W / 2, y: p.y + 14 });

type View = { x: number; y: number; scale: number };

export default function PinBoard({
  player,
  session,
  userId,
  readOnly = false,
}: {
  player: Player;
  session: Session;
  userId: string;
  readOnly?: boolean;
}) {
  const [pins, setPins] = useState<Pin[]>([]);
  const [connections, setConnections] = useState<PinConnection[]>([]);
  const [members, setMembers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  /** Everyone with this board open right now, and what they're holding. */
  const [viewers, setViewers] = useState<
    { id: string; name: string; holding: string | null }[]
  >([]);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const [connectMode, setConnectMode] = useState(false);
  const [threadFrom, setThreadFrom] = useState<string | null>(null);
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // The board is unbounded; this is the window onto it.
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });

  const viewportRef = useRef<HTMLDivElement>(null);

  /** Tell the others which pin is under our hand, if any. */
  function announce(holding: string | null) {
    channelRef.current?.track({
      id: player.id,
      name: player.name,
      holding,
    });
  }

  const dragRef = useRef<{
    id: string;
    dx: number;
    dy: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const panRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  // ---- coordinate helpers ----------------------------------------------

  // Plain functions, not useCallback: they close over the current `view`,
  // which is rebuilt every render anyway. Mirroring it into a ref would mean
  // writing that ref during render, which React forbids.
  function toBoard(clientX: number, clientY: number) {
    const rect = viewportRef.current!.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.x) / view.scale,
      y: (clientY - rect.top - view.y) / view.scale,
    };
  }

  /** Middle of the window, in board coordinates. */
  function viewCentre() {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (rect.width / 2 - view.x) / view.scale,
      y: (rect.height / 2 - view.y) / view.scale,
    };
  }

  // ---- load -------------------------------------------------------------

  useEffect(() => {
    (async () => {
      const [pinsRes, connRes, memberRes] = await Promise.all([
        supabase.from("pins").select("*").eq("session_id", session.id).order("created_at"),
        supabase.from("pin_connections").select("*").eq("session_id", session.id),
        supabase
          .from("session_members")
          .select("player:players(*)")
          .eq("session_id", session.id),
      ]);

      if (pinsRes.error || connRes.error) {
        setError((pinsRes.error ?? connRes.error)!.message);
        setLoading(false);
        return;
      }

      setPins((pinsRes.data ?? []) as Pin[]);
      setConnections((connRes.data ?? []) as PinConnection[]);
      setMembers(
        ((memberRes.data ?? []) as unknown as { player: Player | null }[])
          .map((r) => r.player)
          .filter((p): p is Player => Boolean(p)),
      );
      setLoading(false);
    })();
  }, [session.id]);

  // ---- everyone sees the same board ------------------------------------

  useEffect(() => {
    const channel = supabase
      .channel(`board:${session.id}`, {
        config: { presence: { key: player.id } },
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pins",
          filter: `session_id=eq.${session.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as Pin;
            setPins((prev) =>
              prev.some((p) => p.id === row.id) ? prev : [...prev, row],
            );
          }
          if (payload.eventType === "UPDATE") {
            const row = payload.new as Pin;
            setPins((prev) =>
              prev.map((p) =>
                // Don't yank a pin out from under the person dragging it.
                p.id === row.id && dragRef.current?.id !== row.id ? row : p,
              ),
            );
          }
          if (payload.eventType === "DELETE") {
            const gone = (payload.old as { id?: string }).id;
            if (gone) setPins((prev) => prev.filter((p) => p.id !== gone));
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pin_connections",
          filter: `session_id=eq.${session.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as PinConnection;
            setConnections((prev) =>
              prev.some((c) => c.id === row.id) ? prev : [...prev, row],
            );
          }
          if (payload.eventType === "DELETE") {
            const gone = (payload.old as { id?: string }).id;
            if (gone) setConnections((prev) => prev.filter((c) => c.id !== gone));
          }
        },
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{
          id: string;
          name: string;
          holding: string | null;
        }>();
        // One entry per person, even if they have two tabs open.
        setViewers(
          Object.values(state)
            .map((entries) => entries[entries.length - 1])
            .filter(Boolean)
            .map((e) => ({ id: e.id, name: e.name, holding: e.holding })),
        );
      })
      .subscribe((status) => {
        const ready = status === "SUBSCRIBED";
        setLive(ready);
        if (ready) {
          channel.track({ id: player.id, name: player.name, holding: null });
        }
      });

    channelRef.current = channel;

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [session.id, player.id, player.name]);

  // ---- pins -------------------------------------------------------------

  async function addNote() {
    const c = viewCentre();
    const { data, error } = await supabase
      .from("pins")
      .insert({
        session_id: session.id,
        created_by: player.id,
        // Legacy column from when a board belonged to one player. Still NOT
        // NULL, so keep it in step with created_by.
        player_id: player.id,
        x: Math.round(c.x - PIN_W / 2),
        y: Math.round(c.y - 60),
        kind: "note",
        label: "Untitled note",
        body: "",
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not add the pin.");
      return;
    }
    setPins((prev) => [...prev, data as Pin]);
    setEditingId((data as Pin).id);
  }

  async function pinEvidence(item: Evidence) {
    const c = viewCentre();
    const { data, error } = await supabase
      .from("pins")
      .insert({
        session_id: session.id,
        created_by: player.id,
        player_id: player.id,
        evidence_id: item.id,
        x: Math.round(c.x - PIN_W / 2 + (Math.random() * 120 - 60)),
        y: Math.round(c.y - 60 + (Math.random() * 90 - 45)),
        kind: item.kind,
        label: item.title,
        body: item.body,
        image_url: item.image_url,
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not pin that.");
      return;
    }
    setPins((prev) => [...prev, data as Pin]);
    setDrawerOpen(false);
  }

  async function removePin(id: string) {
    setPins((prev) => prev.filter((p) => p.id !== id));
    setConnections((prev) =>
      prev.filter((c) => c.pin_a_id !== id && c.pin_b_id !== id),
    );
    if (threadFrom === id) setThreadFrom(null);
    setEditingId(null);
    const { error } = await supabase.from("pins").delete().eq("id", id);
    if (error) setError(error.message);
  }

  async function savePin(id: string, patch: Partial<Pin>) {
    setPins((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setEditingId(null);
    const { error } = await supabase.from("pins").update(patch).eq("id", id);
    if (error) setError(error.message);
  }

  const persistPosition = useCallback(async (id: string, x: number, y: number) => {
    const { error } = await supabase.from("pins").update({ x, y }).eq("id", id);
    if (error) setError(error.message);
  }, []);

  // ---- dragging a pin ---------------------------------------------------

  function onPinPointerDown(e: React.PointerEvent, pin: Pin) {
    if (readOnly) return;

    // Always claim the pointer, whatever we're about to do with it. Bailing
    // out early here let the event reach the viewport, which captured the
    // pointer for panning — and a captured pointer sends its pointerup to the
    // viewport instead of the pin, so tying a thread never registered.
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);

    // Tying threads needs the tap, not the drag bookkeeping.
    if (connectMode) return;

    const board = toBoard(e.clientX, e.clientY);
    dragRef.current = {
      id: pin.id,
      dx: board.x - pin.x,
      dy: board.y - pin.y,
      x: pin.x,
      y: pin.y,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    announce(pin.id);
  }

  function onPinPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;

    if (
      Math.abs(e.clientX - drag.startX) > TAP_SLOP ||
      Math.abs(e.clientY - drag.startY) > TAP_SLOP
    ) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    // No clamping — the board has no edges.
    const board = toBoard(e.clientX, e.clientY);
    const x = board.x - drag.dx;
    const y = board.y - drag.dy;

    drag.x = x;
    drag.y = y;
    setPins((prev) => prev.map((p) => (p.id === drag.id ? { ...p, x, y } : p)));
  }

  function onPinPointerUp(e: React.PointerEvent, pin: Pin) {
    const drag = dragRef.current;
    dragRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    announce(null);

    if (connectMode) {
      handleConnect(pin);
      return;
    }
    if (readOnly || !drag) return;

    if (!drag.moved) {
      setEditingId(pin.id);
      return;
    }
    persistPosition(drag.id, Math.round(drag.x), Math.round(drag.y));
  }

  /** Gesture taken away mid-flight — drop the drag without saving anything. */
  function onPinPointerCancel(e: React.PointerEvent) {
    dragRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    announce(null);
  }

  // ---- panning the board ------------------------------------------------

  function onViewportPointerDown(e: React.PointerEvent) {
    if (dragRef.current) return;
    panRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: view.x,
      originY: view.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }

  function onViewportPointerMove(e: React.PointerEvent) {
    onPinPointerMove(e);

    const pan = panRef.current;
    if (!pan) return;
    setView((v) => ({
      ...v,
      x: pan.originX + (e.clientX - pan.startX),
      y: pan.originY + (e.clientY - pan.startY),
    }));
  }

  function onViewportPointerUp(e: React.PointerEvent) {
    panRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  }

  /** Zoom about the middle of the window, so it doesn't drift. */
  const zoomBy = useCallback((factor: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    setView((v) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const bx = (cx - v.x) / v.scale;
      const by = (cy - v.y) / v.scale;
      return { scale: next, x: cx - bx * next, y: cy - by * next };
    });
  }, []);

  /** Bring everything back into view — the way out of empty space. */
  const recentre = useCallback(() => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (pins.length === 0) {
      setView({ x: rect.width / 2, y: rect.height / 2, scale: 1 });
      return;
    }

    const minX = Math.min(...pins.map((p) => p.x));
    const maxX = Math.max(...pins.map((p) => p.x + PIN_W));
    const minY = Math.min(...pins.map((p) => p.y));
    const maxY = Math.max(...pins.map((p) => p.y + 200));

    const pad = 80;
    const scale = Math.min(
      MAX_SCALE,
      Math.max(
        MIN_SCALE,
        Math.min(
          rect.width / (maxX - minX + pad * 2),
          rect.height / (maxY - minY + pad * 2),
        ),
      ),
    );

    setView({
      scale,
      x: rect.width / 2 - ((minX + maxX) / 2) * scale,
      y: rect.height / 2 - ((minY + maxY) / 2) * scale,
    });
  }, [pins]);

  // Start centred rather than in the top-left corner of nowhere.
  const centredOnce = useRef(false);
  useEffect(() => {
    if (loading || centredOnce.current) return;
    centredOnce.current = true;
    recentre();
  }, [loading, recentre]);

  function onWheel(e: React.WheelEvent) {
    if (e.ctrlKey) {
      zoomBy(e.deltaY < 0 ? 1.1 : 0.9);
      return;
    }
    setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
  }

  // ---- threads ----------------------------------------------------------

  async function handleConnect(pin: Pin) {
    if (!threadFrom) {
      setThreadFrom(pin.id);
      return;
    }
    if (threadFrom === pin.id) {
      setThreadFrom(null);
      return;
    }

    const a = threadFrom;
    const b = pin.id;
    setThreadFrom(null);

    const exists = connections.some(
      (c) =>
        (c.pin_a_id === a && c.pin_b_id === b) ||
        (c.pin_a_id === b && c.pin_b_id === a),
    );
    if (exists) return;

    const { data, error } = await supabase
      .from("pin_connections")
      .insert({
        session_id: session.id,
        created_by: player.id,
        player_id: player.id,
        pin_a_id: a,
        pin_b_id: b,
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not tie the thread.");
      return;
    }
    setConnections((prev) => [...prev, data as PinConnection]);
  }

  async function cutThread(id: string) {
    setActiveThread(null);
    setConnections((prev) => prev.filter((c) => c.id !== id));
    const { error } = await supabase.from("pin_connections").delete().eq("id", id);
    if (error) setError(error.message);
  }

  // ---- render -----------------------------------------------------------

  const byId = useMemo(() => new Map(pins.map((p) => [p.id, p])), [pins]);
  const nameOf = useMemo(() => {
    const m = new Map(members.map((p) => [p.id, p.name]));
    return (id: string | null) => (id ? (m.get(id) ?? null) : null);
  }, [members]);

  const editing = pins.find((p) => p.id === editingId) ?? null;

  /** Pin id -> the name of whoever else has hold of it right now. */
  const heldBy = useMemo(() => {
    const m = new Map<string, string>();
    for (const v of viewers) {
      if (v.holding && v.id !== player.id) m.set(v.holding, v.name);
    }
    return m;
  }, [viewers, player.id]);

  const others = viewers.filter((v) => v.id !== player.id);
  const pinnedEvidenceIds = new Set(
    pins.map((p) => p.evidence_id).filter((id): id is string => Boolean(id)),
  );

  // The SVG has to cover wherever the pins have wandered to.
  const svgBox = useMemo(() => {
    if (pins.length === 0) return { x: -1000, y: -1000, w: 2000, h: 2000 };
    const pad = 1200;
    const minX = Math.min(...pins.map((p) => p.x)) - pad;
    const minY = Math.min(...pins.map((p) => p.y)) - pad;
    const maxX = Math.max(...pins.map((p) => p.x + PIN_W)) + pad;
    const maxY = Math.max(...pins.map((p) => p.y + 240)) + pad;
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }, [pins]);

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="relative z-30 flex flex-wrap items-center gap-2 border-b border-[#8a6a2e]/30 bg-[#0d0b09]/90 px-3 py-2.5 backdrop-blur sm:gap-3 sm:px-5">
        {!readOnly && (
          <>
            <button
              type="button"
              onClick={addNote}
              className="typewriter border border-[#8a6a2e] px-3 py-2 text-[10px] tracking-[0.16em] text-[#d8b268] transition hover:bg-[#8a6a2e]/25 hover:text-[#ffe9bd]"
            >
              + NOTE
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="typewriter border border-[#8a6a2e] px-3 py-2 text-[10px] tracking-[0.16em] text-[#d8b268] transition hover:bg-[#8a6a2e]/25 hover:text-[#ffe9bd]"
            >
              EVIDENCE
            </button>
            <button
              type="button"
              onClick={() => {
                setConnectMode((m) => !m);
                setThreadFrom(null);
              }}
              aria-pressed={connectMode}
              className={`typewriter border px-3 py-2 text-[10px] tracking-[0.16em] transition ${
                connectMode
                  ? "border-[#b4231a] bg-[#7d1f16]/35 text-[#f0a49c]"
                  : "border-[#8a6a2e] text-[#d8b268] hover:bg-[#8a6a2e]/25"
              }`}
            >
              {connectMode ? "◉ TYING" : "○ THREAD"}
            </button>
          </>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => zoomBy(0.85)}
            aria-label="Zoom out"
            className="typewriter h-8 w-8 border border-[#4a3a2a] text-[#8a7b60] transition hover:border-[#8a6a2e] hover:text-[#d8b268]"
          >
            −
          </button>
          <span className="typewriter w-10 text-center font-mono text-[10px] text-[#6b5f4a]">
            {Math.round(view.scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => zoomBy(1.18)}
            aria-label="Zoom in"
            className="typewriter h-8 w-8 border border-[#4a3a2a] text-[#8a7b60] transition hover:border-[#8a6a2e] hover:text-[#d8b268]"
          >
            +
          </button>
          <button
            type="button"
            onClick={recentre}
            className="typewriter ml-1 border border-[#4a3a2a] px-2 py-1.5 text-[9px] tracking-[0.14em] text-[#8a7b60] transition hover:border-[#8a6a2e] hover:text-[#d8b268]"
          >
            FIT
          </button>
        </div>

        <span className="typewriter ml-auto flex items-center gap-2 text-[10px] tracking-[0.14em] text-[#6b5f4a]">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              live ? "animate-pulse bg-[#5f8a3a]" : "bg-[#7d1f16]"
            }`}
          />
          <span className="hidden sm:inline">
            {connectMode
              ? threadFrom
                ? "NOW THE SECOND PIN"
                : "TAP THE FIRST PIN"
              : `${pins.length} PINS · ${connections.length} THREADS`}
          </span>
        </span>

        {/* Who has the board open right now */}
        {others.length > 0 && (
          <span className="flex items-center gap-1" title={others.map((o) => o.name).join(", ")}>
            {others.slice(0, 4).map((o) => (
              <span
                key={o.id}
                className={`grid h-7 w-7 place-items-center rounded-full border text-[10px] transition ${
                  o.holding
                    ? "border-[#d33227] bg-[#7d1f16]/40 text-[#f0a49c]"
                    : "border-[#8a6a2e] bg-[#241c11] text-[#d8b268]"
                }`}
              >
                {o.name.charAt(0).toUpperCase()}
              </span>
            ))}
            {others.length > 4 && (
              <span className="typewriter text-[10px] text-[#6b5f4a]">
                +{others.length - 4}
              </span>
            )}
          </span>
        )}
      </div>

      {connectMode && (
        <p className="typewriter bg-[#7d1f16]/20 px-4 py-1.5 text-center text-[10px] tracking-[0.16em] text-[#f0a49c] sm:hidden">
          {threadFrom ? "NOW THE SECOND PIN" : "TAP THE FIRST PIN"}
        </p>
      )}

      {error && (
        <p className="relative z-30 bg-[#7d1f16]/20 px-4 py-2 font-mono text-[11px] text-[#e08b82]">
          {error}
        </p>
      )}

      {/* The window onto an endless board */}
      <div
        ref={viewportRef}
        className="cork touch-board relative min-h-0 flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
        style={{ backgroundPosition: `${view.x}px ${view.y}px` }}
        onPointerDown={onViewportPointerDown}
        onPointerMove={onViewportPointerMove}
        onPointerUp={onViewportPointerUp}
        onPointerCancel={onViewportPointerUp}
        onWheel={onWheel}
      >
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />

        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
        >
          {/* Threads */}
          <svg
            className="pointer-events-none absolute"
            style={{ left: svgBox.x, top: svgBox.y }}
            width={svgBox.w}
            height={svgBox.h}
            viewBox={`${svgBox.x} ${svgBox.y} ${svgBox.w} ${svgBox.h}`}
          >
            {connections.map((c) => {
              const a = byId.get(c.pin_a_id);
              const b = byId.get(c.pin_b_id);
              if (!a || !b) return null;

              const p1 = anchorOf(a);
              const p2 = anchorOf(b);
              const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
              const sag = Math.min(46, dist * 0.09);
              const cx = (p1.x + p2.x) / 2;
              const cy = (p1.y + p2.y) / 2 + sag;
              const d = `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`;
              const hot = activeThread === c.id;
              // midpoint of the quadratic, where the scissors sit
              const mx = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x;
              const my = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;

              return (
                <g key={c.id}>
                  <path
                    d={`M ${p1.x + 2} ${p1.y + 3} Q ${cx + 2} ${cy + 3} ${p2.x + 2} ${p2.y + 3}`}
                    fill="none"
                    stroke="rgba(0,0,0,.45)"
                    strokeWidth="3"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={hot ? "#f0a49c" : "#8c1c14"}
                    strokeWidth={hot ? 4.5 : 3.2}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={hot ? "#ffffff" : "#d33227"}
                    strokeWidth="1.5"
                    opacity="0.85"
                  />

                  {/* Wide invisible ribbon so the thread is easy to hit */}
                  {!readOnly && (
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="24"
                      className="pointer-events-auto cursor-pointer"
                      onPointerDown={(e) => e.stopPropagation()}
                      onPointerEnter={() => setActiveThread(c.id)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveThread((t) => (t === c.id ? null : c.id));
                      }}
                    />
                  )}

                  {/* Scissors — appears once the thread is picked out */}
                  {hot && !readOnly && (
                    <g
                      className="pointer-events-auto cursor-pointer"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        cutThread(c.id);
                      }}
                    >
                      <circle
                        cx={mx}
                        cy={my}
                        r="15"
                        fill="#1a1310"
                        stroke="#d33227"
                        strokeWidth="1.5"
                      />
                      <text
                        x={mx}
                        y={my + 1}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="14"
                        fill="#f0a49c"
                      >
                        ✂
                      </text>
                      <title>Cut this thread</title>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Pins */}
          {pins.map((pin) => (
            <div
              key={pin.id}
              style={{ left: pin.x, top: pin.y, width: PIN_W }}
              className={`group absolute touch-none select-none ${
                connectMode
                  ? "cursor-crosshair"
                  : readOnly
                    ? "cursor-default"
                    : "cursor-grab active:cursor-grabbing"
              }`}
              onPointerDown={(e) => onPinPointerDown(e, pin)}
              onPointerUp={(e) => onPinPointerUp(e, pin)}
              // Touch fires this on the smallest stray movement. Without it a
              // tap can vanish mid-gesture and leave a drag half-open.
              onPointerCancel={(e) => onPinPointerCancel(e)}
            >
              <PinCard
                pin={pin}
                selected={threadFrom === pin.id}
                author={nameOf(pin.created_by)}
                heldBy={heldBy.get(pin.id) ?? null}
                readOnly={readOnly}
                onDelete={() => removePin(pin.id)}
              />
            </div>
          ))}
        </div>

        {loading && (
          <p className="typewriter absolute inset-x-0 top-24 text-center text-xs tracking-[0.3em] text-[#3b2412]">
            LOADING THE BOARD…
          </p>
        )}

        {!loading && pins.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 text-center">
            <p className="typewriter text-[12px] tracking-[0.14em] text-[#4a2f16]">
              NOTHING PINNED YET.
            </p>
            <p className="typewriter mt-3 text-[10px] leading-relaxed tracking-[0.12em] text-[#5a3a1e]">
              {readOnly
                ? "THIS GROUP HASN'T STARTED YET."
                : "OPEN THE EVIDENCE DRAWER, OR ADD A NOTE."}
              <br />
              DRAG THE CORK TO MOVE AROUND — THE BOARD DOESN&apos;T END.
            </p>
          </div>
        )}
      </div>

      {editing && !readOnly && (
        <PinEditor
          pin={editing}
          userId={userId}
          onSave={(patch) => savePin(editing.id, patch)}
          onClose={() => setEditingId(null)}
          onDelete={() => removePin(editing.id)}
        />
      )}

      {!readOnly && (
        <EvidenceDrawer
          open={drawerOpen}
          pinnedIds={pinnedEvidenceIds}
          onPin={pinEvidence}
          onClose={() => setDrawerOpen(false)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function PinCard({
  pin,
  selected,
  author,
  heldBy,
  readOnly,
  onDelete,
}: {
  pin: Pin;
  selected: boolean;
  author: string | null;
  heldBy: string | null;
  readOnly: boolean;
  onDelete: () => void;
}) {
  const tilt = (hashCode(pin.id) % 7) - 3;

  return (
    <div
      style={{ transform: `rotate(${tilt}deg)` }}
      className={`relative transition-shadow duration-200 ${
        selected ? "ring-2 ring-[#d33227] ring-offset-2 ring-offset-[#8b5f2c]" : ""
      } ${heldBy ? "ring-2 ring-[#d33227]/80" : ""}`}
    >
      {/* Somebody else has hold of this one */}
      {heldBy && (
        <span className="typewriter absolute -top-6 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-sm border border-[#d33227] bg-[#1a1310] px-2 py-0.5 text-[8px] tracking-[0.14em] text-[#f0a49c]">
          {heldBy.toUpperCase()} IS MOVING THIS
        </span>
      )}
      <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2">
        <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#e35b4d] to-[#7d1f16] shadow-[0_2px_4px_rgba(0,0,0,.7)]" />
        <div className="mx-auto h-1 w-1 -translate-y-0.5 rounded-full bg-white/50" />
      </div>

      {!readOnly && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label={`Remove ${pin.label}`}
          className="absolute -right-2 -top-2 z-30 hidden h-6 w-6 place-items-center rounded-full border border-[#7d1f16] bg-[#1a1310] text-[10px] text-[#e08b82] group-hover:grid hover:bg-[#7d1f16]"
        >
          ✕
        </button>
      )}

      <div
        className={`paper shadow-[0_8px_20px_rgba(0,0,0,.6)] transition-shadow duration-200 group-hover:shadow-[0_14px_30px_rgba(0,0,0,.75)] ${
          pin.kind === "photo" ? "p-2 pb-5" : "p-3"
        }`}
      >
        <div className="relative z-10">
          {(pin.kind === "photo" || pin.image_url) && (
            <div className="mb-2 h-24 w-full bg-[#2f2a22]">
              {pin.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pin.image_url}
                  alt=""
                  draggable={false}
                  className="h-full w-full object-cover grayscale"
                />
              ) : (
                <div className="grid h-full w-full place-items-center">
                  <span className="typewriter text-[8px] tracking-[0.18em] text-[#6b5836]">
                    TAP TO ADD A PHOTO
                  </span>
                </div>
              )}
            </div>
          )}

          <p className="typewriter text-[12px] leading-tight tracking-[0.05em] text-[#2c231a]">
            {pin.label}
          </p>
          {pin.body && (
            <p className="dossier-body mt-1 line-clamp-4 text-[10px]">{pin.body}</p>
          )}
          {author && (
            <p className="typewriter mt-1.5 text-[8px] tracking-[0.14em] text-[#6b5836]">
              — {author.toUpperCase()}
            </p>
          )}
        </div>
      </div>

      {pin.kind === "clue" && (
        <span className="stamp absolute -bottom-2 right-2 rotate-[-7deg] text-[7px]">
          Unverified
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function hashCode(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
