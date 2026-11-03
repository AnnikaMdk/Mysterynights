"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import type {
  Accusation,
  AccusationStage,
  Folder,
  Player,
  SessionVerdict,
} from "@/lib/types";
import { useScreenLoading } from "@/lib/screenReady";

/** Typed instead of picked. Kept out of the folder ids so it can't collide. */
const SOMEONE_ELSE = "other";

export default function AccusationPage() {
  const { settings } = useSettings();
  const { player, session, loading: sessionLoading } = useSession();

  const [stage, setStage] = useState<AccusationStage>("closed");
  const [suspects, setSuspects] = useState<Folder[]>([]);
  const [accusations, setAccusations] = useState<Accusation[]>([]);
  /** Everyone who has been on the case — used to put a name on each card. */
  const [members, setMembers] = useState<Player[]>([]);
  /** Only those still on it — used to say who we're waiting for. */
  const [roster, setRoster] = useState<Pick<Player, "id" | "name">[]>([]);
  const [verdict, setVerdict] = useState<SessionVerdict | null>(null);
  const [loading, setLoading] = useState(true);
  useScreenLoading(loading);
  const [error, setError] = useState<string | null>(null);

  // Draft. Null means "untouched", so the fields follow whatever is already
  // filed until the moment they're edited.
  const [pick, setPick] = useState<string | null>(null);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [amending, setAmending] = useState(false);
  const [busy, setBusy] = useState(false);

  const mine = accusations.find((a) => a.player_id === player?.id) ?? null;

  const load = useCallback(async (sessionId: string) => {
    const [
      sessionRes,
      suspectRes,
      accusationRes,
      memberRes,
      rosterRes,
      verdictRes,
    ] = await Promise.all([
        supabase
          .from("sessions")
          .select("accusation_stage")
          .eq("id", sessionId)
          .maybeSingle(),
        // RLS already limits this to folders released to them, so a name they
        // have never been given never appears on the list.
        supabase
          .from("folders")
          .select("*")
          .eq("is_suspect", true)
          .order("sort_order"),
        supabase
          .from("accusations")
          .select("*")
          .eq("session_id", sessionId)
          .order("created_at"),
        // Everyone who has ever been on this case, so a name still appears on
        // the card of someone the manager has since moved off.
        supabase
          .from("session_members")
          .select("player:players(*)")
          .eq("session_id", sessionId),
        // Who is on it right now — the only ones worth waiting for.
        supabase
          .from("players")
          .select("id, name")
          .eq("current_session_id", sessionId),
        // Empty until the case is settled — the view is what enforces that.
        supabase
          .from("session_verdict")
          .select("*")
          .eq("session_id", sessionId)
          .maybeSingle(),
      ]);

    // The accusation tables arrived in schema-v7. Say so, rather than sitting
    // there looking like a case nobody has been asked about yet.
    const failure = sessionRes.error ?? accusationRes.error;
    setError(
      failure
        ? `${failure.message} — this screen needs supabase/schema-v7.sql, run in order after v6.`
        : null,
    );

    setStage(
      ((sessionRes.data as { accusation_stage: AccusationStage } | null)
        ?.accusation_stage ?? "closed") as AccusationStage,
    );
    setSuspects((suspectRes.data ?? []) as Folder[]);
    setAccusations((accusationRes.data ?? []) as Accusation[]);
    setMembers(
      ((memberRes.data ?? []) as unknown as { player: Player | null }[])
        .map((r) => r.player)
        .filter((p): p is Player => Boolean(p)),
    );
    setRoster((rosterRes.data ?? []) as Pick<Player, "id" | "name">[]);
    setVerdict((verdictRes.data as SessionVerdict | null) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!session) return;

    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(session.id);

    // Both halves matter. The stage moving is what makes the card appear and
    // the reveal happen — and a reveal doesn't re-broadcast rows that were
    // already inserted, it only widens who may read them, so the stage change
    // has to trigger a refetch rather than patching state in place.
    const channel = supabase
      .channel(`accusation:${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${session.id}`,
        },
        () => load(session.id),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "accusations",
          filter: `session_id=eq.${session.id}`,
        },
        () => load(session.id),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, load]);

  const nameOf = useCallback(
    (playerId: string) =>
      members.find((m) => m.id === playerId)?.name ??
      (playerId === player?.id ? (player?.name ?? "You") : "Someone"),
    [members, player],
  );

  // What the fields currently hold: the draft if touched, else what's filed.
  const currentPick =
    pick ?? (mine ? (mine.suspect_folder_id ?? SOMEONE_ELSE) : "");
  const currentTyped =
    typedName ?? (mine && !mine.suspect_folder_id ? mine.suspect_name : "");
  const currentReason = reason ?? mine?.reason ?? "";

  const chosenFolder = suspects.find((s) => s.id === currentPick) ?? null;
  const resolvedName = chosenFolder ? chosenFolder.title : currentTyped.trim();
  const canSubmit =
    Boolean(resolvedName) && Boolean(currentReason.trim()) && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!player || !session || !canSubmit) return;

    setBusy(true);
    setError(null);

    const { error } = await supabase.from("accusations").upsert(
      {
        session_id: session.id,
        player_id: player.id,
        suspect_folder_id: chosenFolder?.id ?? null,
        suspect_name: resolvedName,
        reason: currentReason.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "session_id,player_id" },
    );

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    // Drop the draft so the fields follow the filed row again.
    setPick(null);
    setTypedName(null);
    setReason(null);
    setAmending(false);
    setBusy(false);
    await load(session.id);
  }

  const waitingOn = roster.filter(
    (m) => !accusations.some((a) => a.player_id === m.id),
  );

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <Notebook />
      <StoryBeats />

      <div className="relative z-10 mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3 pr-14 sm:pr-16">
          <Link
            href="/table"
            className="typewriter text-[13px] tracking-[0.12em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
          >
            ‹ BACK TO THE TABLE
          </Link>
          <h1 className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-text-bright)] sm:text-base sm:tracking-[0.1em]">
            THE ACCUSATION
          </h1>
        </header>

        {error && (
          <p className="mt-6 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 font-mono text-[13px] text-[var(--th-err)]">
            {error}
          </p>
        )}

        {sessionLoading || loading ? (
          <p className="typewriter mt-24 text-center text-xs tracking-[0.18em] text-[var(--th-mute)]">
            CALLING THE ROOM TO ORDER…
          </p>
        ) : stage === "closed" ? (
          <Sheet className="mx-auto mt-16 max-w-md text-center">
            <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
              NOTHING TO ANSWER YET
            </p>
            <p className="dossier-body mt-4">
              {
                "There's no accusation on the table.\n\nWhen the manager calls for one, it will appear here and on\nyour desk — you won't need to do anything."
              }
            </p>
          </Sheet>
        ) : stage === "open" ? (
          <div className="mt-8">
            <div className="mx-auto max-w-xl text-center">
              <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-brass-lit)]">
                ONE NAME. ONE REASON.
              </p>
              <p className="typewriter mt-3 text-[13px] leading-relaxed tracking-[0.1em] text-[var(--th-mute-warm)]">
                NOBODY SEES YOURS UNTIL EVERY ANSWER IS IN AND THE MANAGER
                CALLS IT. YOU CAN CHANGE IT UNTIL THEN.
              </p>
            </div>

            {mine && !amending ? (
              <Sheet className="mx-auto mt-8 max-w-md">
                <span className="stamp inline-block rotate-[-5deg] text-[12px]">
                  Filed
                </span>
                <p className="typewriter mt-4 text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                  YOU NAMED
                </p>
                <p className="typewriter mt-1 text-xl leading-tight text-[var(--th-ink)]">
                  {mine.suspect_name}
                </p>
                <p className="typewriter mt-4 text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                  BECAUSE
                </p>
                <p className="dossier-body mt-1">{mine.reason}</p>

                <button
                  type="button"
                  onClick={() => setAmending(true)}
                  className="btn btn-ghost btn-sm mt-5"
                >
                  CHANGE IT
                </button>

                {waitingOn.length > 0 && (
                  <p className="typewriter mt-5 border-t border-[var(--th-label)]/40 pt-3 text-[12px] leading-relaxed tracking-[0.1em] text-[var(--th-label)]">
                    STILL WRITING —{" "}
                    {waitingOn.map((m) => m.name.toUpperCase()).join(", ")}
                  </p>
                )}
              </Sheet>
            ) : (
              <form onSubmit={submit}>
                <Sheet className="mx-auto mt-8 max-w-md">
                  <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                    I SAY IT WAS
                  </p>

                  {suspects.length > 0 ? (
                    <ul className="mt-2 grid gap-1.5">
                      {suspects.map((s) => (
                        <li key={s.id}>
                          <label
                            className={`flex cursor-pointer items-start gap-2.5 border px-3 py-2 transition ${
                              currentPick === s.id
                                ? "border-[var(--th-mark)] bg-[var(--th-mark)]/10"
                                : "border-[var(--th-label)]/40 hover:border-[var(--th-label)]"
                            }`}
                          >
                            <input
                              type="radio"
                              name="suspect"
                              value={s.id}
                              checked={currentPick === s.id}
                              onChange={() => setPick(s.id)}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--th-mark)]"
                            />
                            <span className="min-w-0">
                              <span className="typewriter block text-[15px] leading-tight text-[var(--th-ink)]">
                                {s.title}
                              </span>
                              {s.subject && (
                                <span className="typewriter block text-[12px] leading-tight tracking-[0.1em] text-[var(--th-label)]">
                                  {s.subject}
                                </span>
                              )}
                            </span>
                          </label>
                        </li>
                      ))}

                      <li>
                        <label
                          className={`flex cursor-pointer items-start gap-2.5 border px-3 py-2 transition ${
                            currentPick === SOMEONE_ELSE
                              ? "border-[var(--th-mark)] bg-[var(--th-mark)]/10"
                              : "border-[var(--th-label)]/40 hover:border-[var(--th-label)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="suspect"
                            value={SOMEONE_ELSE}
                            checked={currentPick === SOMEONE_ELSE}
                            onChange={() => setPick(SOMEONE_ELSE)}
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--th-mark)]"
                          />
                          <span className="typewriter text-[15px] leading-tight text-[var(--th-ink)]">
                            Somebody else
                          </span>
                        </label>
                      </li>
                    </ul>
                  ) : null}

                  {(suspects.length === 0 || currentPick === SOMEONE_ELSE) && (
                    <input
                      value={currentTyped}
                      onChange={(e) => setTypedName(e.target.value)}
                      placeholder="Write the name"
                      maxLength={80}
                      autoComplete="off"
                      className="typewriter mt-2 w-full border-0 border-b-2 border-dashed border-[var(--th-label)]/70 bg-transparent pb-1 text-[15px] text-[var(--th-ink)] placeholder:text-[var(--th-label)]/60 focus:border-[var(--th-mark)] focus:outline-none"
                    />
                  )}

                  <p className="typewriter mt-5 text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                    BECAUSE
                  </p>
                  <textarea
                    value={currentReason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    maxLength={600}
                    placeholder="One reason. The one you would say out loud."
                    className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 placeholder:text-[var(--th-label)]/60 focus:border-[var(--th-mark)] focus:outline-none"
                  />

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className="btn btn-danger"
                    >
                      {busy ? "FILING…" : mine ? "AMEND IT" : "FILE IT"}
                    </button>
                    {mine && (
                      <button
                        type="button"
                        onClick={() => {
                          setPick(null);
                          setTypedName(null);
                          setReason(null);
                          setAmending(false);
                        }}
                        className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-label)] underline underline-offset-4"
                      >
                        LEAVE IT AS IT WAS
                      </button>
                    )}
                  </div>
                </Sheet>
              </form>
            )}
          </div>
        ) : (
          // revealed and settled render the same wall of paper; settled just
          // has the verdict pinned above it.
          <div className="mt-8">
            {stage === "settled" && verdict && (
              <Sheet className="mx-auto max-w-xl text-center">
                <span className="stamp inline-block rotate-[-5deg] text-[12px]">
                  Case closed
                </span>
                <p className="typewriter mt-5 text-[12px] tracking-[0.18em] text-[var(--th-label)]">
                  IT WAS
                </p>
                <p className="typewriter mt-1 text-2xl leading-tight text-[var(--th-ink)]">
                  {verdict.culprit_name ?? "—"}
                </p>
                {verdict.culprit_subject && (
                  <p className="typewriter mt-1 text-[12px] tracking-[0.1em] text-[var(--th-label)]">
                    {verdict.culprit_subject.toUpperCase()}
                  </p>
                )}
                {verdict.closing_text && (
                  <p className="dossier-body mt-5 text-left">
                    {verdict.closing_text}
                  </p>
                )}
              </Sheet>
            )}

            <div className="mx-auto mt-8 max-w-xl text-center">
              <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-brass-lit)]">
                {stage === "settled" ? "WHAT THE ROOM SAID" : "ON THE TABLE"}
              </p>
              {stage === "revealed" && (
                <p className="typewriter mt-3 text-[13px] leading-relaxed tracking-[0.1em] text-[var(--th-mute-warm)]">
                  EVERY ANSWER, AT ONCE. NOBODY CAN CHANGE THEIRS NOW.
                </p>
              )}
            </div>

            {accusations.length === 0 ? (
              <p className="typewriter mt-12 text-center text-[13px] tracking-[0.1em] text-[var(--th-mute)]">
                NOBODY WROTE ANYTHING DOWN.
              </p>
            ) : (
              <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                {accusations.map((a, i) => (
                  <li key={a.id}>
                    <Sheet
                      className="h-full"
                      tilt={i % 2 ? 0.6 : -0.7}
                      delay={i * 0.09}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                          {nameOf(a.player_id).toUpperCase()}
                          {a.player_id === player?.id ? " · YOU" : ""}
                        </p>
                        {/* Only ever after settling, and only when there was
                            an answer on file to compare against. */}
                        {a.was_correct === true && (
                          <span className="stamp rotate-[-6deg] text-[11px]">
                            Had him
                          </span>
                        )}
                      </div>

                      <p className="typewriter mt-3 text-lg leading-tight text-[var(--th-ink)]">
                        {a.suspect_name}
                      </p>
                      <p className="dossier-body mt-3">{a.reason}</p>
                    </Sheet>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------

/** A sheet of paper on the desk. Everything on this screen is one. */
function Sheet({
  children,
  className = "",
  tilt = -0.5,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  tilt?: number;
  delay?: number;
}) {
  return (
    <div
      style={{
        transform: `rotate(${tilt}deg)`,
        animationDelay: `${delay}s`,
        animationFillMode: "backwards",
      }}
      className={`paper grain animate-[riseIn_.5s_ease-out] p-6 shadow-[0_22px_54px_rgba(0,0,0,.85)] sm:p-7 ${className}`}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}
