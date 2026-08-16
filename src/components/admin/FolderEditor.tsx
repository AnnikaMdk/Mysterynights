"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { Folder, FolderPage, Storyline } from "@/lib/types";

/**
 * Build the files players see on the table: a folder, and the pages of
 * information inside it.
 */
export default function FolderEditor() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [storylines, setStorylines] = useState<Storyline[]>([]);
  const [storyFilter, setStoryFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pages, setPages] = useState<FolderPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingPageId, setSavingPageId] = useState<string | null>(null);

  const selected = folders.find((f) => f.id === selectedId) ?? null;

  // Derived rather than cleared in an effect, so pages from the previously
  // selected folder can never flash while the new fetch is in flight.
  const visiblePages = selectedId
    ? pages
        .filter((p) => p.folder_id === selectedId)
        .sort((a, b) => a.page_order - b.page_order)
    : [];

  const loadFolders = useCallback(async () => {
    const { data, error } = await supabase
      .from("folders")
      .select("*")
      .order("sort_order");

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    const rows = (data ?? []) as Folder[];
    setFolders(rows);
    setSelectedId((prev) => prev ?? rows[0]?.id ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFolders();
  }, [loadFolders]);

  useEffect(() => {
    supabase
      .from("storylines")
      .select("*")
      .order("sort_order")
      .then(({ data }) => setStorylines((data ?? []) as Storyline[]));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    supabase
      .from("folder_pages")
      .select("*")
      .eq("folder_id", selectedId)
      .order("page_order")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setPages((data ?? []) as FolderPage[]);
      });
  }, [selectedId]);

  // ---- folders ----------------------------------------------------------

  async function addFolder() {
    const nextOrder = folders.length
      ? Math.max(...folders.map((f) => f.sort_order)) + 1
      : 1;

    const { data, error } = await supabase
      .from("folders")
      .insert({
        title: "NEW FILE",
        subject: "",
        kind: "person",
        cover_label: "NEW FILE",
        sort_order: nextOrder,
        storyline_id:
          storyFilter !== "all" ? storyFilter : (storylines[0]?.id ?? null),
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the folder.");
      return;
    }
    setFolders((prev) => [...prev, data as Folder]);
    setSelectedId((data as Folder).id);
  }

  async function updateFolder(patch: Partial<Folder>) {
    if (!selected) return;
    setFolders((prev) =>
      prev.map((f) => (f.id === selected.id ? { ...f, ...patch } : f)),
    );
    const { error } = await supabase
      .from("folders")
      .update(patch)
      .eq("id", selected.id);
    if (error) setError(error.message);
  }

  async function deleteFolder() {
    if (!selected) return;
    if (
      !window.confirm(
        `Delete "${selected.title}" and all of its pages? This can't be undone.`,
      )
    )
      return;

    const { error } = await supabase.from("folders").delete().eq("id", selected.id);
    if (error) {
      setError(error.message);
      return;
    }
    setFolders((prev) => prev.filter((f) => f.id !== selected.id));
    setSelectedId(null);
  }

  // ---- pages ------------------------------------------------------------

  async function addPage() {
    if (!selected) return;
    const nextOrder = visiblePages.length
      ? Math.max(...visiblePages.map((p) => p.page_order)) + 1
      : 0;

    const { data, error } = await supabase
      .from("folder_pages")
      .insert({
        folder_id: selected.id,
        page_order: nextOrder,
        heading: "NEW PAGE",
        content: "",
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not add the page.");
      return;
    }
    setPages((prev) => [...prev, data as FolderPage]);
  }

  function editPage(id: string, patch: Partial<FolderPage>) {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async function savePage(page: FolderPage) {
    setSavingPageId(page.id);
    const { error } = await supabase
      .from("folder_pages")
      .update({
        heading: page.heading,
        content: page.content,
        image_url: page.image_url,
      })
      .eq("id", page.id);
    if (error) setError(error.message);
    setSavingPageId(null);
  }

  async function deletePage(id: string) {
    if (!window.confirm("Delete this page?")) return;
    setPages((prev) => prev.filter((p) => p.id !== id));
    const { error } = await supabase.from("folder_pages").delete().eq("id", id);
    if (error) setError(error.message);
  }

  async function movePage(page: FolderPage, direction: -1 | 1) {
    const sorted = visiblePages;
    const index = sorted.findIndex((p) => p.id === page.id);
    const swap = sorted[index + direction];
    if (!swap) return;

    // page_order is unique per folder, so park one row out of the way first.
    const parking = -1 - index;
    await supabase.from("folder_pages").update({ page_order: parking }).eq("id", page.id);
    await supabase
      .from("folder_pages")
      .update({ page_order: page.page_order })
      .eq("id", swap.id);
    const { error } = await supabase
      .from("folder_pages")
      .update({ page_order: swap.page_order })
      .eq("id", page.id);

    if (error) {
      setError(error.message);
      return;
    }

    setPages((prev) =>
      prev.map((p) => {
        if (p.id === page.id) return { ...p, page_order: swap.page_order };
        if (p.id === swap.id) return { ...p, page_order: page.page_order };
        return p;
      }),
    );
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
        OPENING THE CABINET…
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
        {/* Folder list */}
        <aside>
          <div className="flex items-center justify-between">
            <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
              FILES
            </p>
            <button
              type="button"
              onClick={addFolder}
              className="btn btn-go btn-sm"
            >
              + NEW FILE
            </button>
          </div>

          {storylines.length > 1 && (
            <select
              value={storyFilter}
              onChange={(e) => setStoryFilter(e.target.value)}
              className="typewriter mt-3 w-full border border-[#4a3a2a] bg-[#0d0b09] px-2 py-1.5 text-[11px] text-[#d8b268] focus:outline-none"
            >
              <option value="all">All storylines</option>
              {storylines.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          )}

          <ul className="mt-3 grid gap-1.5">
            {folders
              .filter(
                (f) => storyFilter === "all" || f.storyline_id === storyFilter,
              )
              .map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className={`w-full border px-3 py-2 text-left transition ${
                    f.id === selectedId
                      ? "border-[#d8b268] bg-[#8a6a2e]/20"
                      : "border-[#4a3a2a] hover:border-[#8a6a2e]"
                  }`}
                >
                  <span className="typewriter block text-[12px] leading-tight tracking-[0.08em] text-[#e8dcc4]">
                    {f.cover_label || f.title}
                  </span>
                  <span className="font-mono text-[9px] text-[#6b5f4a]">
                    {f.subject || "—"}
                  </span>
                </button>
              </li>
            ))}
            {folders.length === 0 && (
              <li className="typewriter py-6 text-center text-[10px] tracking-[0.16em] text-[#6b5f4a]">
                NO FILES YET
              </li>
            )}
          </ul>
        </aside>

        {/* Editor */}
        <section>
          {!selected ? (
            <p className="typewriter mt-10 text-center text-[11px] tracking-[0.18em] text-[#6b5f4a]">
              PICK A FILE, OR START A NEW ONE.
            </p>
          ) : (
            <>
              <div className="paper grain p-5 sm:p-6">
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="typewriter text-[10px] tracking-[0.24em] text-[#6b5836]">
                      FILE DETAILS
                    </p>
                    <button
                      type="button"
                      onClick={deleteFolder}
                      className="btn btn-danger btn-sm"
                    >
                      DELETE FILE
                    </button>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field
                      label="TITLE (SHOWN AT THE TOP OF THE DOSSIER)"
                      value={selected.title}
                      onChange={(v) => updateFolder({ title: v })}
                    />
                    <Field
                      label="LABEL ON THE FOLDER TAB"
                      value={selected.cover_label ?? ""}
                      onChange={(v) => updateFolder({ cover_label: v })}
                    />
                    <Field
                      label="PERSON OR TOPIC"
                      value={selected.subject ?? ""}
                      onChange={(v) => updateFolder({ subject: v })}
                    />
                    <div>
                      <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                        PART OF WHICH STORYLINE
                      </p>
                      <select
                        value={selected.storyline_id ?? ""}
                        onChange={(e) =>
                          updateFolder({ storyline_id: e.target.value || null })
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

                    <div>
                      <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                        KIND
                      </p>
                      <select
                        value={selected.kind}
                        onChange={(e) =>
                          updateFolder({ kind: e.target.value as Folder["kind"] })
                        }
                        className="typewriter mt-1 w-full border-b border-[#6b5836]/70 bg-transparent pb-1 text-[13px] text-[#2c231a] focus:outline-none"
                      >
                        <option value="person">Subject file (a person)</option>
                        <option value="topic">Case file (a topic)</option>
                      </select>
                    </div>
                  </div>

                  {/* Not every person file is a name you can put forward —
                      second interviews are person files too, and offering
                      both halves of one suspect asks a question nobody meant
                      to ask. */}
                  {selected.kind === "person" && (
                    <label className="mt-4 flex cursor-pointer items-start gap-2 text-[12px] text-[#2c231a]">
                      <input
                        type="checkbox"
                        checked={selected.is_suspect}
                        onChange={(e) =>
                          updateFolder({ is_suspect: e.target.checked })
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#7d1f16]"
                      />
                      <span>
                        <span className="typewriter block text-[10px] tracking-[0.14em]">
                          CAN BE ACCUSED
                        </span>
                        <span className="typewriter block text-[9px] leading-relaxed tracking-[0.1em] text-[#6b5836]">
                          OFFERED AS A NAME ON THE ACCUSATION FORM
                        </span>
                      </span>
                    </label>
                  )}
                </div>
              </div>

              {/* Pages */}
              <div className="mt-6 flex items-center justify-between">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
                  PAGES · {visiblePages.length}
                </p>
                <button
                  type="button"
                  onClick={addPage}
                  className="btn btn-go btn-sm"
                >
                  + ADD PAGE
                </button>
              </div>

              <div className="mt-3 grid gap-4">
                {visiblePages.map((page, i, arr) => (
                    <article key={page.id} className="paper grain p-5">
                      <div className="relative z-10">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                            PAGE {i + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => movePage(page, -1)}
                              disabled={i === 0}
                              aria-label="Move page up"
                              className="btn btn-ghost btn-sm px-2"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => movePage(page, 1)}
                              disabled={i === arr.length - 1}
                              aria-label="Move page down"
                              className="btn btn-ghost btn-sm px-2"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePage(page.id)}
                              className="btn btn-danger btn-sm ml-2"
                            >
                              DELETE
                            </button>
                          </div>
                        </div>

                        <Field
                          className="mt-3"
                          label="HEADING"
                          value={page.heading ?? ""}
                          onChange={(v) => editPage(page.id, { heading: v })}
                        />

                        <div className="mt-3">
                          <p className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                            INFORMATION ON THIS PAGE
                          </p>
                          <textarea
                            value={page.content ?? ""}
                            rows={8}
                            onChange={(e) =>
                              editPage(page.id, { content: e.target.value })
                            }
                            placeholder={"Line breaks are kept.\nUse █ for redactions."}
                            className="dossier-body mt-1 w-full resize-y border border-[#6b5836]/50 bg-[#e8dcc4]/40 p-2 focus:border-[#7d1f16] focus:outline-none"
                          />
                        </div>

                        <ImageDrop
                          className="mt-3"
                          label="PHOTOGRAPH ON THIS PAGE"
                          value={page.image_url}
                          prefix={`pages/${page.folder_id}`}
                          onChange={(url) => editPage(page.id, { image_url: url })}
                        />

                        <button
                          type="button"
                          onClick={() => savePage(page)}
                          disabled={savingPageId === page.id}
                          className="btn btn-primary mt-4"
                        >
                          {savingPageId === page.id ? "SAVING…" : "SAVE PAGE"}
                        </button>
                      </div>
                    </article>
                  ))}

                {visiblePages.length === 0 && (
                  <p className="typewriter py-8 text-center text-[11px] tracking-[0.16em] text-[#6b5f4a]">
                    NO PAGES YET. ADD ONE — THAT&apos;S WHAT PLAYERS WILL READ.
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
 * Enter — otherwise every keystroke on a folder detail would be a round trip.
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

  // Follow the source of truth whenever we're not the one editing.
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
