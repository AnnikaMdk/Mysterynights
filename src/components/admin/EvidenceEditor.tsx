"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { Evidence, Folder, PinKind } from "@/lib/types";

const KINDS: PinKind[] = ["clue", "photo", "note"];

/**
 * Clues the admin writes. Players see the ones attached to a case file they've
 * been granted, and can pin them to their board.
 */
export default function EvidenceEditor() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [items, setItems] = useState<Evidence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [foldersRes, evidenceRes] = await Promise.all([
        supabase.from("folders").select("*").order("sort_order"),
        supabase.from("evidence").select("*").order("sort_order"),
      ]);

      const firstError = foldersRes.error ?? evidenceRes.error;
      if (firstError) {
        setError(firstError.message);
        setLoading(false);
        return;
      }

      setFolders((foldersRes.data ?? []) as Folder[]);
      setItems((evidenceRes.data ?? []) as Evidence[]);
      setLoading(false);
    })();
  }, []);

  async function addItem() {
    const nextOrder = items.length
      ? Math.max(...items.map((i) => i.sort_order)) + 1
      : 0;

    const { data, error } = await supabase
      .from("evidence")
      .insert({
        title: "New clue",
        body: "",
        kind: "clue",
        sort_order: nextOrder,
        folder_id: folders[0]?.id ?? null,
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the clue.");
      return;
    }
    setItems((prev) => [...prev, data as Evidence]);
  }

  function edit(id: string, patch: Partial<Evidence>) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  async function save(item: Evidence) {
    setSavingId(item.id);
    const { error } = await supabase
      .from("evidence")
      .update({
        title: item.title,
        body: item.body,
        image_url: item.image_url,
        kind: item.kind,
        folder_id: item.folder_id,
      })
      .eq("id", item.id);
    if (error) setError(error.message);
    setSavingId(null);
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this clue? Pins already made from it stay put."))
      return;
    setItems((prev) => prev.filter((i) => i.id !== id));
    const { error } = await supabase.from("evidence").delete().eq("id", id);
    if (error) setError(error.message);
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
        SORTING THE EVIDENCE…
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
          CLUES YOU WRITE HERE APPEAR IN A PLAYER&apos;S EVIDENCE DRAWER —
          <br className="hidden sm:block" /> BUT ONLY IF THEY HAVE THE CASE FILE
          IT&apos;S ATTACHED TO.
        </p>
        <button
          type="button"
          onClick={addItem}
          className="typewriter border border-[#5f8a3a]/60 px-3 py-1.5 text-[10px] tracking-[0.14em] text-[#9ecb6e] hover:bg-[#5f8a3a]/20"
        >
          + NEW CLUE
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <article key={item.id} className="paper grain p-5">
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="stamp rotate-[-4deg] text-[8px]">{item.kind}</span>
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
                  className="typewriter mt-1 w-full border-0 border-b border-[#6b5836]/70 bg-transparent pb-1 text-[14px] text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
                />
              </div>

              <div className="mt-3">
                <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                  WHAT IT SAYS
                </p>
                <textarea
                  value={item.body ?? ""}
                  rows={4}
                  onChange={(e) => edit(item.id, { body: e.target.value })}
                  className="dossier-body mt-1 w-full resize-y border border-[#6b5836]/50 bg-[#e8dcc4]/40 p-2 focus:border-[#7d1f16] focus:outline-none"
                />
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                    ATTACHED TO
                  </p>
                  <select
                    value={item.folder_id ?? ""}
                    onChange={(e) =>
                      edit(item.id, { folder_id: e.target.value || null })
                    }
                    className="typewriter mt-1 w-full border-b border-[#6b5836]/70 bg-transparent pb-1 text-[12px] text-[#2c231a] focus:outline-none"
                  >
                    <option value="">Everyone (no file)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.cover_label || f.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                    LOOKS LIKE
                  </p>
                  <select
                    value={item.kind}
                    onChange={(e) =>
                      edit(item.id, { kind: e.target.value as PinKind })
                    }
                    className="typewriter mt-1 w-full border-b border-[#6b5836]/70 bg-transparent pb-1 text-[12px] text-[#2c231a] focus:outline-none"
                  >
                    {KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ImageDrop
                className="mt-3"
                label="PHOTOGRAPH"
                value={item.image_url}
                prefix="evidence"
                onChange={(url) => edit(item.id, { image_url: url })}
              />

              <button
                type="button"
                onClick={() => save(item)}
                disabled={savingId === item.id}
                className="typewriter mt-4 border-2 border-[#7d1f16] px-5 py-2 text-[11px] tracking-[0.2em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:opacity-40"
              >
                {savingId === item.id ? "SAVING…" : "SAVE CLUE"}
              </button>
            </div>
          </article>
        ))}
      </div>

      {items.length === 0 && (
        <p className="typewriter py-12 text-center text-[11px] tracking-[0.16em] text-[#6b5f4a]">
          NO CLUES YET.
        </p>
      )}
    </div>
  );
}
