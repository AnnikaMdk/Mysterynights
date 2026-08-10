"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Pin, PinConnection, PinKind, Player } from "@/lib/types";

/** Logical board size. Pin x/y are plain pixels in this space. */
const BOARD_W = 1800;
const BOARD_H = 1150;
const PIN_W = 184;

/** Where the pushpin head sits, so threads anchor there. */
const anchorOf = (p: Pin) => ({ x: p.x + PIN_W / 2, y: p.y + 14 });

const KINDS: { kind: PinKind; label: string }[] = [
  { kind: "note", label: "NOTE" },
  { kind: "photo", label: "PHOTO" },
  { kind: "clue", label: "CLUE" },
];

const PLACEHOLDER: Record<PinKind, { label: string; body: string }> = {
  note: { label: "Untitled note", body: "Write what you noticed here." },
  photo: { label: "Photograph", body: "Recovered. Source unconfirmed." },
  clue: { label: "Loose end", body: "Doesn't fit the timeline yet." },
};

export default function PinBoard({ player }: { player: Player }) {
  const [pins, setPins] = useState<Pin[]>([]);
  const [connections, setConnections] = useState<PinConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [connectMode, setConnectMode] = useState(false);
  const [threadFrom, setThreadFrom] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);

  // ---- load -------------------------------------------------------------

  useEffect(() => {
    (async () => {
      const [pinsRes, connRes] = await Promise.all([
        supabase
          .from("pins")
          .select("*")
          .eq("player_id", player.id)
          .order("created_at"),
        supabase.from("pin_connections").select("*").eq("player_id", player.id),
      ]);

      if (pinsRes.error || connRes.error) {
        setError((pinsRes.error ?? connRes.error)!.message);
        setLoading(false);
        return;
      }

      setPins((pinsRes.data ?? []) as Pin[]);
      setConnections((connRes.data ?? []) as PinConnection[]);
      setLoading(false);
    })();
  }, [player.id]);

  // ---- pins -------------------------------------------------------------

  async function addPin(kind: PinKind) {
    const scroller = boardRef.current?.parentElement;
    // Drop the new pin somewhere visible but not on top of the last one.
    const baseX = (scroller?.scrollLeft ?? 0) + 90 + ((pins.length * 63) % 620);
    const baseY = (scroller?.scrollTop ?? 0) + 90 + ((pins.length * 47) % 380);

    const draft = {
      player_id: player.id,
      x: Math.min(baseX, BOARD_W - PIN_W - 20),
      y: Math.min(baseY, BOARD_H - 220),
      kind,
      label: PLACEHOLDER[kind].label,
      body: PLACEHOLDER[kind].body,
    };

    const { data, error } = await supabase
      .from("pins")
      .insert(draft)
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not add the pin.");
      return;
    }
    setPins((prev) => [...prev, data as Pin]);
  }

  async function removePin(id: string) {
    setPins((prev) => prev.filter((p) => p.id !== id));
    setConnections((prev) =>
      prev.filter((c) => c.pin_a_id !== id && c.pin_b_id !== id),
    );
    if (threadFrom === id) setThreadFrom(null);
    // pin_connections cascades on delete.
    const { error } = await supabase.from("pins").delete().eq("id", id);
    if (error) setError(error.message);
  }

  const persistPosition = useCallback(async (id: string, x: number, y: number) => {
    const { error } = await supabase.from("pins").update({ x, y }).eq("id", id);
    if (error) setError(error.message);
  }, []);

  async function saveLabel(id: string, label: string, body: string) {
    setPins((prev) =>
      prev.map((p) => (p.id === id ? { ...p, label, body } : p)),
    );
    const { error } = await supabase
      .from("pins")
      .update({ label, body })
      .eq("id", id);
    if (error) setError(error.message);
  }

  // ---- dragging ---------------------------------------------------------

  function onPointerDown(e: React.PointerEvent, pin: Pin) {
    if (connectMode || editing === pin.id) return;
    const board = boardRef.current;
    if (!board) return;

    const rect = board.getBoundingClientRect();
    dragRef.current = {
      id: pin.id,
      dx: e.clientX - rect.left - pin.x,
      dy: e.clientY - rect.top - pin.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;

    const rect = board.getBoundingClientRect();
    const x = clamp(e.clientX - rect.left - drag.dx, 0, BOARD_W - PIN_W);
    const y = clamp(e.clientY - rect.top - drag.dy, 0, BOARD_H - 120);

    setPins((prev) => prev.map((p) => (p.id === drag.id ? { ...p, x, y } : p)));
  }

  function onPointerUp(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);

    // Persist only where it landed — one write per drag, not per frame.
    const pin = pins.find((p) => p.id === drag.id);
    if (pin) persistPosition(pin.id, Math.round(pin.x), Math.round(pin.y));
  }

  // ---- threads ----------------------------------------------------------

  async function onPinClick(pin: Pin) {
    if (!connectMode) return;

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

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="relative z-30 flex flex-wrap items-center gap-3 border-b border-[#8a6a2e]/30 bg-[#0d0b09]/85 px-5 py-3 backdrop-blur">
        <span className="typewriter mr-2 text-[10px] tracking-[0.28em] text-[#8a7b60]">
          ADD
        </span>
        {KINDS.map(({ kind, label }) => (
          <button
            key={kind}
            type="button"
            onClick={() => addPin(kind)}
            className="typewriter border border-[#8a6a2e] px-3 py-1.5 text-[10px] tracking-[0.18em] text-[#d8b268] transition hover:bg-[#8a6a2e]/25 hover:text-[#ffe9bd]"
          >
            + {label}
          </button>
        ))}

        <div className="mx-2 h-5 w-px bg-[#8a6a2e]/30" />

        <button
          type="button"
          onClick={() => {
            setConnectMode((m) => !m);
            setThreadFrom(null);
          }}
          aria-pressed={connectMode}
          className={`typewriter border px-3 py-1.5 text-[10px] tracking-[0.18em] transition ${
            connectMode
              ? "border-[#b4231a] bg-[#7d1f16]/35 text-[#f0a49c]"
              : "border-[#8a6a2e] text-[#d8b268] hover:bg-[#8a6a2e]/25"
          }`}
        >
          {connectMode ? "◉ TYING THREAD" : "○ TIE THREAD"}
        </button>

        <span className="typewriter ml-auto text-[10px] tracking-[0.16em] text-[#6b5f4a]">
          {connectMode
            ? threadFrom
              ? "NOW CLICK THE SECOND PIN"
              : "CLICK THE FIRST PIN"
            : `${pins.length} PINS · ${connections.length} THREADS`}
        </span>
      </div>

      {error && (
        <p className="relative z-30 bg-[#7d1f16]/20 px-5 py-2 font-mono text-[11px] text-[#e08b82]">
          {error}
        </p>
      )}

      {/* Board */}
      <div className="relative flex-1 overflow-auto">
        <div
          ref={boardRef}
          className="cork relative"
          style={{ width: BOARD_W, height: BOARD_H }}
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
                  {/* shadow cast on the cork */}
                  <path
                    d={`M ${p1.x + 2} ${p1.y + 3} Q ${cx + 2} ${cy + 3} ${p2.x + 2} ${p2.y + 3}`}
                    fill="none"
                    stroke="rgba(0,0,0,.45)"
                    strokeWidth="3"
                  />
                  <path d={d} fill="none" stroke="#8c1c14" strokeWidth="3.2" />
                  <path d={d} fill="none" stroke="#d33227" strokeWidth="1.5" opacity="0.85" />
                  {/* fat invisible hit area so the thread can be cut */}
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="16"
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
          {pins.map((pin) => {
            const selected = threadFrom === pin.id;
            return (
              <div
                key={pin.id}
                style={{ left: pin.x, top: pin.y, width: PIN_W }}
                className={`group absolute select-none ${
                  connectMode ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"
                }`}
                onPointerDown={(e) => onPointerDown(e, pin)}
                onPointerUp={onPointerUp}
                onClick={() => onPinClick(pin)}
              >
                <PinCard
                  pin={pin}
                  selected={selected}
                  editing={editing === pin.id}
                  onEdit={() => !connectMode && setEditing(pin.id)}
                  onSave={(label, body) => {
                    setEditing(null);
                    saveLabel(pin.id, label, body);
                  }}
                  onCancel={() => setEditing(null)}
                  onDelete={() => removePin(pin.id)}
                />
              </div>
            );
          })}

          {loading && (
            <p className="typewriter absolute left-1/2 top-24 -translate-x-1/2 text-xs tracking-[0.3em] text-[#3b2412]">
              LOADING THE BOARD…
            </p>
          )}

          {!loading && pins.length === 0 && (
            <p className="typewriter absolute left-1/2 top-32 w-72 -translate-x-1/2 text-center text-[11px] leading-relaxed tracking-[0.16em] text-[#4a2f16]">
              NOTHING PINNED YET. START WITH WHAT YOU CAN PROVE.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function PinCard({
  pin,
  selected,
  editing,
  onEdit,
  onSave,
  onCancel,
  onDelete,
}: {
  pin: Pin;
  selected: boolean;
  editing: boolean;
  onEdit: () => void;
  onSave: (label: string, body: string) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [label, setLabel] = useState(pin.label);
  const [body, setBody] = useState(pin.body ?? "");

  useEffect(() => {
    setLabel(pin.label);
    setBody(pin.body ?? "");
  }, [pin.label, pin.body, editing]);

  const tilt = (hashCode(pin.id) % 7) - 3;

  return (
    <div
      style={{ transform: `rotate(${tilt}deg)` }}
      className={`relative transition-shadow ${
        selected ? "ring-2 ring-[#d33227] ring-offset-2 ring-offset-[#8b5f2c]" : ""
      }`}
    >
      {/* Pushpin */}
      <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2">
        <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#e35b4d] to-[#7d1f16] shadow-[0_2px_4px_rgba(0,0,0,.7)]" />
        <div className="mx-auto h-1 w-1 -translate-y-0.5 rounded-full bg-white/50" />
      </div>

      {/* Delete */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label={`Remove ${pin.label}`}
        className="absolute -right-2 -top-2 z-30 hidden h-5 w-5 place-items-center rounded-full border border-[#7d1f16] bg-[#1a1310] text-[10px] text-[#e08b82] group-hover:grid hover:bg-[#7d1f16]"
      >
        ✕
      </button>

      <div
        className={`paper shadow-[0_8px_20px_rgba(0,0,0,.6)] ${
          pin.kind === "photo" ? "p-2 pb-6" : "p-3"
        }`}
      >
        <div className="relative z-10">
          {pin.kind === "photo" && (
            <div className="mb-2 h-24 w-full bg-[#2f2a22]">
              {pin.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pin.image_url}
                  alt=""
                  className="h-full w-full object-cover grayscale"
                />
              ) : (
                <div className="grid h-full w-full place-items-center">
                  <span className="typewriter text-[8px] tracking-[0.2em] text-[#6b5836]">
                    NO IMAGE
                  </span>
                </div>
              )}
            </div>
          )}

          {editing ? (
            <div onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
              <input
                value={label}
                autoFocus
                onChange={(e) => setLabel(e.target.value)}
                className="typewriter w-full border-b border-[#6b5836] bg-transparent text-[12px] text-[#2c231a] focus:outline-none"
              />
              <textarea
                value={body}
                rows={3}
                onChange={(e) => setBody(e.target.value)}
                className="dossier-body mt-1 w-full resize-none border border-[#6b5836]/50 bg-[#e8dcc4]/50 p-1 text-[10px] focus:outline-none"
              />
              <div className="mt-1 flex gap-2">
                <button
                  type="button"
                  onClick={() => onSave(label.trim() || "Untitled", body)}
                  className="typewriter text-[9px] tracking-[0.14em] text-[#7d1f16] underline"
                >
                  SAVE
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="typewriter text-[9px] tracking-[0.14em] text-[#6b5836] underline"
                >
                  CANCEL
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onDoubleClick={onEdit}
              onClick={(e) => e.stopPropagation()}
              className="block w-full cursor-text text-left"
              title="Double-click to edit"
            >
              <p className="typewriter text-[12px] leading-tight tracking-[0.06em] text-[#2c231a]">
                {pin.label}
              </p>
              {pin.body && (
                <p className="dossier-body mt-1 line-clamp-4 text-[10px]">{pin.body}</p>
              )}
            </button>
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
