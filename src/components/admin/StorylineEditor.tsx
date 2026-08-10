"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { Storyline } from "@/lib/types";

/**
 * The cases players can pick from. A storyline holds folders, and folders
 * hold the pages people actually read.
 */
export default function StorylineEditor() {
  const [items, setItems] = useState<Storyline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    (async () => {
      const [storyRes, folderRes] = await Promise.all([
        supabase.from("storylines").select("*").order("sort_order"),
        supabase.from("folders").select("id, storyline_id"),
      ]);

      if (storyRes.error) {
        setError(storyRes.error.message);
        setLoading(false);
        return;
      }

      setItems((storyRes.data ?? []) as Storyline[]);

      const tally: Record<string, number> = {};
      for (const f of (folderRes.data ?? []) as { storyline_id: string | null }[]) {
        if (f.storyline_id) tally[f.storyline_id] = (tally[f.storyline_id] ?? 0) + 1;
      }
      setCounts(tally);
      setLoading(false);
    })();
  }, []);

  async function add() {
    const nextOrder = items.length
      ? Math.max(...items.map((i) => i.sort_order)) + 1
      : 1;

    const { data, error } = await supabase
      .from("storylines")
      .insert({ title: "Untitled case", blurb: "", sort_order: nextOrder })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the storyline.");
      return;
    }
    setItems((prev) => [...prev, data as Storyline]);
  }

  function edit(id: string, patch: Partial<Storyline>) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  async function save(item: Storyline) {
    setSavingId(item.id);
    const { error } = await supabase
      .from("storylines")
      .update({
        title: item.title,
        blurb: item.blurb,
        cover_image_url: item.cover_image_url,
        is_published: item.is_published,
      })
      .eq("id", item.id);
    if (error) setError(error.message);
    setSavingId(null);
  }

  async function remove(id: string) {
    if (
      !window.confirm(
        "Delete this storyline? Its files, pages, evidence and any cases played on it go too.",
      )
    )
      return;
    setItems((prev) => prev.filter((i) => i.id !== id));
    const { error } = await supabase.from("storylines").delete().eq("id", id);
    if (error) setError(error.message);
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
        OPENING THE CASE LIST…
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="typewriter text-[11px] leading-relaxed tracking-[0.14em] text-[#8a7b60]">
          PLAYERS PICK ONE OF THESE BEFORE THEY REACH THE TABLE.
          <br className="hidden sm:block" /> ONLY PUBLISHED CASES ARE OFFERED.
        </p>
        <button
          type="button"
          onClick={add}
          className="typewriter border border-[#5f8a3a]/60 px-3 py-1.5 text-[10px] tracking-[0.14em] text-[#9ecb6e] hover:bg-[#5f8a3a]/20"
        >
          + NEW STORYLINE
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <article key={item.id} className="paper grain p-5">
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                  {counts[item.id] ?? 0} FILE{(counts[item.id] ?? 0) === 1 ? "" : "S"}
                </span>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  className="typewriter border border-[#7d1f16]/70 px-2 py-0.5 text-[9px] tracking-[0.1em] text-[#7d1f16] hover:bg-[#7d1f16] hover:text-[#e8dcc4]"
                >
                  DELETE
                </button>
              </div>

              <div className="mt-3">
                <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                  TITLE
                </p>
                <input
                  value={item.title}
                  onChange={(e) => edit(item.id, { title: e.target.value })}
                  className="typewriter mt-1 w-full border-0 border-b border-[#6b5836]/70 bg-transparent pb-1 text-[15px] text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
                />
              </div>

              <div className="mt-3">
                <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                  THE HOOK PLAYERS SEE
                </p>
                <textarea
                  value={item.blurb ?? ""}
                  rows={3}
                  onChange={(e) => edit(item.id, { blurb: e.target.value })}
                  className="dossier-body mt-1 w-full resize-y border border-[#6b5836]/50 bg-[#e8dcc4]/40 p-2 focus:border-[#7d1f16] focus:outline-none"
                />
              </div>

              <ImageDrop
                className="mt-3"
                label="COVER"
                value={item.cover_image_url}
                prefix="storylines"
                onChange={(url) => edit(item.id, { cover_image_url: url })}
              />

              <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-[#2c231a]">
                <input
                  type="checkbox"
                  checked={item.is_published}
                  onChange={(e) => edit(item.id, { is_published: e.target.checked })}
                  className="h-4 w-4 accent-[#7d1f16]"
                />
                <span className="typewriter text-[10px] tracking-[0.14em]">
                  PUBLISHED — PLAYERS CAN PICK IT
                </span>
              </label>

              <button
                type="button"
                onClick={() => save(item)}
                disabled={savingId === item.id}
                className="typewriter mt-4 border-2 border-[#7d1f16] px-5 py-2 text-[11px] tracking-[0.2em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:opacity-40"
              >
                {savingId === item.id ? "SAVING…" : "SAVE"}
              </button>
            </div>
          </article>
        ))}
      </div>

      {items.length === 0 && (
        <p className="typewriter py-12 text-center text-[11px] tracking-[0.16em] text-[#6b5f4a]">
          NO STORYLINES YET.
        </p>
      )}
    </div>
  );
}
