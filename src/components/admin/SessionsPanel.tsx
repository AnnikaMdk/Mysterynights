"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Folder, Player, Session, Storyline } from "@/lib/types";

type Row = {
  session: Session;
  storyline: Storyline | null;
  members: Player[];
};

const key = (ownerId: string, folderId: string) => `${ownerId}:${folderId}`;

/**
 * Running a game: who's in which case, and what's been released to them.
 * This is the screen you sit on while people are playing.
 */
export default function SessionsPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [access, setAccess] = useState<Set<string>>(new Set());
  /** Per-player overrides, on top of whatever the group has. */
  const [personal, setPersonal] = useState<Set<string>>(new Set());
  const [soloFor, setSoloFor] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [sessionRes, storyRes, folderRes, accessRes, playersRes, personalRes] =
      await Promise.all([
        supabase.from("sessions").select("*").order("created_at", { ascending: false }),
        supabase.from("storylines").select("*"),
        supabase.from("folders").select("*").order("sort_order"),
        supabase.from("session_access").select("session_id, folder_id"),
        supabase.from("players").select("*"),
        supabase.from("player_access").select("player_id, folder_id"),
      ]);

    const firstError =
      sessionRes.error ?? storyRes.error ?? folderRes.error ?? accessRes.error;
    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    const storylines = new Map(
      ((storyRes.data ?? []) as Storyline[]).map((s) => [s.id, s]),
    );

    // Who is on a case *now* comes from players.current_session_id, not from
    // session_members — that row is kept as history when someone steps off, so
    // reading it here left people listed after they'd been moved.
    const membersBySession = new Map<string, Player[]>();
    for (const p of (playersRes.data ?? []) as Player[]) {
      if (!p.current_session_id) continue;
      const list = membersBySession.get(p.current_session_id) ?? [];
      list.push(p);
      membersBySession.set(p.current_session_id, list);
    }

    setRows(
      ((sessionRes.data ?? []) as Session[]).map((s) => ({
        session: s,
        storyline: storylines.get(s.storyline_id) ?? null,
        members: membersBySession.get(s.id) ?? [],
      })),
    );
    setFolders((folderRes.data ?? []) as Folder[]);
    setAccess(
      new Set(
        (accessRes.data ?? []).map((r: { session_id: string; folder_id: string }) =>
          key(r.session_id, r.folder_id),
        ),
      ),
    );
    setPersonal(
      new Set(
        (personalRes.data ?? []).map((r: { player_id: string; folder_id: string }) =>
          key(r.player_id, r.folder_id),
        ),
      ),
    );
    setLoading(false);
  }, []);

  /** Hand one player a file the rest of the table doesn't get. */
  async function togglePersonal(playerId: string, folderId: string) {
    const k = key(playerId, folderId);
    const granted = personal.has(k);

    setPersonal((prev) => {
      const next = new Set(prev);
      if (granted) next.delete(k);
      else next.add(k);
      return next;
    });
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
      setPersonal((prev) => {
        const next = new Set(prev);
        if (granted) next.add(k);
        else next.delete(k);
        return next;
      });
      setError(error.message);
    }
  }

  useEffect(() => {
    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function toggle(sessionId: string, folderId: string, force?: boolean) {
    const k = key(sessionId, folderId);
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
          .from("session_access")
          .insert({ session_id: sessionId, folder_id: folderId })
      : await supabase
          .from("session_access")
          .delete()
          .eq("session_id", sessionId)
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
  }

  async function setStatus(session: Session, status: "open" | "closed") {
    setRows((prev) =>
      prev.map((r) =>
        r.session.id === session.id
          ? { ...r, session: { ...r.session, status } }
          : r,
      ),
    );
    const { error } = await supabase
      .from("sessions")
      .update({ status })
      .eq("id", session.id);
    if (error) setError(error.message);
  }

  /** Frees a player to pick again — the only way past the one-way choice. */
  async function releasePlayer(player: Player) {
    if (
      !window.confirm(
        `Take ${player.name} off this case? They'll be able to pick or join another.`,
      )
    )
      return;

    const { error } = await supabase
      .from("players")
      .update({ current_session_id: null })
      .eq("id", player.id);

    if (error) {
      setError(error.message);
      return;
    }
    load();
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
        PULLING THE LEDGER…
      </p>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="typewriter mt-16 text-center text-xs leading-relaxed tracking-[0.18em] text-[#6b5f4a]">
        NO CASES IN PROGRESS.
        <br />
        ONE APPEARS AS SOON AS A PLAYER STARTS A STORYLINE.
      </p>
    );
  }

  const storyFolders = (storylineId: string | undefined) =>
    folders.filter((f) => !storylineId || f.storyline_id === storylineId);

  return (
    <div className="mt-6">
      {error && (
        <p className="mb-4 border border-[#7d1f16]/60 bg-[#7d1f16]/10 p-3 font-mono text-[11px] text-[#e08b82]">
          {error}
        </p>
      )}

      <div className="grid gap-4">
        {rows.map(({ session, storyline, members }) => {
          const open = openId === session.id;
          const relevant = storyFolders(storyline?.id);

          return (
            <article
              key={session.id}
              className="border border-[#4a3a2a] bg-white/[0.02]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="typewriter text-base tracking-[0.08em] text-[#e8dcc4]">
                      {session.name}
                    </h3>
                    <span
                      className={`typewriter border px-2 py-0.5 text-[9px] tracking-[0.14em] ${
                        session.status === "open"
                          ? "border-[#5f8a3a]/60 text-[#9ecb6e]"
                          : "border-[#7d1f16]/60 text-[#b4231a]"
                      }`}
                    >
                      {session.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="typewriter mt-0.5 text-[10px] tracking-[0.14em] text-[#8a7b60]">
                    {storyline?.title ?? "—"}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#d8b268]">
                    CODE {session.join_code}
                    <span className="text-[#6b5f4a]">
                      {" · "}
                      {members.length} PLAYER{members.length === 1 ? "" : "S"}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(session, session.status === "open" ? "closed" : "open")
                    }
                    className="typewriter border border-[#4a3a2a] px-3 py-1.5 text-[9px] tracking-[0.14em] text-[#8a7b60] hover:border-[#8a6a2e] hover:text-[#d8b268]"
                  >
                    {session.status === "open" ? "CLOSE" : "REOPEN"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : session.id)}
                    className="typewriter border border-[#8a6a2e] px-3 py-1.5 text-[10px] tracking-[0.16em] text-[#d8b268] hover:bg-[#8a6a2e]/20"
                  >
                    {open ? "HIDE" : "RELEASE FILES"}
                  </button>
                </div>
              </div>

              {open && (
                <div className="border-t border-[#4a3a2a] p-4">
                  {/* Players */}
                  <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
                    ON THIS CASE
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {members.map((m) => (
                      <li
                        key={m.id}
                        className="flex items-center gap-2 border border-[#3a2e22] px-2 py-1"
                      >
                        <span className="typewriter text-[11px] text-[#e8dcc4]">
                          {m.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => releasePlayer(m)}
                          title="Take them off this case"
                          className="typewriter text-[9px] text-[#7d1f16] underline hover:text-[#b4231a]"
                        >
                          TAKE OFF
                        </button>
                      </li>
                    ))}
                    {members.length === 0 && (
                      <li className="typewriter text-[10px] text-[#6b5f4a]">
                        NOBODY YET
                      </li>
                    )}
                  </ul>

                  {/* Files */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                    <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
                      FILES RELEASED TO THE WHOLE GROUP
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          relevant.forEach((f) => toggle(session.id, f.id, true))
                        }
                        className="typewriter border border-[#5f8a3a]/60 px-2 py-1 text-[9px] tracking-[0.14em] text-[#9ecb6e]"
                      >
                        ALL
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          relevant.forEach((f) => toggle(session.id, f.id, false))
                        }
                        className="typewriter border border-[#7d1f16]/60 px-2 py-1 text-[9px] tracking-[0.14em] text-[#b4231a]"
                      >
                        NONE
                      </button>
                    </div>
                  </div>

                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {relevant.map((f) => {
                      const k = key(session.id, f.id);
                      const granted = access.has(k);
                      return (
                        <li key={f.id}>
                          <label className="flex items-center justify-between gap-3 border border-[#3a2e22] px-3 py-2">
                            <span className="typewriter min-w-0 flex-1 text-[12px] leading-tight tracking-[0.06em] text-[#d8b268]">
                              {f.cover_label ?? f.title}
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={granted}
                              aria-label={`${granted ? "Revoke" : "Release"} ${f.cover_label ?? f.title} for ${session.name}`}
                              disabled={pending.has(k)}
                              onClick={() => toggle(session.id, f.id)}
                              className={`h-7 w-14 shrink-0 rounded-full border transition disabled:opacity-50 ${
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
                          </label>
                        </li>
                      );
                    })}
                    {relevant.length === 0 && (
                      <li className="typewriter text-[10px] text-[#6b5f4a]">
                        THIS STORYLINE HAS NO FILES YET.
                      </li>
                    )}
                  </ul>

                  {/* Per-player overrides, for when one person is meant to
                      know something the rest of the table doesn't. */}
                  {members.length > 0 && relevant.length > 0 && (
                    <div className="mt-6 border-t border-[#3a2e22] pt-4">
                      <p className="typewriter text-[10px] tracking-[0.2em] text-[#8a7b60]">
                        JUST FOR ONE PERSON
                      </p>
                      <p className="typewriter mt-1 text-[9px] leading-relaxed tracking-[0.12em] text-[#5c5344]">
                        ON TOP OF THE GROUP RELEASE ABOVE. NOBODY ELSE SEES IT.
                      </p>

                      <select
                        value={soloFor[session.id] ?? ""}
                        onChange={(e) =>
                          setSoloFor((prev) => ({
                            ...prev,
                            [session.id]: e.target.value,
                          }))
                        }
                        className="typewriter mt-2 w-full max-w-xs border border-[#4a3a2a] bg-[#0d0b09] px-2 py-1.5 text-[11px] text-[#d8b268] focus:outline-none"
                      >
                        <option value="">Pick a player…</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>

                      {soloFor[session.id] && (
                        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                          {relevant.map((f) => {
                            const pid = soloFor[session.id];
                            const pk = key(pid, f.id);
                            const solo = personal.has(pk);
                            const group = access.has(key(session.id, f.id));
                            return (
                              <li key={f.id}>
                                <label
                                  className={`flex items-center justify-between gap-3 border px-3 py-2 ${
                                    group
                                      ? "border-[#2a2218] opacity-45"
                                      : "border-[#3a2e22]"
                                  }`}
                                >
                                  <span className="typewriter min-w-0 flex-1 text-[12px] leading-tight tracking-[0.06em] text-[#d8b268]">
                                    {f.cover_label ?? f.title}
                                    {group && (
                                      <span className="block text-[8px] tracking-[0.14em] text-[#5c5344]">
                                        ALREADY WITH THE GROUP
                                      </span>
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={solo}
                                    aria-label={`${solo ? "Revoke" : "Give"} ${f.cover_label ?? f.title} to this player only`}
                                    onClick={() => togglePersonal(pid, f.id)}
                                    className={`h-7 w-14 shrink-0 rounded-full border transition ${
                                      solo
                                        ? "border-[#d8b268] bg-[#8a6a2e]/40"
                                        : "border-[#4a3a2a] bg-black/40"
                                    }`}
                                  >
                                    <span
                                      className={`block h-5 w-5 rounded-full transition-transform ${
                                        solo
                                          ? "translate-x-[1.9rem] bg-[#ffe9bd]"
                                          : "translate-x-1 bg-[#6b5f4a]"
                                      }`}
                                    />
                                  </button>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <p className="typewriter mt-8 text-[10px] leading-relaxed tracking-[0.14em] text-[#5c5344]">
        RELEASING A FILE WRITES TO session_access. EVERY PLAYER IN THAT CASE
        SEES IT LAND ON THEIR DESK OVER REALTIME — NO REFRESH.
      </p>
    </div>
  );
}
