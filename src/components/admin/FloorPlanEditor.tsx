"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { FloorPlan, FloorPlanHotspot, Storyline } from "@/lib/types";

/**
 * Build a searchable scene: a floor plan, and the spots on it worth searching.
 *
 * Only the admin can read floor_plan_hotspots at all — which spot is correct
 * and what each one says never reaches a player's browser. They call
 * search_hotspot() and are told the outcome.
 */
export default function FloorPlanEditor() {
  const [plans, setPlans] = useState<FloorPlan[]>([]);
  const [storylines, setStorylines] = useState<Storyline[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hotspots, setHotspots] = useState<FloorPlanHotspot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Dragging a region straight on the preview. Percentages are what's stored,
  // so everything here converts through the preview's own box rather than
  // assuming a pixel size.
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: string;
    mode: "move" | "resize";
    startX: number;
    startY: number;
    origin: { x: number; y: number; w: number; h: number };
    latest: { x: number; y: number; w: number; h: number };
    moved: boolean;
  } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const selected = plans.find((p) => p.id === selectedId) ?? null;

  // Derived rather than cleared in an effect, so spots from the previously
  // selected scene can't flash while the new fetch is in flight.
  const visibleHotspots = selectedId
    ? hotspots
        .filter((h) => h.floor_plan_id === selectedId)
        .sort((a, b) => a.sort_order - b.sort_order)
    : [];

  const loadPlans = useCallback(async () => {
    const [planRes, storyRes] = await Promise.all([
      supabase.from("floor_plans").select("*").order("sort_order"),
      supabase.from("storylines").select("*").order("sort_order"),
    ]);

    if (planRes.error) {
      setError(planRes.error.message);
      setLoading(false);
      return;
    }

    const rows = (planRes.data ?? []) as FloorPlan[];
    setPlans(rows);
    setStorylines((storyRes.data ?? []) as Storyline[]);
    setSelectedId((prev) => prev ?? rows[0]?.id ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    if (!selectedId) return;
    supabase
      .from("floor_plan_hotspots")
      .select("*")
      .eq("floor_plan_id", selectedId)
      .order("sort_order")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setHotspots((data ?? []) as FloorPlanHotspot[]);
      });
  }, [selectedId]);

  // ---- scenes -----------------------------------------------------------

  async function addPlan() {
    const nextOrder = plans.length
      ? Math.max(...plans.map((p) => p.sort_order)) + 1
      : 1;

    const { data, error } = await supabase
      .from("floor_plans")
      .insert({
        title: "New scene",
        description: "",
        sort_order: nextOrder,
        storyline_id: storylines[0]?.id ?? null,
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the scene.");
      return;
    }
    setPlans((prev) => [...prev, data as FloorPlan]);
    setSelectedId((data as FloorPlan).id);
  }

  async function updatePlan(patch: Partial<FloorPlan>) {
    if (!selected) return;
    setPlans((prev) =>
      prev.map((p) => (p.id === selected.id ? { ...p, ...patch } : p)),
    );
    const { error } = await supabase
      .from("floor_plans")
      .update(patch)
      .eq("id", selected.id);
    if (error) setError(error.message);
  }

  async function deletePlan() {
    if (!selected) return;
    if (
      !window.confirm(
        `Delete "${selected.title}" and every hotspot on it? This can't be undone.`,
      )
    )
      return;

    const { error } = await supabase
      .from("floor_plans")
      .delete()
      .eq("id", selected.id);
    if (error) {
      setError(error.message);
      return;
    }
    setPlans((prev) => prev.filter((p) => p.id !== selected.id));
    setSelectedId(null);
  }

  // ---- hotspots ---------------------------------------------------------

  async function addHotspot() {
    if (!selected) return;
    const nextOrder = visibleHotspots.length
      ? Math.max(...visibleHotspots.map((h) => h.sort_order)) + 1
      : 1;

    const { data, error } = await supabase
      .from("floor_plan_hotspots")
      .insert({
        floor_plan_id: selected.id,
        label: "New spot",
        x: 50,
        y: 50,
        w: 14,
        h: 12,
        is_correct: false,
        response_text: "Nothing here.",
        sort_order: nextOrder,
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not add the hotspot.");
      return;
    }
    setHotspots((prev) => [...prev, data as FloorPlanHotspot]);
  }

  function editHotspot(id: string, patch: Partial<FloorPlanHotspot>) {
    setHotspots((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  }

  // ---- dragging regions on the preview ----------------------------------

  const clamp = (v: number, min: number, max: number) =>
    Math.max(min, Math.min(max, v));

  function startDrag(
    e: React.PointerEvent,
    spot: FloorPlanHotspot,
    mode: "move" | "resize",
  ) {
    e.preventDefault();
    e.stopPropagation();

    dragRef.current = {
      id: spot.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origin: { x: spot.x, y: spot.y, w: spot.w, h: spot.h },
      latest: { x: spot.x, y: spot.y, w: spot.w, h: spot.h },
      moved: false,
    };
    setDraggingId(spot.id);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }

  function onDragMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    const box = previewRef.current?.getBoundingClientRect();
    if (!drag || !box) return;

    // Pixels travelled, expressed as a percentage of the preview.
    const dx = ((e.clientX - drag.startX) / box.width) * 100;
    const dy = ((e.clientY - drag.startY) / box.height) * 100;
    if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) drag.moved = true;

    const next =
      drag.mode === "move"
        ? {
            ...drag.origin,
            x: clamp(drag.origin.x + dx, 0, 100),
            y: clamp(drag.origin.y + dy, 0, 100),
          }
        : {
            ...drag.origin,
            // The region is centred on x/y, so a corner drag moves each edge
            // by half — doubling the delta keeps the handle under the cursor.
            w: clamp(drag.origin.w + dx * 2, 2, 100),
            h: clamp(drag.origin.h + dy * 2, 2, 100),
          };

    drag.latest = next;
    editHotspot(drag.id, next);
  }

  function endDrag(e: React.PointerEvent) {
    const drag = dragRef.current;
    dragRef.current = null;
    setDraggingId(null);
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    if (!drag || !drag.moved) return;

    // Persist where it landed — one write per drag, not per frame. Read the
    // position off the drag rather than state, which may not have committed.
    const spot = hotspots.find((h) => h.id === drag.id);
    if (!spot) return;
    saveHotspot({ ...spot, ...drag.latest });
  }

  async function saveHotspot(spot: FloorPlanHotspot) {
    setSavingId(spot.id);
    setError(null);

    const { error } = await supabase
      .from("floor_plan_hotspots")
      .update({
        label: spot.label,
        x: spot.x,
        y: spot.y,
        w: spot.w,
        h: spot.h,
        is_correct: spot.is_correct,
        response_text: spot.response_text,
      })
      .eq("id", spot.id);

    if (error) {
      // The partial unique index means a second correct spot is rejected
      // rather than silently creating a puzzle with two answers.
      setError(
        error.code === "23505"
          ? "This scene already has a correct spot. Turn that one off first."
          : error.message,
      );
    }
    setSavingId(null);
  }

  async function deleteHotspot(id: string) {
    if (!window.confirm("Delete this hotspot?")) return;
    setHotspots((prev) => prev.filter((h) => h.id !== id));
    const { error } = await supabase
      .from("floor_plan_hotspots")
      .delete()
      .eq("id", id);
    if (error) setError(error.message);
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
        UNROLLING THE PLANS…
      </p>
    );
  }

  return (
    <div className="mt-6">
      {error && (
        <p className="mb-4 border border-[#7d1f16]/60 bg-[#7d1f16]/10 p-3 font-mono text-[11px] text-[#e08b82]">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        {/* Scene list */}
        <aside>
          <div className="flex items-center justify-between">
            <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
              SCENES
            </p>
            <button
              type="button"
              onClick={addPlan}
              className="typewriter border border-[#5f8a3a]/60 px-2 py-1 text-[9px] tracking-[0.14em] text-[#9ecb6e] hover:bg-[#5f8a3a]/20"
            >
              + NEW SCENE
            </button>
          </div>

          <ul className="mt-3 grid gap-1.5">
            {plans.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full border px-3 py-2 text-left transition ${
                    p.id === selectedId
                      ? "border-[#d8b268] bg-[#8a6a2e]/20"
                      : "border-[#4a3a2a] hover:border-[#8a6a2e]"
                  }`}
                >
                  <span className="typewriter block text-[12px] leading-tight tracking-[0.08em] text-[#e8dcc4]">
                    {p.title}
                  </span>
                  <span className="font-mono text-[9px] text-[#6b5f4a]">
                    {p.image_url ? "art set" : "placeholder art"}
                  </span>
                </button>
              </li>
            ))}
            {plans.length === 0 && (
              <li className="typewriter py-6 text-center text-[10px] tracking-[0.16em] text-[#6b5f4a]">
                NO SCENES YET
              </li>
            )}
          </ul>
        </aside>

        {/* Editor */}
        <section>
          {!selected ? (
            <p className="typewriter mt-10 text-center text-[11px] tracking-[0.18em] text-[#6b5f4a]">
              PICK A SCENE, OR START A NEW ONE.
            </p>
          ) : (
            <>
              <div className="paper grain p-5 sm:p-6">
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="typewriter text-[10px] tracking-[0.24em] text-[#6b5836]">
                      SCENE DETAILS
                    </p>
                    <button
                      type="button"
                      onClick={deletePlan}
                      className="typewriter border border-[#7d1f16] px-2 py-1 text-[9px] tracking-[0.14em] text-[#7d1f16] hover:bg-[#7d1f16] hover:text-[#e8dcc4]"
                    >
                      DELETE SCENE
                    </button>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field
                      label="TITLE"
                      value={selected.title}
                      onChange={(v) => updatePlan({ title: v })}
                    />
                    <div>
                      <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                        PART OF WHICH STORYLINE
                      </p>
                      <select
                        value={selected.storyline_id ?? ""}
                        onChange={(e) =>
                          updatePlan({ storyline_id: e.target.value || null })
                        }
                        className="typewriter mt-1 w-full border-b border-[#6b5836]/70 bg-transparent pb-1 text-[13px] text-[#2c231a] focus:outline-none"
                      >
                        <option value="">Unassigned — hidden from players</option>
                        {storylines.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-3">
                    <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                      WHAT PLAYERS ARE LOOKING AT
                    </p>
                    <textarea
                      value={selected.description ?? ""}
                      rows={2}
                      onChange={(e) => updatePlan({ description: e.target.value })}
                      className="dossier-body mt-1 w-full resize-y border border-[#6b5836]/50 bg-[#e8dcc4]/40 p-2 focus:border-[#7d1f16] focus:outline-none"
                    />
                  </div>

                  <ImageDrop
                    className="mt-3"
                    label="FLOOR PLAN ART"
                    value={selected.image_url}
                    prefix={`floorplans/${selected.id}`}
                    onChange={(url) => updatePlan({ image_url: url })}
                  />
                </div>
              </div>

              {/* Live preview with the regions drawn on */}
              <div className="mt-6">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
                  DRAG A REGION TO MOVE IT · DRAG ITS CORNER TO RESIZE
                </p>
                <div
                  ref={previewRef}
                  className="relative mt-2 w-full touch-none overflow-hidden rounded-sm border-2 border-[#0e1e2b] select-none"
                  style={{ aspectRatio: "4 / 3" }}
                  onPointerMove={onDragMove}
                >
                  {selected.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.image_url}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(155deg, #1c3a52 0%, #14293a 55%, #0e1e2b 100%)",
                        backgroundImage:
                          "linear-gradient(155deg, #1c3a52 0%, #14293a 55%, #0e1e2b 100%), repeating-linear-gradient(0deg, rgba(255,255,255,.06) 0, rgba(255,255,255,.06) 1px, transparent 1px, transparent 26px), repeating-linear-gradient(90deg, rgba(255,255,255,.06) 0, rgba(255,255,255,.06) 1px, transparent 1px, transparent 26px)",
                      }}
                    />
                  )}

                  {visibleHotspots.map((h) => (
                    <div
                      key={h.id}
                      onPointerDown={(e) => startDrag(e, h, "move")}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      style={{
                        left: `${h.x}%`,
                        top: `${h.y}%`,
                        width: `${h.w}%`,
                        height: `${h.h}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-sm border-2 active:cursor-grabbing ${
                        h.is_correct
                          ? "border-[#9ecb6e] bg-[#5f8a3a]/25"
                          : "border-[#9fc4dd]/70 bg-[#9fc4dd]/10"
                      } ${draggingId === h.id ? "ring-2 ring-[#ffe9bd]" : ""}`}
                    >
                      <span className="typewriter pointer-events-none absolute left-1 top-1 text-[8px] tracking-[0.1em] text-[#eaf2f8]">
                        {h.label}
                      </span>

                      {/* Corner handle, for size */}
                      <span
                        onPointerDown={(e) => startDrag(e, h, "resize")}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        role="presentation"
                        className="absolute -right-1.5 -bottom-1.5 h-3 w-3 cursor-nwse-resize touch-none rounded-full border border-[#0e1e2b] bg-[#ffe9bd]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Hotspots */}
              <div className="mt-6 flex items-center justify-between">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
                  HOTSPOTS · {visibleHotspots.length}
                </p>
                <button
                  type="button"
                  onClick={addHotspot}
                  className="typewriter border border-[#5f8a3a]/60 px-3 py-1.5 text-[9px] tracking-[0.14em] text-[#9ecb6e] hover:bg-[#5f8a3a]/20"
                >
                  + ADD HOTSPOT
                </button>
              </div>

              <div className="mt-3 grid gap-4">
                {visibleHotspots.map((spot) => (
                  <article key={spot.id} className="paper grain p-5">
                    <div className="relative z-10">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                          {spot.is_correct ? "THE CORRECT SPOT" : "A WRONG SPOT"}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteHotspot(spot.id)}
                          className="typewriter border border-[#7d1f16]/70 px-2 py-0.5 text-[9px] tracking-[0.1em] text-[#7d1f16] hover:bg-[#7d1f16] hover:text-[#e8dcc4]"
                        >
                          DELETE
                        </button>
                      </div>

                      <Field
                        className="mt-3"
                        label="LABEL (SHOWN ON HOVER)"
                        value={spot.label}
                        onChange={(v) => editHotspot(spot.id, { label: v })}
                      />

                      <div className="mt-3">
                        <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                          WHAT SEARCHING IT SAYS
                        </p>
                        <textarea
                          value={spot.response_text}
                          rows={3}
                          onChange={(e) =>
                            editHotspot(spot.id, { response_text: e.target.value })
                          }
                          className="dossier-body mt-1 w-full resize-y border border-[#6b5836]/50 bg-[#e8dcc4]/40 p-2 focus:border-[#7d1f16] focus:outline-none"
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {(
                          [
                            ["x", "X %"],
                            ["y", "Y %"],
                            ["w", "WIDTH %"],
                            ["h", "HEIGHT %"],
                          ] as const
                        ).map(([field, label]) => (
                          <div key={field}>
                            <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                              {label}
                            </p>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={0.5}
                              value={spot[field]}
                              onChange={(e) =>
                                editHotspot(spot.id, {
                                  [field]: Number(e.target.value),
                                })
                              }
                              className="typewriter mt-1 w-full border-b border-[#6b5836]/70 bg-transparent pb-1 text-[13px] text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>

                      <label className="mt-4 flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={spot.is_correct}
                          onChange={(e) =>
                            editHotspot(spot.id, { is_correct: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#7d1f16]"
                        />
                        <span className="typewriter text-[10px] tracking-[0.14em] text-[#2c231a]">
                          THIS IS THE ONE THEY&apos;RE LOOKING FOR
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => saveHotspot(spot)}
                        disabled={savingId === spot.id}
                        className="typewriter mt-4 border-2 border-[#7d1f16] px-5 py-2 text-[11px] tracking-[0.2em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:opacity-40"
                      >
                        {savingId === spot.id ? "SAVING…" : "SAVE HOTSPOT"}
                      </button>
                    </div>
                  </article>
                ))}

                {visibleHotspots.length === 0 && (
                  <p className="typewriter py-8 text-center text-[11px] tracking-[0.16em] text-[#6b5f4a]">
                    NO HOTSPOTS YET. ADD A FEW WRONG ONES AND EXACTLY ONE RIGHT
                    ONE.
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * Text field that keeps its own draft and only reports upward on blur or
 * Enter — otherwise every keystroke on a scene detail would be a round trip.
 */
function Field({
  label,
  value,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  const shown = focused ? draft : value;

  function commit() {
    setFocused(false);
    if (draft !== value) onChange(draft);
  }

  return (
    <div className={className}>
      <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">{label}</p>
      <input
        value={shown}
        onFocus={() => {
          setDraft(value);
          setFocused(true);
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="typewriter mt-1 w-full border-0 border-b border-[#6b5836]/70 bg-transparent pb-1 text-[14px] text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
      />
    </div>
  );
}
