"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Evidence, Folder } from "@/lib/types";

/**
 * The evidence the manager has released to this player, ready to be pinned.
 * RLS does the filtering — anything not attached to a granted case file simply
 * doesn't come back.
 */
export default function EvidenceDrawer({
  open,
  pinnedIds,
  onPin,
  onClose,
}: {
  open: boolean;
  pinnedIds: Set<string>;
  onPin: (item: Evidence) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState<Evidence[]>([]);
  const [folders, setFolders] = useState<Record<string, Folder>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;

    (async () => {
      setLoading(true);
      const [evidenceRes, foldersRes] = await Promise.all([
        supabase.from("evidence").select("*").order("sort_order"),
        supabase.from("folders").select("*"),
      ]);

      setItems((evidenceRes.data ?? []) as Evidence[]);
      setFolders(
        Object.fromEntries(
          ((foldersRes.data ?? []) as Folder[]).map((f) => [f.id, f]),
        ),
      );
      setLoading(false);
    })();
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close evidence drawer"
        onClick={onClose}
        className="fixed inset-0 z-[65] cursor-default bg-black/60"
      />

      {/* paper-noir: evidence is paper somebody put in the file, the same as
          a note. The drawer it lives in keeps the 1947 stock under every
          theme — see the block of that name in globals.css. */}
      <aside className="paper-noir fixed inset-y-0 right-0 z-[66] flex w-full max-w-md translate-x-0 flex-col border-l border-[var(--th-brass)]/40 bg-[#12100d] shadow-[-20px_0_60px_rgba(0,0,0,.8)] duration-300 animate-[riseIn_.3s_ease-out]">
        <header className="flex items-center justify-between gap-3 border-b border-[var(--th-brass)]/30 px-5 py-4">
          <div>
            <p className="typewriter text-[10px] tracking-[0.28em] text-[var(--th-mute-warm)]">
              EVIDENCE RELEASED TO YOU
            </p>
            <h2 className="typewriter mt-0.5 text-lg tracking-[0.14em] text-[var(--th-text-bright)]">
              THE DRAWER
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="typewriter text-xl leading-none text-[var(--th-mute-warm)] hover:text-[var(--th-brass-lit)]"
          >
            ✕
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="typewriter mt-10 text-center text-xs tracking-[0.3em] text-[var(--th-mute)]">
              CHECKING THE DRAWER…
            </p>
          ) : items.length === 0 ? (
            <p className="typewriter mt-10 text-center text-[11px] leading-relaxed tracking-[0.16em] text-[var(--th-mute)]">
              NOTHING IN HERE YET.
              <br />
              <br />
              EVIDENCE SHOWS UP WHEN THE MANAGER WRITES IT AND GIVES YOU THE
              CASE FILE IT BELONGS TO.
            </p>
          ) : (
            <ul className="grid gap-3">
              {items.map((item) => {
                const already = pinnedIds.has(item.id);
                const folder = item.folder_id ? folders[item.folder_id] : null;

                return (
                  <li key={item.id} className="paper grain p-4">
                    <div className="relative z-10 flex gap-3">
                      {item.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_url}
                          alt=""
                          className="h-20 w-20 shrink-0 border-[3px] border-[#efe6cf] object-cover grayscale"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="typewriter text-[9px] tracking-[0.16em] text-[var(--th-label)]">
                          {folder ? folder.cover_label ?? folder.title : "GENERAL"}
                        </p>
                        <p className="typewriter mt-0.5 text-[13px] leading-tight text-[var(--th-ink)]">
                          {item.title}
                        </p>
                        {item.body && (
                          <p className="dossier-body mt-1 line-clamp-3 text-[10px]">
                            {item.body}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => onPin(item)}
                          disabled={already}
                          className="btn btn-primary btn-sm mt-2"
                        >
                          {already ? "ON THE BOARD" : "PIN IT"}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
