"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import PinEditor from "./PinEditor";
import EvidenceDrawer from "./EvidenceDrawer";
import type { Evidence, Pin, PinConnection, Player } from "@/lib/types";

/** Logical board size. Pin x/y are plain pixels in this space. */
const BOARD_W = 1800;
const BOARD_H = 1150;
const PIN_W = 184;

/** Movement under this many px counts as a tap, not a drag. */
const TAP_SLOP = 6;

/** Where the pushpin head sits, so threads anchor there. */
const anchorOf = (p: Pin) => ({ x: p.x + PIN_W / 2, y: p.y + 14 });

export default function PinBoard({
  player,
  userId,
}: {
  player: Player;
  userId: string;
}) {
  const [pins, setPins] = useState<Pin[]>([]);
  const [connections, setConnections] = useState<PinConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [connectMode, setConnectMode] = useState(false);
  const [threadFrom, setThreadFrom] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scale, setScale] = useState(1);

  const boardRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef(0);

  // `x`/`y` track the live position during a drag. Reading it back from state
  // on pointerup would be stale whenever the last move and the up land in the
  // same frame, and would then persist the pin's old position.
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

  // ---- load -------------------------------------------------------------

  useEffect(() => {
    (async () => {
      const [pinsRes, connRes] = await Promise.all([
        supabase.from("pins").select("*").eq("player_id", player.id).order("created_at"),
        supabase.from("pin_connections").select("*").eq("player_id", player.id),
      ]);

      if (pinsRes.error || connRes.error) {
        setError((pinsRes.error ?? connRes.error)!.message);
        setLoading(false);
        return;
      }

      const loaded = (pinsRes.data ?? []) as Pin[];
      slotRef.current = loaded.length;
      setPins(loaded);
      setConnections((connRes.data ?? []) as PinConnection[]);
      setLoading(false);
    })();
  }, [player.id]);

  // Fit the board to the viewport on a phone so it isn't a pinhole view.
  useEffect(() => {
    function fit() {
      const el = scrollRef.current;
      if (!el) return;
      if (window.innerWidth >= 1024) {
        setScale(1);
        return;
      }
      setScale(Math.max(0.35, Math.min(1, el.clientWidth / BOARD_W)));
    }
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // ---- pins -------------------------------------------------------------

  const dropSpot = useCallback(() => {
    const el = scrollRef.current;
    const slot = slotRef.current++;
    const baseX = (el ? el.scrollLeft / scale : 0) + 70 + ((slot * 63) % 620);
    const baseY = (el ? el.scrollTop / scale : 0) + 70 + ((slot * 47) % 380);
    return {
      x: Math.min(Math.max(baseX, 0), BOARD_W - PIN_W - 20),
      y: Math.min(Math.max(baseY, 0), BOARD_H - 220),
    };
  }, [scale]);

  async function addNote() {
    const { x, y } = dropSpot();
    const { data, error } = await supabase
      .from("pins")
      .insert({
        player_id: player.id,
        x,
        y,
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
    const { x, y } = dropSpot();
    const { data, error } = await supabase
      .from("pins")
      .insert({
        player_id: player.id,
        evidence_id: item.id,
        x,
        y,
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

  // ---- dragging ---------------------------------------------------------

  function onPointerDown(e: React.PointerEvent, pin: Pin) {
    if (connectMode) return;
    const board = boardRef.current;
    if (!board) return;

    const rect = board.getBoundingClientRect();
    dragRef.current = {
      id: pin.id,
      dx: (e.clientX - rect.left) / scale - pin.x,
      dy: (e.clientY - rect.top) / scale - pin.y,
      x: pin.x,
      y: pin.y,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;

    if (
      Math.abs(e.clientX - drag.startX) > TAP_SLOP ||
      Math.abs(e.clientY - drag.startY) > TAP_SLOP
    ) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    const rect = board.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / scale - drag.dx, 0, BOARD_W - PIN_W);
    const y = clamp((e.clientY - rect.top) / scale - drag.dy, 0, BOARD_H - 120);

    drag.x = x;
    drag.y = y;
    setPins((prev) => prev.map((p) => (p.id === drag.id ? { ...p, x, y } : p)));
  }

  function onPointerUp(e: React.PointerEvent, pin: Pin) {
    const drag = dragRef.current;
    dragRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);

    // This handler is rebuilt every render, so `connectMode` is already current.
    if (connectMode) {
      handleConnect(pin);
      return;
    }

    if (!drag) return;

    // A tap that never moved means "open this pin", not "drop it here".
    if (!drag.moved) {
      setEditingId(pin.id);
      return;
    }

    persistPosition(drag.id, Math.round(drag.x), Math.round(drag.y));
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
      .insert({ player_id: player.id, pin_a_id: a, pin_b_id: b })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not tie the thread.");
      return;
    }
    setConnections((prev) => [...prev, data as PinConnection]);
  }

  async function cutThread(id: string) {
    setConnections((prev) => prev.filter((c) => c.id !== id));
    const { error } = await supabase.from("pin_connections").delete().eq("id", id);
    if (error) setError(error.message);
  }

  // ---- render -----------------------------------------------------------

  const byId = new Map(pins.map((p) => [p.id, p]));
  const editing = pins.find((p) => p.id === editingId) ?? null;
  const pinnedEvidenceIds = new Set(
    pins.map((p) => p.evidence_id).filter((id): id is string => Boolean(id)),
  );

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="relative z-30 flex flex-wrap items-center gap-2 border-b border-[#8a6a2e]/30 bg-[#0d0b09]/90 px-3 py-2.5 backdrop-blur sm:gap-3 sm:px-5 sm:py-3">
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

        {/* Zoom */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.35, +(s - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            className="typewriter h-8 w-8 border border-[#4a3a2a] text-[#8a7b60] transition hover:border-[#8a6a2e] hover:text-[#d8b268]"
          >
            −
          </button>
          <span className="typewriter w-10 text-center font-mono text-[10px] text-[#6b5f4a]">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.6, +(s + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            className="typewriter h-8 w-8 border border-[#4a3a2a] text-[#8a7b60] transition hover:border-[#8a6a2e] hover:text-[#d8b268]"
          >
            +
          </button>
        </div>

        <span className="typewriter ml-auto hidden text-[10px] tracking-[0.14em] text-[#6b5f4a] sm:inline">
          {connectMode
            ? threadFrom
              ? "NOW THE SECOND PIN"
              : "TAP THE FIRST PIN"
            : `${pins.length} PINS · ${connections.length} THREADS`}
        </span>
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

      {/* Board */}
      <div ref={scrollRef} className="touch-board relative flex-1 overflow-auto">
        <div style={{ width: BOARD_W * scale, height: BOARD_H * scale }}>
          <div
            ref={boardRef}
            className="cork relative origin-top-left"
            style={{
              width: BOARD_W,
              height: BOARD_H,
              transform: `scale(${scale})`,
            }}
            onPointerMove={onPointerMove}
          >
            <div aria-hidden className="grain pointer-events-none absolute inset-0" />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: "inset 0 0 140px rgba(20,10,2,.8)",
                border: "14px solid #3b2412",
              }}
            />

            {/* Threads */}
            <svg
              className="pointer-events-none absolute inset-0"
              width={BOARD_W}
              height={BOARD_H}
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

                return (
                  <g key={c.id}>
                    <path
                      d={`M ${p1.x + 2} ${p1.y + 3} Q ${cx + 2} ${cy + 3} ${p2.x + 2} ${p2.y + 3}`}
                      fill="none"
                      stroke="rgba(0,0,0,.45)"
                      strokeWidth="3"
                    />
                    <path d={d} fill="none" stroke="#8c1c14" strokeWidth="3.2" />
                    <path
                      d={d}
                      fill="none"
                      stroke="#d33227"
                      strokeWidth="1.5"
                      opacity="0.85"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="20"
                      className="pointer-events-auto cursor-pointer"
                      onClick={() => cutThread(c.id)}
                    >
                      <title>Cut this thread</title>
                    </path>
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
                    : "cursor-grab active:cursor-grabbing"
                }`}
                onPointerDown={(e) => onPointerDown(e, pin)}
                onPointerUp={(e) => onPointerUp(e, pin)}
              >
                <PinCard
                  pin={pin}
                  selected={threadFrom === pin.id}
                  onDelete={() => removePin(pin.id)}
                />
              </div>
            ))}

            {loading && (
              <p className="typewriter absolute left-1/2 top-24 -translate-x-1/2 text-xs tracking-[0.3em] text-[#3b2412]">
                LOADING THE BOARD…
              </p>
            )}

            {!loading && pins.length === 0 && (
              <div className="absolute left-1/2 top-28 w-80 -translate-x-1/2 text-center">
                <p className="typewriter text-[12px] leading-relaxed tracking-[0.14em] text-[#4a2f16]">
                  NOTHING PINNED YET.
                </p>
                <p className="typewriter mt-3 text-[10px] leading-relaxed tracking-[0.12em] text-[#5a3a1e]">
                  OPEN THE EVIDENCE DRAWER FOR WHAT YOU&apos;VE BEEN GIVEN,
                  <br />
                  OR ADD A NOTE OF YOUR OWN. TAP A PIN TO EDIT IT.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {editing && (
        <PinEditor
          pin={editing}
          userId={userId}
          onSave={(patch) => savePin(editing.id, patch)}
          onClose={() => setEditingId(null)}
          onDelete={() => removePin(editing.id)}
        />
      )}

      <EvidenceDrawer
        open={drawerOpen}
        pinnedIds={pinnedEvidenceIds}
        onPin={pinEvidence}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------

function PinCard({
  pin,
  selected,
  onDelete,
}: {
  pin: Pin;
  selected: boolean;
  onDelete: () => void;
}) {
  const tilt = (hashCode(pin.id) % 7) - 3;

  return (
    <div
      style={{ transform: `rotate(${tilt}deg)` }}
      className={`relative transition-shadow duration-200 ${
        selected ? "ring-2 ring-[#d33227] ring-offset-2 ring-offset-[#8b5f2c]" : ""
      }`}
    >
      {/* Pushpin */}
      <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2">
        <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#e35b4d] to-[#7d1f16] shadow-[0_2px_4px_rgba(0,0,0,.7)]" />
        <div className="mx-auto h-1 w-1 -translate-y-0.5 rounded-full bg-white/50" />
      </div>

      {/* Remove */}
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

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function hashCode(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
