"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { FEATURES, isOn, type FeatureKey, type FeatureMap } from "@/lib/features";
import type { Storyline } from "@/lib/types";

const label = "typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]";

/**
 * Every tool a player can be given, switched on or off per case.
 *
 * The list is src/lib/features.ts; a case stores only what has been changed
 * from the defaults, in storylines.features (schema-v62). A switch flipped
 * during a game reaches each player the next time they come back to their
 * screen.
 */
export default function FeaturesEditor() {
  const [storylines, setStorylines] = useState<(Storyline & { features?: FeatureMap })[]>([]);
  const [storylineId, setStorylineId] = useState("");
  const [saving, setSaving] = useState<FeatureKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase
      .from("storylines")
      .select("*")
      .order("sort_order")
      .then(({ data, error: e }) => {
        if (e) return setError(e.message);
        const rows = (data ?? []) as (Storyline & { features?: FeatureMap })[];
        setStorylines(rows);
        setStorylineId((cur) => cur || rows[0]?.id || "");
      });
  }, []);

  const storyline = storylines.find((s) => s.id === storylineId) ?? null;
  const missingColumn = storyline !== null && storyline.features === undefined;

  async function flip(key: FeatureKey, value: boolean) {
    if (!storyline) return;
    const next: FeatureMap = { ...(storyline.features ?? {}), [key]: value };
    setStorylines((prev) => prev.map((s) => (s.id === storyline.id ? { ...s, features: next } : s)));
    setSaving(key);
    const { error: e } = await supabase.from("storylines").update({ features: next }).eq("id", storyline.id);
    if (e) setError(e.message);
    setSaving(null);
  }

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
            onChange={(e) => setStorylineId(e.target.value)}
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
          Turn each tool on or off for this case. A tool that is off disappears from the players&apos;
          screens. You can change these during a game; each player sees the change the next time they
          come back to their screen.
        </p>
      </div>

      {missingColumn ? (
        <p className="mt-6 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 font-mono text-[13px] text-[var(--th-err)]">
          These switches need supabase/schema-v62.sql. Run it in the Supabase SQL editor first.
        </p>
      ) : (
        storyline && (
          <section className="paper grain mt-6 p-5">
            <ul className="relative z-10 grid gap-4">
              {FEATURES.map((f) => {
                const value = isOn(storyline.features, f.key);
                const changed = typeof storyline.features?.[f.key] === "boolean";
                return (
                  <li key={f.key}>
                    <label className="flex items-start gap-3 typewriter text-[15px] text-[var(--th-ink)]">
                      <input
                        type="checkbox"
                        checked={value}
                        disabled={saving === f.key}
                        onChange={(e) => void flip(f.key, e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[var(--th-mark)]"
                      />
                      <span>
                        {f.label}
                        <span className="ml-2 text-[12px] text-[var(--th-label)]">
                          {value ? "ON" : "OFF"}
                          {changed ? "" : " · default"}
                        </span>
                        <span className="block text-[13px] text-[var(--th-label)]">{f.help}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        )
      )}
    </div>
  );
}
