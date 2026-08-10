"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Folder, Player } from "@/lib/types";

const key = (playerId: string, folderId: string) => `${playerId}:${folderId}`;

/**
 * Who sees what. Writes to player_access, which the player's table page is
 * subscribed to — a flipped switch lands on their desk without a refresh.
 */
export default function AccessGrid() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [access, setAccess] = useState<Set<string>>(new Set());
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
    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const toggle = useCallback(
    async (playerId: string, folderId: string, force?: boolean) => {
      const k = key(playerId, folderId);
      const granted = access.has(k);
      const grant = force ?? !granted;
      if (grant === granted) return;

      setAccess((prev) => {
        const next = new Set(prev);
        if (grant) next.add(k);
        else next.delete(k);
        return next;
      });
      setPending((prev) => new Set(prev).add(k));
      setError(null);

      const { error } = grant
        ? await supabase
            .from("player_access")
            .insert({ player_id: playerId, folder_id: folderId })
        : await supabase
            .from("player_access")
            .delete()
            .eq("player_id", playerId)
            .eq("folder_id", folderId);

      if (error) {
        setAccess((prev) => {
          const next = new Set(prev);
          if (grant) next.delete(k);
          else next.add(k);
          return next;
        });
        setError(error.message);
      }

      setPending((prev) => {
        const next = new Set(prev);
        next.delete(k);
        return next;
      });
    },
    [access],
  );

  async function setAll(playerId: string, grant: boolean) {
    for (const folder of folders) {
      await toggle(playerId, folder.id, grant);
    }
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
        PULLING THE LEDGER…
      </p>
    );
  }

  if (players.length === 0 || folders.length === 0) {
    return (
      <p className="typewriter mt-16 text-center text-xs leading-relaxed tracking-[0.18em] text-[#6b5f4a]">
        {players.length === 0
          ? "NO PLAYERS YET — HAVE SOMEONE SIGN UP."
          : "NO FILES YET — MAKE ONE IN THE FILES TAB."}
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

      {/* Phone: one card per player */}
      <div className="grid gap-4 lg:hidden">
        {players.map((p) => (
          <article key={p.id} className="border border-[#4a3a2a] bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="typewriter text-base tracking-[0.08em] text-[#e8dcc4]">
                  {p.name}
                </p>
                <p className="font-mono text-[9px] text-[#6b5f4a]">
                  {p.id.slice(0, 8)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAll(p.id, true)}
                  className="typewriter border border-[#5f8a3a]/60 px-2 py-1 text-[9px] tracking-[0.14em] text-[#9ecb6e]"
                >
                  ALL
                </button>
                <button
                  type="button"
                  onClick={() => setAll(p.id, false)}
                  className="typewriter border border-[#7d1f16]/60 px-2 py-1 text-[9px] tracking-[0.14em] text-[#b4231a]"
                >
                  NONE
                </button>
              </div>
            </div>

            <ul className="mt-3 grid gap-2">
              {folders.map((f) => {
                const k = key(p.id, f.id);
                const granted = access.has(k);
                return (
                  <li key={f.id}>
                    <label className="flex items-center justify-between gap-3 border border-[#3a2e22] px-3 py-2">
                      <span className="typewriter min-w-0 flex-1 text-[12px] leading-tight tracking-[0.06em] text-[#d8b268]">
                        {f.cover_label ?? f.title}
                      </span>
                      <Switch
                        checked={granted}
                        disabled={pending.has(k)}
                        label={`${granted ? "Revoke" : "Grant"} ${f.cover_label ?? f.title} for ${p.name}`}
                        onChange={() => toggle(p.id, f.id)}
                      />
                    </label>
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
      </div>

      {/* Desktop: the full grid */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              <th className="typewriter sticky left-0 z-10 bg-[#0d0b09] px-3 py-3 text-[10px] tracking-[0.2em] text-[#8a7b60]">
                PLAYER
              </th>
              {folders.map((f) => (
                <th key={f.id} className="px-3 py-3 align-bottom text-[10px] font-normal">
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
              <tr key={p.id} className={rowIndex % 2 ? "bg-white/[0.02]" : undefined}>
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
                  return (
                    <td key={f.id} className="px-3 py-3">
                      <Switch
                        checked={access.has(k)}
                        disabled={pending.has(k)}
                        label={`${access.has(k) ? "Revoke" : "Grant"} ${f.cover_label ?? f.title} for ${p.name}`}
                        onChange={() => toggle(p.id, f.id)}
                      />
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

      <p className="typewriter mt-8 text-[10px] leading-relaxed tracking-[0.14em] text-[#5c5344]">
        FLIPPING A SWITCH WRITES TO player_access. THE PLAYER&apos;S TABLE PAGE
        PICKS IT UP OVER REALTIME — NO REFRESH NEEDED.
      </p>
    </div>
  );
}

function Switch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`h-7 w-14 shrink-0 rounded-full border transition disabled:opacity-50 ${
        checked
          ? "border-[#5f8a3a] bg-[#5f8a3a]/30"
          : "border-[#4a3a2a] bg-black/40"
      }`}
    >
      <span
        className={`block h-5 w-5 rounded-full transition-transform ${
          checked ? "translate-x-[1.9rem] bg-[#9ecb6e]" : "translate-x-1 bg-[#6b5f4a]"
        }`}
      />
    </button>
  );
}
