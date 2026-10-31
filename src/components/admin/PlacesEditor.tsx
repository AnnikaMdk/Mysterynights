"use client";

/* eslint-disable @next/next/no-img-element -- remote Supabase Storage URLs and
   no remotePatterns configured, so next/image would refuse them. */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { Place, Storyline } from "@/lib/types";
import { isOn } from "@/lib/features";

/** Anything that can be put in a place, as this editor needs to see it. */
type Thing = {
  table: "folders" | "floor_plans" | "locks" | "devices";
  id: string;
  name: string;
  place_id: string | null;
  /** Null where the column does not exist yet (no schema-v60). */
  carryable: boolean | null;
};

const KIND_LABEL: Record<Thing["table"], string> = {
  folders: "File",
  floor_plans: "Scene",
  locks: "Lock",
  devices: "Device",
};

const label = "typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]";
const field =
  "typewriter mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[15px] text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none";

/**
 * The map, and the places on it.
 *
 * One map picture per case, a pin for each place, and a list of what is in
 * each place. Anything not put in a place stays on the players' desk. Every
 * place is on the players' map from the start and opens once something in it
 * has been released — nothing here releases anything.
 */
export default function PlacesEditor() {
  const [storylines, setStorylines] = useState<Storyline[]>([]);
  const [storylineId, setStorylineId] = useState<string>("");
  const [places, setPlaces] = useState<Place[]>([]);
  /** The case's slides, for "closes after". */
  const [beats, setBeats] = useState<{ id: string; title: string; sort_order: number }[]>([]);
  const [things, setThings] = useState<Thing[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase
      .from("storylines")
      .select("*")
      .order("sort_order")
      .then(({ data, error: e }) => {
        if (e) return setError(e.message);
        const rows = (data ?? []) as Storyline[];
        setStorylines(rows);
        setStorylineId((cur) => cur || rows[0]?.id || "");
      });
  }, []);

  const loadCase = useCallback(async (sid: string) => {
    const [p, f, fp, l, d, b] = await Promise.all([
      supabase.from("places").select("*").eq("storyline_id", sid).order("sort_order"),
      supabase.from("folders").select("*").eq("storyline_id", sid).order("sort_order"),
      supabase.from("floor_plans").select("*").eq("storyline_id", sid).order("sort_order"),
      supabase.from("locks").select("*").eq("storyline_id", sid).order("sort_order"),
      supabase.from("devices").select("*").eq("storyline_id", sid).order("sort_order"),
      supabase.from("storyline_beats").select("id, title, sort_order").eq("storyline_id", sid).order("sort_order"),
    ]);
    const firstError = p.error ?? f.error ?? fp.error ?? l.error ?? d.error;
    if (firstError) {
      setError(
        firstError.message.includes("place")
          ? `${firstError.message} — run supabase/schema-v59.sql first.`
          : firstError.message,
      );
      return;
    }
    setError(null);
    setPlaces((p.data ?? []) as Place[]);
    setBeats(b.error ? [] : ((b.data ?? []) as { id: string; title: string; sort_order: number }[]));
    const row = (table: Thing["table"]) => (r: { id: string; title?: string; label?: string; place_id: string | null; carryable?: boolean }): Thing => ({
      table,
      id: r.id,
      name: r.title ?? r.label ?? "Untitled",
      place_id: r.place_id,
      carryable: table === "floor_plans" || r.carryable === undefined ? null : r.carryable,
    });
    setThings([
      ...(f.data ?? []).map(row("folders")),
      ...(fp.data ?? []).map(row("floor_plans")),
      ...(l.data ?? []).map(row("locks")),
      ...(d.data ?? []).map(row("devices")),
    ]);
  }, []);

  useEffect(() => {
    if (!storylineId) return;
    void Promise.resolve().then(() => loadCase(storylineId));
  }, [storylineId, loadCase]);

  const storyline = storylines.find((s) => s.id === storylineId) ?? null;
  const selected = places.find((p) => p.id === selectedId) ?? null;

  async function setMap(url: string | null) {
    if (!storyline) return;
    setStorylines((prev) => prev.map((s) => (s.id === storyline.id ? { ...s, map_image_url: url } : s)));
    const { error: e } = await supabase.from("storylines").update({ map_image_url: url }).eq("id", storyline.id);
    if (e) setError(e.message);
  }

  async function addPlace() {
    if (!storylineId) return;
    const nextOrder = places.length ? Math.max(...places.map((p) => p.sort_order)) + 1 : 0;
    const { data, error: e } = await supabase
      .from("places")
      .insert({ storyline_id: storylineId, title: "New place", sort_order: nextOrder })
      .select()
      .single();
    if (e || !data) return setError(e?.message ?? "Could not add the place.");
    setPlaces((prev) => [...prev, data as Place]);
    setSelectedId((data as Place).id);
  }

  function edit(id: string, patch: Partial<Place>) {
    setPlaces((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async function save(p: Place) {
    setSavingId(p.id);
    const { error: e } = await supabase
      .from("places")
      .update({
        title: p.title,
        subtitle: p.subtitle,
        image_url: p.image_url,
        x: p.x,
        y: p.y,
        has_interviews: p.has_interviews,
        has_requests: p.has_requests,
        // Only sent once schema-v61 has given the column a value to hold.
        ...(p.closes_after_beat_id !== undefined ? { closes_after_beat_id: p.closes_after_beat_id } : {}),
      })
      .eq("id", p.id);
    if (e) setError(e.message);
    setSavingId(null);
  }

  async function remove(p: Place) {
    if (!window.confirm(`Delete "${p.title}"? Everything in it goes back to the desk.`)) return;
    setPlaces((prev) => prev.filter((x) => x.id !== p.id));
    setThings((prev) => prev.map((t) => (t.place_id === p.id ? { ...t, place_id: null } : t)));
    if (selectedId === p.id) setSelectedId(null);
    const { error: e } = await supabase.from("places").delete().eq("id", p.id);
    if (e) setError(e.message);
  }

  /** Put a thing in a place, or on the desk (null). */
  async function moveTo(t: Thing, next: string | null) {
    setThings((prev) => prev.map((x) => (x.table === t.table && x.id === t.id ? { ...x, place_id: next } : x)));
    const { error: e } = await supabase.from(t.table).update({ place_id: next }).eq("id", t.id);
    if (e) setError(e.message);
  }

  /** Put a thing in this place, or take it back out to the desk. */
  async function toggle(t: Thing, placeId: string) {
    const next = t.place_id === placeId ? null : placeId;
    setThings((prev) => prev.map((x) => (x.table === t.table && x.id === t.id ? { ...x, place_id: next } : x)));
    const { error: e } = await supabase.from(t.table).update({ place_id: next }).eq("id", t.id);
    if (e) setError(e.message);
  }

  async function setBagSize(n: number) {
    if (!storyline || !Number.isFinite(n) || n < 0) return;
    setStorylines((prev) => prev.map((s) => (s.id === storyline.id ? { ...s, bag_size: n } : s)));
    const { error: e } = await supabase.from("storylines").update({ bag_size: n }).eq("id", storyline.id);
    if (e) setError(e.message);
  }

  /** Mark a thing as one the team can carry in the bag, or not. */
  async function setCarryable(t: Thing, value: boolean) {
    setThings((prev) => prev.map((x) => (x.table === t.table && x.id === t.id ? { ...x, carryable: value } : x)));
    const { error: e } = await supabase.from(t.table).update({ carryable: value }).eq("id", t.id);
    if (e) setError(e.message);
  }

  /** A click on the map moves the selected place's pin there, and saves it. */
  function placePin(e: React.MouseEvent<HTMLDivElement>) {
    if (!selected) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - box.left) / box.width) * 1000) / 10;
    const y = Math.round(((e.clientY - box.top) / box.height) * 1000) / 10;
    const moved = { ...selected, x, y };
    edit(selected.id, { x, y });
    void save(moved);
  }

  const placeName = (id: string | null) => places.find((p) => p.id === id)?.title ?? "your desk";

  return (
    <div className="mt-6">
      {error && (
        <p className="mb-4 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 font-mono text-[13px] text-[var(--th-err)]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={label}>CASE</p>
          <select
            value={storylineId}
            onChange={(e) => {
              setStorylineId(e.target.value);
              setSelectedId(null);
            }}
            className="typewriter mt-1 border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[15px] text-[var(--th-text-bright)] focus:outline-none"
          >
            {storylines.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
        <p className="typewriter max-w-xl text-[13px] leading-relaxed tracking-[0.06em] text-[var(--th-mute-warm)]">
          Each place is a pin on the map. Put files, scenes, locks and devices in a place, and players
          find them there; anything not in a place stays on the desk. A place opens for players once
          something in it has been released.
        </p>
      </div>

      {/* The map picture, and the pins on it. */}
      <section className="paper grain mt-6 p-5">
        <div className="relative z-10">
          <ImageDrop
            label="MAP PICTURE"
            value={storyline?.map_image_url ?? null}
            prefix={`maps/${storylineId}`}
            onChange={(url) => void setMap(url)}
          />
          {storyline?.map_image_url && (
            <>
              <p className="mt-3 typewriter text-[13px] text-[var(--th-ink)]">
                {selected
                  ? `Click the map to move the pin for "${selected.title}".`
                  : "Press PLACE PIN ON MAP on a place below, then click the map to put its pin there."}
              </p>
              <div
                onClick={placePin}
                className={`relative mt-2 overflow-hidden border border-[var(--th-label)]/50 ${selected ? "cursor-crosshair" : ""}`}
              >
                <img src={storyline.map_image_url} alt="The map" className="block h-auto w-full" />
                {places.map((p) => (
                  <span
                    key={p.id}
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-2 flex-col items-center"
                  >
                    <span
                      className={`block h-4 w-4 rounded-full border-2 border-white ${
                        p.id === selectedId ? "bg-[var(--th-mark)]" : "bg-[var(--th-ink)]"
                      }`}
                    />
                    <span className="mt-1 whitespace-nowrap bg-black/75 px-1.5 py-0.5 font-mono text-[12px] text-white">
                      {p.title}
                    </span>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Where everything is, in one list. The desk is one of the choices. */}
      {storyline && things.length > 0 && (
        <section className="paper grain mt-6 p-5">
          <div className="relative z-10">
            <p className={label}>WHERE EVERYTHING IS</p>
            <p className="mt-1 typewriter text-[13px] text-[var(--th-ink)]">
              Choose where each thing is found. Your desk is always open to the players. Saved at once.
            </p>
            <ul className="mt-3 space-y-2">
              {things.map((t) => (
                <li key={`where:${t.table}:${t.id}`} className="flex flex-wrap items-center gap-2 typewriter text-[13px] text-[var(--th-ink)]">
                  <span className="w-14 shrink-0 text-[var(--th-label)]">{KIND_LABEL[t.table]}</span>
                  <span className="min-w-0 flex-1">{t.name}</span>
                  <select
                    value={t.place_id ?? ""}
                    onChange={(e) => void moveTo(t, e.target.value || null)}
                    className="typewriter border-b border-[var(--th-label)]/70 bg-transparent pb-0.5 text-[13px] text-[var(--th-ink)] focus:outline-none"
                  >
                    <option value="">Your desk</option>
                    {places.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* The bag: how much it holds, and what may go in it. */}
      {storyline && isOn(storyline.features, "bag") && things.some((t) => t.carryable !== null) && (
        <section className="paper grain mt-6 p-5">
          <div className="relative z-10">
            <p className={label}>THE BAG</p>
            <p className="mt-1 typewriter text-[13px] text-[var(--th-ink)]">
              The team carries the bag everywhere and can open what is in it from any place. Tick the
              things that are physical and could be carried; leave console records and computer files
              unticked. A player can only pick a thing up in the place where it is.
            </p>
            <label className="mt-3 flex items-center gap-3 typewriter text-[14px] text-[var(--th-ink)]">
              How many things fit in the bag
              <input
                type="number"
                min={0}
                max={20}
                value={storyline.bag_size ?? 3}
                onChange={(e) => void setBagSize(parseInt(e.target.value, 10))}
                className="w-16 border-b border-[var(--th-label)]/70 bg-transparent text-center text-[15px] focus:outline-none"
              />
            </label>
            <ul className="mt-3 space-y-1.5">
              {things
                .filter((t) => t.carryable !== null)
                .map((t) => (
                  <li key={`bag:${t.table}:${t.id}`}>
                    <label className="flex items-center gap-2 typewriter text-[13px] text-[var(--th-ink)]">
                      <input
                        type="checkbox"
                        checked={!!t.carryable}
                        onChange={(e) => void setCarryable(t, e.target.checked)}
                        className="h-4 w-4 accent-[var(--th-mark)]"
                      />
                      <span className="w-14 shrink-0 text-[var(--th-label)]">{KIND_LABEL[t.table]}</span>
                      <span>{t.name}</span>
                      <span className="text-[12px] text-[var(--th-label)]">· in {placeName(t.place_id)}</span>
                    </label>
                  </li>
                ))}
            </ul>
          </div>
        </section>
      )}

      <div className="mt-6 flex items-center justify-between">
        <p className={label}>PLACES</p>
        <button type="button" onClick={addPlace} className="btn btn-go btn-sm" disabled={!storylineId}>
          + NEW PLACE
        </button>
      </div>

      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {places.map((p) => {
          const isSelected = p.id === selectedId;
          return (
            <article
              key={p.id}
              className={`paper grain p-5 ${isSelected ? "ring-2 ring-[var(--th-mark)]" : ""}`}
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(isSelected ? null : p.id)}
                    className={`btn btn-sm ${isSelected ? "btn-primary" : "btn-ghost"}`}
                  >
                    {isSelected ? "PLACING PIN" : "PLACE PIN ON MAP"}
                  </button>
                  <button type="button" onClick={() => void remove(p)} className="btn btn-danger btn-sm">
                    DELETE
                  </button>
                </div>

                <div className="mt-3">
                  <p className={label}>NAME</p>
                  <input value={p.title} onChange={(e) => edit(p.id, { title: e.target.value })} className={field} />
                </div>
                <div className="mt-3">
                  <p className={label}>ONE LINE UNDER THE NAME</p>
                  <input
                    value={p.subtitle ?? ""}
                    onChange={(e) => edit(p.id, { subtitle: e.target.value || null })}
                    className={field}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 typewriter text-[13px] text-[var(--th-ink)]">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={p.has_interviews}
                      onChange={(e) => edit(p.id, { has_interviews: e.target.checked })}
                      className="h-4 w-4 accent-[var(--th-mark)]"
                    />
                    The interview rooms are here
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={p.has_requests}
                      onChange={(e) => edit(p.id, { has_requests: e.target.checked })}
                      className="h-4 w-4 accent-[var(--th-mark)]"
                    />
                    The request desk is here
                  </label>
                </div>

                {p.closes_after_beat_id !== undefined && (
                  <div className="mt-3">
                    <p className={label}>CLOSES AFTER</p>
                    <select
                      value={p.closes_after_beat_id ?? ""}
                      onChange={(e) => edit(p.id, { closes_after_beat_id: e.target.value || null })}
                      className="typewriter mt-1 w-full border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[13px] text-[var(--th-ink)] focus:outline-none"
                    >
                      <option value="">Never. It stays open.</option>
                      {beats.map((b) => (
                        <option key={b.id} value={b.id}>
                          Slide {b.sort_order}: {b.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <ImageDrop
                  className="mt-3"
                  label="PHOTOGRAPH ON ITS CARD"
                  value={p.image_url}
                  prefix={`places/${p.id}`}
                  onChange={(url) => edit(p.id, { image_url: url })}
                />

                <button
                  type="button"
                  onClick={() => void save(p)}
                  disabled={savingId === p.id}
                  className="btn btn-primary mt-4"
                >
                  {savingId === p.id ? "SAVING…" : "SAVE PLACE"}
                </button>

                {(
                  <div className="mt-5 border-t border-[var(--th-label)]/40 pt-4">
                    <p className={label}>WHAT IS IN THIS PLACE</p>
                    <p className="mt-1 typewriter text-[12px] text-[var(--th-ink)]">
                      Ticked things are here. Untick to send it back to the desk. Saved at once.
                    </p>
                    {things.length === 0 && (
                      <p className="mt-2 typewriter text-[13px] text-[var(--th-label)]">
                        This case has no files, scenes, locks or devices yet.
                      </p>
                    )}
                    <ul className="mt-2 space-y-1.5">
                      {things.map((t) => {
                        const here = t.place_id === p.id;
                        const elsewhere = !here && t.place_id;
                        return (
                          <li key={`${t.table}:${t.id}`}>
                            <label className="flex items-center gap-2 typewriter text-[13px] text-[var(--th-ink)]">
                              <input
                                type="checkbox"
                                checked={here}
                                onChange={() => void toggle(t, p.id)}
                                className="h-4 w-4 accent-[var(--th-mark)]"
                              />
                              <span className="w-14 shrink-0 text-[var(--th-label)]">{KIND_LABEL[t.table]}</span>
                              <span>{t.name}</span>
                              {elsewhere && (
                                <span className="text-[12px] text-[var(--th-label)]">
                                  · now in {placeName(t.place_id)}
                                </span>
                              )}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {places.length === 0 && storylineId && (
        <p className="typewriter py-12 text-center text-[13px] tracking-[0.1em] text-[var(--th-mute)]">
          NO PLACES YET. THIS CASE HAS NO MAP, AND EVERYTHING IS ON THE DESK.
        </p>
      )}
    </div>
  );
}
