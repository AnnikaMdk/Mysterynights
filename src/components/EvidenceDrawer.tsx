"use client";

import { useEffect, useState } from "react";
import ImageLightbox from "@/components/ImageLightbox";
import { useSession } from "@/components/SessionProvider";
import { supabase } from "@/lib/supabase/client";
import type { Evidence, Folder } from "@/lib/types";

/**
 * The evidence the manager has released to this player.
 *
 * RLS does the filtering — anything not attached to a granted case file
 * simply doesn't come back.
 *
 * `onPin` is optional, and that is what lets this open on the desk as well as
 * on the board. Reading what you have been given is not the same act as
 * putting it on the wall, and evidence being visible only from the pinboard
 * meant a player who wanted to re-read a clue had to go somewhere they might
 * not want to be. Without a handler, the drawer is for looking at.
 */
export default function EvidenceDrawer({
  open,
  pinnedIds,
  onPin,
  onClose,
}: {
  open: boolean;
  /** Which are already on the board. Only meaningful alongside onPin. */
  pinnedIds?: Set<string>;
  /** Omit to open read-only, which is how the desk uses it. */
  onPin?: (item: Evidence) => void;
  onClose: () => void;
}) {
  const [enlarged, setEnlarged] = useState<Evidence | null>(null);
  const { session } = useSession();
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

      const allFolders = (foldersRes.data ?? []) as Folder[];
      const byId = Object.fromEntries(allFolders.map((f) => [f.id, f]));

      // Which folders belong to the case being played. An admin can read them
      // all, so without this the manager's drawer fills with another
      // storyline's clues.
      const storylineId = session?.storyline_id ?? null;
      const mine = new Set(
        allFolders
          .filter((f) => !storylineId || f.storyline_id === storylineId)
          .map((f) => f.id),
      );

      const evidence = ((evidenceRes.data ?? []) as Evidence[]).filter((e) => {
        // Evidence with no folder is admin-only by policy and belongs to no
        // case, so it has no place on a desk mid-game.
        if (!e.folder_id) return !storylineId;
        return mine.has(e.folder_id);
      });

      setItems(evidence);
      setFolders(byId);
      setLoading(false);
    })();
  }, [open, session?.storyline_id]);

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

      {/* The drawer itself follows the theme; the paper inside it does not.
          paper-noir used to sit here, on the whole panel, which dragged the
          chrome back to 1947 along with the cards — a filing drawer in a CIA
          terminal should be part of the terminal. It has moved down to each
          card, where the argument for it actually holds: a clue is a thing
          somebody wrote and put in the file, and that is true in any century. */}
      <aside className="fixed inset-y-0 right-0 z-[66] flex w-full max-w-md translate-x-0 flex-col border-l border-[var(--th-line)] bg-[var(--th-night-soft)] shadow-[-20px_0_60px_rgba(0,0,0,.8)] duration-300 animate-[riseIn_.3s_ease-out]">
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
                const already = pinnedIds?.has(item.id) ?? false;
                const folder = item.folder_id ? folders[item.folder_id] : null;

                return (
                  <li key={item.id} className="paper-noir paper grain p-4">
                    <div className="relative z-10 flex gap-3">
                      {item.image_url && (
                        // A photograph of a thing is unreadable at eighty
                        // pixels. A button rather than an image with a click
                        // handler, so it is reachable by keyboard and says
                        // what it does.
                        <button
                          type="button"
                          onClick={() => setEnlarged(item)}
                          aria-label={`Enlarge the photograph of ${item.title}`}
                          className="group relative h-20 w-20 shrink-0 overflow-hidden border-[3px] border-[var(--th-note)]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image_url}
                            alt=""
                            className="h-full w-full object-cover grayscale transition duration-300 group-hover:grayscale-0"
                          />
                          <span className="typewriter absolute inset-x-0 bottom-0 bg-[var(--th-night)]/75 py-0.5 text-center text-[7px] tracking-[0.14em] text-[var(--th-text)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                            ENLARGE
                          </span>
                        </button>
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
                        {onPin && (
                          <button
                            type="button"
                            onClick={() => onPin(item)}
                            disabled={already}
                            className="btn btn-primary btn-sm mt-2"
                          >
                            {already ? "ON THE BOARD" : "PIN IT"}
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {enlarged?.image_url && (
        <ImageLightbox
          src={enlarged.image_url}
          caption={enlarged.title}
          label={
            enlarged.folder_id
              ? (folders[enlarged.folder_id]?.cover_label ??
                folders[enlarged.folder_id]?.title ??
                null)
              : null
          }
          onClose={() => setEnlarged(null)}
        />
      )}
    </>
  );
}
