"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Folder, Player } from "@/lib/types";

/** `${playerId}:${folderId}` for every granted pair. */
type AccessSet = Set<string>;

const key = (playerId: string, folderId: string) => `${playerId}:${folderId}`;

export default function ManagerBoard({ email }: { email: string }) {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [access, setAccess] = useState<AccessSet>(new Set());
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [playersRes, foldersRes, accessRes] = await Promise.all([
      supabase.from("players").select("*").order("created_at"),
      supabase.from("folders").select("*").order("sort_order"),
      supabase.from("player_access").select("player_id, folder_id"),
    ]);

    const firstError =
      playersRes.error ?? foldersRes.error ?? accessRes.error ?? null;
    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    setPlayers((playersRes.data ?? []) as Player[]);
    setFolders((foldersRes.data ?? []) as Folder[]);
    setAccess(
      new Set(
        (accessRes.data ?? []).map((r: { player_id: string; folder_id: string }) =>
          key(r.player_id, r.folder_id),
        ),
      ),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(playerId: string, folderId: string) {
    const k = key(playerId, folderId);
    const granted = access.has(k);

    // Optimistic — the player's desk updates over Realtime either way.
    setAccess((prev) => {
      const next = new Set(prev);
      if (granted) next.delete(k);
      else next.add(k);
      return next;
    });
    setPending((prev) => new Set(prev).add(k));
    setError(null);

    const { error } = granted
      ? await supabase
          .from("player_access")
          .delete()
          .eq("player_id", playerId)
          .eq("folder_id", folderId)
      : await supabase
          .from("player_access")
          .insert({ player_id: playerId, folder_id: folderId });

    if (error) {
      // Roll back.
      setAccess((prev) => {
        const next = new Set(prev);
        if (granted) next.add(k);
        else next.delete(k);
        return next;
      });
      setError(error.message);
    }

    setPending((prev) => {
      const next = new Set(prev);
      next.delete(k);
      return next;
    });
  }

  async function setAll(playerId: string, grant: boolean) {
    for (const folder of folders) {
      const has = access.has(key(playerId, folder.id));
      if (has !== grant) await toggle(playerId, folder.id);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/manager/login");
    router.refresh();
  }

  return (
    <main className="relative min-h-screen bg-[#0d0b09] px-5 py-10">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#241c14_0%,#0c0a08_60%,#050403_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#8a6a2e]/30 pb-4">
          <div>
            <p className="typewriter text-[10px] tracking-[0.35em] text-[#8a7b60]">
              CONTROL ROOM
            </p>
            <h1 className="typewriter mt-1 text-2xl tracking-[0.16em] text-[#e8dcc4]">
              WHO SEES WHAT
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] text-[#6b5f4a]">{email}</span>
            <Link
              href="/table"
              className="typewriter border border-[#8a6a2e] px-3 py-1.5 text-[10px] tracking-[0.2em] text-[#d8b268] hover:bg-[#8a6a2e]/20"
            >
              THE TABLE
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="typewriter border border-[#7d1f16] px-3 py-1.5 text-[10px] tracking-[0.2em] text-[#b4231a] hover:bg-[#7d1f16]/20"
            >
              SIGN OUT
            </button>
          </div>
        </header>

        {error && (
          <p className="mt-6 border border-[#7d1f16]/60 bg-[#7d1f16]/10 p-3 font-mono text-[11px] text-[#e08b82]">
            {error}
          </p>
        )}

        {loading ? (
          <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
            PULLING THE LEDGER…
          </p>
        ) : players.length === 0 || folders.length === 0 ? (
          <p className="typewriter mt-16 text-center text-xs tracking-[0.22em] text-[#6b5f4a]">
            {players.length === 0
              ? "NO PLAYERS YET — HAVE SOMEONE CREATE A PROFILE."
              : "NO FOLDERS YET — RUN supabase/schema.sql."}
          </p>
        ) : (
          <div className="mt-8 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="typewriter sticky left-0 z-10 bg-[#0d0b09] px-3 py-3 text-[10px] tracking-[0.2em] text-[#8a7b60]">
                    PLAYER
                  </th>
                  {folders.map((f) => (
                    <th
                      key={f.id}
                      className="px-3 py-3 align-bottom text-[10px] font-normal"
                    >
                      <span className="typewriter block max-w-[7.5rem] leading-tight tracking-[0.1em] text-[#d8b268]">
                        {f.cover_label ?? f.title}
                      </span>
                      <span className="font-mono text-[9px] text-[#6b5f4a]">
                        {f.subject ?? "—"}
                      </span>
                    </th>
                  ))}
                  <th className="typewriter px-3 py-3 text-[10px] tracking-[0.2em] text-[#8a7b60]">
                    ALL
                  </th>
                </tr>
              </thead>
              <tbody>
                {players.map((p, rowIndex) => (
                  <tr
                    key={p.id}
                    className={rowIndex % 2 ? "bg-white/[0.02]" : undefined}
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-[#0d0b09] px-3 py-3 text-left font-normal"
                    >
                      <span className="typewriter block text-sm tracking-[0.08em] text-[#e8dcc4]">
                        {p.name}
                      </span>
                      <span className="font-mono text-[9px] text-[#6b5f4a]">
                        {p.id.slice(0, 8)}
                      </span>
                    </th>

                    {folders.map((f) => {
                      const k = key(p.id, f.id);
                      const granted = access.has(k);
                      return (
                        <td key={f.id} className="px-3 py-3">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={granted}
                            aria-label={`${granted ? "Revoke" : "Grant"} ${
                              f.cover_label ?? f.title
                            } for ${p.name}`}
                            disabled={pending.has(k)}
                            onClick={() => toggle(p.id, f.id)}
                            className={`h-7 w-14 rounded-full border transition disabled:opacity-50 ${
                              granted
                                ? "border-[#5f8a3a] bg-[#5f8a3a]/30"
                                : "border-[#4a3a2a] bg-black/40"
                            }`}
                          >
                            <span
                              className={`block h-5 w-5 rounded-full transition-transform ${
                                granted
                                  ? "translate-x-[1.9rem] bg-[#9ecb6e]"
                                  : "translate-x-1 bg-[#6b5f4a]"
                              }`}
                            />
                          </button>
                        </td>
                      );
                    })}

                    <td className="px-3 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setAll(p.id, true)}
                        className="typewriter mr-2 border border-[#5f8a3a]/60 px-2 py-1 text-[9px] tracking-[0.14em] text-[#9ecb6e] hover:bg-[#5f8a3a]/20"
                      >
                        ALL
                      </button>
                      <button
                        type="button"
                        onClick={() => setAll(p.id, false)}
                        className="typewriter border border-[#7d1f16]/60 px-2 py-1 text-[9px] tracking-[0.14em] text-[#b4231a] hover:bg-[#7d1f16]/20"
                      >
                        NONE
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="typewriter mt-10 text-[10px] leading-relaxed tracking-[0.14em] text-[#5c5344]">
          FLIPPING A SWITCH WRITES TO player_access. THE PLAYER&apos;S TABLE PAGE
          PICKS IT UP OVER REALTIME — NO REFRESH NEEDED.
        </p>
      </div>
    </main>
  );
}
