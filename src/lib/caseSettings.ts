"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import { isOn, type FeatureKey, type FeatureMap } from "@/lib/features";

/**
 * The parts of a case a player's screens need: the map picture, the bag's
 * size, and which tools the game manager has switched on. See schema-v62.sql
 * and src/lib/features.ts.
 *
 * Read through case_settings() rather than the storylines table, because a
 * player cannot read an unpublished case's row and a case can be played
 * unpublished.
 *
 * One read per screen, shared by everything on it, and read again when the
 * window comes back into focus — so a switch flipped mid-game reaches each
 * player the next time they look, without every client polling.
 */
type Row = { map_image_url: string | null; bag_size: number; features: FeatureMap };

const NONE: Row = { map_image_url: null, bag_size: 3, features: {} };

// Shared across every component on the screen: the first one to ask reads,
// the rest wait for the same answer.
let cache: { sessionId: string; row: Row } | null = null;
let inFlight: { sessionId: string; promise: Promise<Row> } | null = null;
const listeners = new Set<(row: Row) => void>();

function read(sessionId: string, force = false): Promise<Row> {
  if (!force && cache?.sessionId === sessionId) return Promise.resolve(cache.row);
  if (inFlight?.sessionId === sessionId) return inFlight.promise;
  const promise = (async () => {
    const { data, error } = await supabase.rpc("case_settings");
    // No schema-v62 here: no map picture, and every tool at its default.
    const raw = error ? null : ((Array.isArray(data) ? data[0] : data) as Row | null);
    const row: Row = raw
      ? { map_image_url: raw.map_image_url, bag_size: raw.bag_size ?? 3, features: raw.features ?? {} }
      : NONE;
    cache = { sessionId, row };
    inFlight = null;
    listeners.forEach((l) => l(row));
    return row;
  })();
  inFlight = { sessionId, promise };
  return promise;
}

export function useCaseSettings() {
  const { session } = useSession();
  const sessionId = session?.id ?? null;
  const [row, setRow] = useState<Row | null>(() =>
    cache && cache.sessionId === sessionId ? cache.row : null,
  );

  useEffect(() => {
    if (!sessionId) return;
    let alive = true;
    const listen = (r: Row) => {
      if (alive) setRow(r);
    };
    listeners.add(listen);
    void read(sessionId).then(listen);
    const onFocus = () => void read(sessionId, true);
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      listeners.delete(listen);
      window.removeEventListener("focus", onFocus);
    };
  }, [sessionId]);

  const current = row ?? NONE;
  return {
    map_image_url: current.map_image_url,
    bag_size: current.bag_size,
    loaded: row !== null,
    /** Whether this case has the tool. Defaults apply until the read lands. */
    on: (key: FeatureKey) => isOn(current.features, key),
  };
}

/**
 * For a page that belongs to one tool: send the player back to the desk if
 * this case does not have it. Only once the answer is in, so a page does not
 * bounce away while it is still loading.
 */
export function useFeatureGate(key: FeatureKey) {
  const router = useRouter();
  const settings = useCaseSettings();
  const allowed = settings.on(key);
  useEffect(() => {
    if (settings.loaded && !allowed) router.replace("/table");
  }, [settings.loaded, allowed, router]);
  return { allowed, loaded: settings.loaded };
}
