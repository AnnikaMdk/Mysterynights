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
  const { player, session, isAdmin, loading: sessionLoading } = useSession();

  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [justArrived, setJustArrived] = useState<Set<string>>(new Set());
  const seenRef = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);

  /**
   * A file reaches the desk two ways: released to the whole case, or handed
   * to this player alone. Either is enough, so the desk is the union.
   */
  const loadFolders = useCallback(async (sessionId: string, playerId: string) => {
    const [groupRes, personalRes] = await Promise.all([
      supabase
        .from("session_access")
        .select("folder:folders(*)")
        .eq("session_id", sessionId),
      supabase
        .from("player_access")
        .select("folder:folders(*)")
        .eq("player_id", playerId),
    ]);

    const failure = groupRes.error ?? personalRes.error;
    if (failure) {
      setError(failure.message);
      setLoading(false);
      return;
    }

    const rows = [
      ...(groupRes.data ?? []),
      ...(personalRes.data ?? []),
    ] as unknown as { folder: Folder | null }[];

    const unique = new Map<string, Folder>();
    for (const r of rows) if (r.folder) unique.set(r.folder.id, r.folder);

    const next = [...unique.values()].sort((a, b) => a.sort_order - b.sort_order);

    // Anything that wasn't here a moment ago gets the arrival animation.
    if (!firstLoad.current) {
      const fresh = next.filter((f) => !seenRef.current.has(f.id)).map((f) => f.id);
      if (fresh.length) setJustArrived((prev) => new Set([...prev, ...fresh]));
    }
    firstLoad.current = false;
    seenRef.current = new Set(next.map((f) => f.id));

    setFolders(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!session || !player) return;

    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFolders(session.id, player.id);

    // Refetch on any grant change rather than patching state by hand — two
    // sources feeding one list makes incremental updates easy to get wrong.
    const channel = supabase
      .channel(`desk:${session.id}:${player.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_access",
          filter: `session_id=eq.${session.id}`,
        },
        () => loadFolders(session.id, player.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "player_access",
          filter: `player_id=eq.${player.id}`,
        },
        () => loadFolders(session.id, player.id),
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, player, loadFolders]);

  const busy = sessionLoading || (loading && !!session);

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
              THE TABLE{session ? ` · ${session.name.toUpperCase()}` : ""}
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
            {error} — have you run supabase/schema-v3.sql and schema-v3b.sql?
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
