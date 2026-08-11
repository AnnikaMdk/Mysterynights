"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { playSfx, SFX } from "@/lib/sfx";
import { useSettings } from "@/lib/settings";
import type { FloorPlan, FloorPlanHotspotPublic } from "@/lib/types";

type Reveal = {
  hotspotId: string;
  label: string;
  text: string | null;
  correct: boolean;
  loading: boolean;
};

/**
 * The clickable scene. Regions are percentages of the image, so they track
 * it at any size instead of being pinned to one pixel layout.
 *
 * Correctness never travels to this component as data — hotspots only carry
 * a label and a region. Each click calls search_hotspot() on the server and
 * renders back whatever it returns. That function is the only place in the
 * system that knows which spot is right.
 */
export default function FloorPlanScene({
  plan,
  hotspots,
  alreadyFound,
}: {
  plan: FloorPlan;
  hotspots: FloorPlanHotspotPublic[];
  /** From this player's own attempt history — just for the banner. */
  alreadyFound: boolean;
}) {
  const { settings } = useSettings();
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [found, setFound] = useState(alreadyFound);
  const [triedIds, setTriedIds] = useState<Set<string>>(new Set());
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setReveal(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function search(spot: FloorPlanHotspotPublic) {
    setReveal({ hotspotId: spot.id, label: spot.label, text: null, correct: false, loading: true });

    const { data, error } = await supabase
      .rpc("search_hotspot", { p_hotspot_id: spot.id })
      .single<{ is_correct: boolean; response_text: string }>();

    if (error || !data) {
      setReveal({
        hotspotId: spot.id,
        label: spot.label,
        text: error?.message ?? "Could not search that.",
        correct: false,
        loading: false,
      });
      return;
    }

    setTriedIds((prev) => new Set(prev).add(spot.id));
    setReveal({
      hotspotId: spot.id,
      label: spot.label,
      text: data.response_text,
      correct: data.is_correct,
      loading: false,
    });

    if (data.is_correct) {
      setFound(true);
      if (settings.sfx) playSfx(SFX.pageFlip, settings.volume);
    }
  }

  return (
    // w-full matters: the page centres this as a flex item, which would
    // otherwise shrink it to its content and leave the scene tiny — the
    // inner max-w-2xl is what actually caps the width.
    <div className="flex w-full flex-col items-center">
      {found && (
        <p className="typewriter mb-4 border border-[#5f8a3a]/60 bg-[#5f8a3a]/15 px-4 py-2 text-center text-[11px] tracking-[0.16em] text-[#9ecb6e]">
          FOUND IT. THE GAME MANAGER HAS BEEN NOTIFIED — WAIT FOR THEM TO
          FOLLOW UP.
        </p>
      )}

      <div
        ref={sceneRef}
        className="relative w-full max-w-2xl overflow-hidden rounded-sm border-4 border-[#0e1e2b] shadow-[0_30px_70px_rgba(0,0,0,.85)]"
        style={{ aspectRatio: "4 / 3" }}
      >
        {/* Blueprint background — swapped for plan.image_url once real art exists */}
        {plan.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={plan.image_url}
            alt={plan.title}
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

        <div aria-hidden className="grain pointer-events-none absolute inset-0 opacity-40" />

        {!plan.image_url && (
          <p className="typewriter pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-[10px] tracking-[0.2em] text-[#5c7d94]">
            PLACEHOLDER BLUEPRINT — REAL ART TO COME
          </p>
        )}

        {/* Hotspots */}
        {hotspots.map((spot) => {
          const tried = triedIds.has(spot.id);
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => search(spot)}
              aria-label={`Search ${spot.label}`}
              style={{
                left: `${spot.x}%`,
                top: `${spot.y}%`,
                width: `${spot.w}%`,
                height: `${spot.h}%`,
              }}
              className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-sm border transition ${
                tried
                  ? "border-[#5c7d94]/50 bg-[#5c7d94]/5"
                  : "border-[#9fc4dd]/0 bg-[#9fc4dd]/0 hover:border-[#9fc4dd]/70 hover:bg-[#9fc4dd]/10"
              }`}
            >
              <span className="typewriter pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-sm bg-black/80 px-2 py-0.5 text-[8px] tracking-[0.14em] text-[#9fc4dd] opacity-0 transition-opacity group-hover:opacity-100">
                {spot.label}
              </span>
              {tried && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#5c7d94]"
                />
              )}
            </button>
          );
        })}
      </div>

      <p className="typewriter mt-4 text-[9px] tracking-[0.18em] text-[#6b5f4a]">
        CLICK A PART OF THE ROOM TO SEARCH IT
      </p>

      {/* Reveal */}
      {reveal && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="paper grain animate-[riseIn_.3s_ease-out] w-full max-w-sm rotate-[-0.5deg] p-6 shadow-[0_24px_60px_rgba(0,0,0,.9)]">
            <div className="relative z-10">
              <div className="flex items-start justify-between gap-3 border-b border-[#6b5836]/50 pb-2">
                <h2 className="typewriter text-sm tracking-[0.18em] text-[#2c231a]">
                  {reveal.label.toUpperCase()}
                </h2>
                <button
                  type="button"
                  onClick={() => setReveal(null)}
                  aria-label="Close"
                  className="typewriter text-lg leading-none text-[#6b5836] hover:text-[#7d1f16]"
                >
                  ✕
                </button>
              </div>

              <div className="mt-4">
                {reveal.loading ? (
                  <p className="typewriter text-[11px] tracking-[0.2em] text-[#6b5836]">
                    SEARCHING…
                  </p>
                ) : (
                  <>
                    {reveal.correct && (
                      <span className="stamp mb-3 inline-block rotate-[-6deg] text-[10px]">
                        Found it
                      </span>
                    )}
                    <p className="dossier-body">{reveal.text}</p>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setReveal(null)}
                className="typewriter mt-5 border-2 border-[#7d1f16] px-5 py-2 text-[11px] tracking-[0.2em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4]"
              >
                KEEP LOOKING
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
