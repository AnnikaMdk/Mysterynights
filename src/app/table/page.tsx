"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import DeskFolder from "@/components/DeskFolder";
import type { Folder } from "@/lib/types";

export default function TablePage() {
  const { settings } = useSettings();
  const { player, isAdmin, loading: sessionLoading } = useSession();

  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [justArrived, setJustArrived] = useState<Set<string>>(new Set());
  const folderIdsRef = useRef<Set<string>>(new Set());

  const loadFolders = useCallback(async (playerId: string) => {
    const { data, error } = await supabase
      .from("player_access")
      .select("folder:folders(*)")
      .eq("player_id", playerId);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as unknown as { folder: Folder | null }[];
    const next = rows
      .map((r) => r.folder)
      .filter((f): f is Folder => Boolean(f))
      .sort((a, b) => a.sort_order - b.sort_order);

    folderIdsRef.current = new Set(next.map((f) => f.id));
    setFolders(next);
    setLoading(false);
  }, []);

  // Initial load + realtime subscription on this player's access rows.
  useEffect(() => {
    if (!player) return;

    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFolders(player.id);

    const channel = supabase
      .channel(`player-access:${player.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "player_access",
          filter: `player_id=eq.${player.id}`,
        },
        async (payload) => {
          if (payload.eventType === "INSERT") {
            const folderId = (payload.new as { folder_id: string }).folder_id;
            if (folderIdsRef.current.has(folderId)) return;

            const { data } = await supabase
              .from("folders")
              .select("*")
              .eq("id", folderId)
              .single();

            if (!data) return;
            folderIdsRef.current.add(folderId);
            setFolders((prev) =>
              [...prev, data as Folder].sort((a, b) => a.sort_order - b.sort_order),
            );
            setJustArrived((prev) => new Set(prev).add(folderId));
          }

          if (payload.eventType === "DELETE") {
            const folderId = (payload.old as { folder_id?: string }).folder_id;
            if (!folderId) {
              // replica identity wasn't full — fall back to a refetch
              loadFolders(player.id);
              return;
            }
            folderIdsRef.current.delete(folderId);
            setFolders((prev) => prev.filter((f) => f.id !== folderId));
          }
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [player, loadFolders]);

  const busy = sessionLoading || (loading && !!player);

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 pr-16 sm:px-6 sm:py-14 sm:pr-20">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#8a6a2e]/30 pb-4">
          <div>
            <p className="typewriter text-[10px] tracking-[0.32em] text-[#8a7b60]">
              THE TABLE
            </p>
            <h1 className="typewriter mt-1 text-xl leading-tight tracking-[0.14em] text-[#e8dcc4] sm:text-3xl sm:tracking-[0.16em]">
              {player ? `EVENING, ${player.name.toUpperCase()}` : "…"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="flex items-center gap-2 font-mono text-[10px] text-[#8a7b60]">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  live ? "animate-pulse bg-[#5f8a3a]" : "bg-[#7d1f16]"
                }`}
              />
              {live ? "LIVE" : "OFFLINE"}
            </span>
            {isAdmin && (
              <Link
                href="/manager"
                className="typewriter border border-[#7d1f16] px-3 py-2 text-[10px] tracking-[0.18em] text-[#b4231a] transition hover:bg-[#7d1f16]/20"
              >
                CONTROL ROOM
              </Link>
            )}
            <Link
              href="/pinboard"
              className="typewriter border border-[#8a6a2e] px-4 py-2 text-[10px] tracking-[0.2em] text-[#d8b268] transition hover:bg-[#8a6a2e]/20 hover:text-[#ffe9bd] sm:text-[11px] sm:tracking-[0.22em]"
            >
              PINBOARD ›
            </Link>
          </div>
        </header>

        {error && (
          <p className="mt-8 font-mono text-xs text-[#b4231a]">
            {error} — have you run supabase/schema-v2.sql?
          </p>
        )}

        {busy ? (
          <p className="typewriter mt-24 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
            SEARCHING THE DRAWER…
          </p>
        ) : folders.length === 0 ? (
          <div className="mt-20 flex flex-col items-center text-center">
            <div className="paper grain animate-[riseIn_.6s_ease-out] w-full max-w-md rotate-[-1deg] p-7 shadow-[0_20px_50px_rgba(0,0,0,.8)] sm:p-8">
              <div className="relative z-10">
                <p className="typewriter text-[10px] tracking-[0.26em] text-[#6b5836]">
                  NOTE, LEFT ON THE DESK
                </p>
                <p className="dossier-body mt-4">
                  {
                    "Nothing has been released to you yet.\n\nThe table stays as it is until the manager opens a\ndrawer. When they do, it will appear here — you\nwon't need to do anything."
                  }
                </p>
                <p className="typewriter mt-6 text-[10px] tracking-[0.2em] text-[#7d1f16]">
                  — THE HOUSE
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-12 flex flex-wrap items-start justify-center gap-x-8 gap-y-14 sm:mt-14 sm:justify-start sm:gap-x-10 sm:gap-y-16">
            {folders.map((folder, i) => (
              <DeskFolder
                key={folder.id}
                folder={folder}
                index={i}
                isNew={justArrived.has(folder.id)}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
