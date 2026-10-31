"use client";

/* eslint-disable @next/next/no-img-element -- remote Supabase Storage URLs and
   no remotePatterns configured, so next/image would refuse them. */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import BagButton from "@/components/BagButton";
import { useCaseSettings } from "@/lib/caseSettings";
import type { Place } from "@/lib/types";

/**
 * The case's map.
 *
 * Every place is on it from the start. A place opens once something inside it
 * has been released — a file, a scene, a lock or a device put there in the
 * Control Room, or the interview rooms or request desk if the place holds
 * them. Until then it is on the map and cannot be entered.
 *
 * The desk is always open and is not a pin: it is where the evidence drawer
 * lives and where everything not put in a place lands.
 */
export default function MapScreen() {
  const { player, session, loading: sessionLoading } = useSession();
  const [places, setPlaces] = useState<Place[]>([]);
  // Through case_settings(): a player cannot read an unpublished case row.
  const { map_image_url: mapUrl } = useCaseSettings();
  const [open, setOpen] = useState<Set<string>>(new Set());
  /** Places whose closing slide has reached this case. */
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (sessionId: string, playerId: string, storylineId: string) => {
      const [placeRes, beatRes] = await Promise.all([
        supabase
          .from("places")
          .select("*")
          .eq("storyline_id", storylineId)
          .order("sort_order"),
        supabase.from("session_beats").select("beat_id").eq("session_id", sessionId),
      ]);
      if (placeRes.error) {
        setError(placeRes.error.message);
        setLoaded(true);
        return;
      }
      const rows = (placeRes.data ?? []) as Place[];

      // Where everything released so far is. Only the place is needed, so
      // only the place is asked for.
      const [fG, fP, pG, pP, lG, lP, dG, roster, menu] = await Promise.all([
        supabase.from("session_access").select("x:folders(place_id)").eq("session_id", sessionId),
        supabase.from("player_access").select("x:folders(place_id)").eq("player_id", playerId),
        supabase.from("session_floor_plan_access").select("x:floor_plans(place_id)").eq("session_id", sessionId),
        supabase.from("player_floor_plan_access").select("x:floor_plans(place_id)").eq("player_id", playerId),
        supabase.from("session_lock_access").select("x:locks_public(place_id)").eq("session_id", sessionId),
        supabase.from("player_lock_access").select("x:locks_public(place_id)").eq("player_id", playerId),
        supabase.from("session_device_access").select("x:devices_public(place_id)").eq("session_id", sessionId),
        supabase.rpc("interview_roster"),
        supabase.rpc("request_menu"),
      ]);

      const released = new Set<string>();
      for (const res of [fG, fP, pG, pP, lG, lP, dG]) {
        if (res.error) continue;
        for (const r of (res.data ?? []) as unknown as { x: { place_id: string | null } | null }[]) {
          if (r.x?.place_id) released.add(r.x.place_id);
        }
      }
      const interviewsOpen = !roster.error && ((roster.data ?? []) as unknown[]).length > 0;
      const requestsOpen = !menu.error && ((menu.data ?? []) as unknown[]).length > 0;

      setOpen(
        new Set(
          rows
            .filter(
              (p) =>
                released.has(p.id) ||
                (p.has_interviews && interviewsOpen) ||
                (p.has_requests && requestsOpen),
            )
            .map((p) => p.id),
        ),
      );
      const fired = new Set(((beatRes.data ?? []) as { beat_id: string }[]).map((b) => b.beat_id));
      setClosed(
        new Set(
          rows
            .filter((p) => p.closes_after_beat_id && fired.has(p.closes_after_beat_id))
            .map((p) => p.id),
        ),
      );
      setPlaces(rows);
      setLoaded(true);
    },
    [],
  );

  useEffect(() => {
    if (!session || !player || !session.storyline_id) return;
    const ids = [session.id, player.id, session.storyline_id] as const;
    void Promise.resolve().then(() => load(...ids));
    // Coming back to the tab is the usual moment something new has opened.
    const onFocus = () => void load(...ids);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [session, player, load]);

  // With no case there is nothing to load, and waiting for it would spin
  // forever. The route guard normally sends them away before this happens.
  const noCase = !sessionLoading && (!session || !player);
  const busy = !noCase && (sessionLoading || !loaded);

  return (
    <main className="relative min-h-screen bg-[var(--th-night)] px-4 py-8 text-[var(--th-text)] sm:px-6 sm:py-10">
      <SettingsMenu />
      <div className="mx-auto max-w-5xl font-mono">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--th-line)] pb-5">
          <div>
            <p className="text-[12px] tracking-[0.18em] text-[var(--th-thread)]">
              {session ? session.name.toUpperCase() : ""}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-[0.1em] text-[var(--th-text-bright)] sm:text-3xl">
              THE MAP
            </h1>
            <p className="mt-1 text-[14px] text-[var(--th-text-dim)]">
              Select a place to go there. A place opens once something in it has been released to you.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <BagButton />
            <Link
              href="/table"
              className="rounded border border-[var(--th-line)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-accent)] hover:text-[var(--th-accent)]"
            >
              ‹ YOUR DESK
            </Link>
          </div>
        </header>

        {error && (
          <p role="alert" className="mt-6 text-[13px] text-[var(--th-danger)]">
            {error}
          </p>
        )}

        {busy ? (
          <p className="mt-16 text-center text-[13px] tracking-[0.12em] text-[var(--th-text-dim)]">
            LOADING THE MAP…
          </p>
        ) : (
          <>
            {/* The picture, with a pin for every place. */}
            {mapUrl && (
              <div className="relative mt-8 overflow-hidden rounded border border-[var(--th-line)]">
                <img src={mapUrl} alt="The map of the case" className="block h-auto w-full" />
                {places.map((p) => {
                  const isClosed = closed.has(p.id);
                  const isOpen = open.has(p.id) && !isClosed;
                  const pin = (
                    <>
                      <span
                        aria-hidden
                        className={`block h-4 w-4 rounded-full border-2 ${
                          isOpen
                            ? "border-[var(--th-night)] bg-[var(--th-accent)] shadow-[0_0_14px_var(--th-glow-strong)]"
                            : "border-[var(--th-text-faint)] bg-[var(--th-night)]"
                        }`}
                      />
                      <span
                        className={`mt-1 whitespace-nowrap rounded bg-[var(--th-night)]/85 px-2 py-0.5 text-[12px] font-bold tracking-[0.08em] ${
                          isOpen ? "text-[var(--th-text-bright)]" : "text-[var(--th-text-faint)]"
                        }`}
                      >
                        {p.title}
                        {isOpen ? "" : isClosed ? " · CLOSED" : " · LOCKED"}
                      </span>
                    </>
                  );
                  const style = { left: `${p.x}%`, top: `${p.y}%` };
                  const cls =
                    "absolute flex -translate-x-1/2 -translate-y-2 flex-col items-center";
                  return isOpen ? (
                    <Link key={p.id} href={`/place/${p.id}`} style={style} className={`${cls} transition hover:scale-105`}>
                      {pin}
                    </Link>
                  ) : (
                    <span key={p.id} style={style} className={`${cls} cursor-not-allowed`}>
                      {pin}
                    </span>
                  );
                })}
              </div>
            )}

            {/* The same places as cards. On a phone this is the easier way in,
                and with no picture uploaded it is the only one. */}
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <li>
                <Link
                  href="/table"
                  className="flex h-full flex-col rounded border border-[var(--th-accent-soft)] bg-[var(--th-surface)] p-4 transition hover:border-[var(--th-accent)]"
                >
                  <span className="text-[12px] font-bold tracking-[0.12em] text-[var(--th-accent)]">
                    ALWAYS OPEN
                  </span>
                  <span className="mt-2 text-lg font-bold text-[var(--th-text-bright)]">Your desk</span>
                  <span className="mt-1 text-[14px] text-[var(--th-text-dim)]">
                    The evidence you have collected, and everything that is not in a place.
                  </span>
                </Link>
              </li>
              {places.map((p) => {
                const isClosed = closed.has(p.id);
                const isOpen = open.has(p.id) && !isClosed;
                const body = (
                  <>
                    {p.image_url && (
                      <img
                        src={p.image_url}
                        alt=""
                        className={`mb-3 aspect-[16/9] w-full rounded object-cover ${isOpen ? "" : "grayscale opacity-50"}`}
                      />
                    )}
                    <span
                      className={`text-[12px] font-bold tracking-[0.12em] ${
                        isOpen ? "text-[var(--th-accent)]" : "text-[var(--th-text-faint)]"
                      }`}
                    >
                      {isOpen ? "OPEN" : isClosed ? "CLOSED" : "LOCKED"}
                    </span>
                    <span className="mt-2 text-lg font-bold text-[var(--th-text-bright)]">{p.title}</span>
                    {p.subtitle && (isOpen || isClosed) && (
                      <span className="mt-1 text-[14px] text-[var(--th-text-dim)]">{p.subtitle}</span>
                    )}
                    {!isOpen && (
                      <span className="mt-2 text-[13px] text-[var(--th-text-faint)]">
                        {isClosed
                          ? "This place is closed. You cannot go back there."
                          : "Nothing here has been released to you yet."}
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={p.id}>
                    {isOpen ? (
                      <Link
                        href={`/place/${p.id}`}
                        className="flex h-full flex-col rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-4 transition hover:border-[var(--th-accent)]"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div
                        aria-disabled
                        className="flex h-full cursor-not-allowed flex-col rounded border border-[var(--th-line)] bg-[var(--th-night-soft)] p-4 opacity-70"
                      >
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {noCase ? (
              <p className="mt-8 text-[14px] text-[var(--th-text-dim)]">
                You are not on a case, so there is no map to show.
              </p>
            ) : (
              places.length === 0 && (
                <p className="mt-8 text-[14px] text-[var(--th-text-dim)]">
                  This case has no map.
                </p>
              )
            )}
          </>
        )}
      </div>
    </main>
  );
}
