"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";

/**
 * Where a screen's back link goes: the place on the map that the thing on it
 * belongs to, or the desk.
 *
 * Every file, scene, lock and device used to send its player back to /table.
 * With a map, a lock opened in the house has to go back to the house. The
 * answer is read from the thing itself rather than carried in the URL, so a
 * page reloaded, or opened from a slide, still knows where home is.
 */
type Source =
  /** The thing on this screen, found by a column of its own. */
  | {
      table: "folders" | "floor_plans" | "locks_public" | "devices_public";
      column?: "id" | "title";
      value: string | null | undefined;
    }
  /** A screen that a place can hold: the interview rooms, the request desk. */
  | { hosts: "interviews" | "requests" };

export type BackTo = {
  href: string;
  /** The place's name, or null when the way back is the desk. */
  place: string | null;
};

const DESK: BackTo = { href: "/table", place: null };

export function useBackTo(source: Source): BackTo {
  const { session } = useSession();
  const [back, setBack] = useState<BackTo>(DESK);

  const key =
    "hosts" in source
      ? `hosts:${source.hosts}`
      : `${source.table}:${source.column ?? "id"}:${source.value ?? ""}`;
  const storylineId = session?.storyline_id ?? null;

  useEffect(() => {
    let alive = true;

    const find = async (): Promise<BackTo> => {
      let placeId: string | null = null;

      if ("hosts" in source) {
        if (!storylineId) return DESK;
        const flag = source.hosts === "interviews" ? "has_interviews" : "has_requests";
        const { data } = await supabase
          .from("places")
          .select("id, title")
          .eq("storyline_id", storylineId)
          .eq(flag, true)
          .order("sort_order")
          .limit(1);
        const row = (data ?? [])[0] as { id: string; title: string } | undefined;
        return row ? { href: `/place/${row.id}`, place: row.title } : DESK;
      }

      if (!source.value) return DESK;
      let query = supabase
        .from(source.table)
        .select("place_id")
        .eq(source.column ?? "id", source.value);
      // A title is only unique within a case.
      if (source.column === "title" && storylineId) {
        query = query.eq("storyline_id", storylineId);
      }
      const { data, error } = await query.limit(1);
      // No schema-v59 here, or nothing found: the desk, as before.
      if (error) return DESK;
      placeId = ((data ?? [])[0] as { place_id?: string | null } | undefined)?.place_id ?? null;
      if (!placeId) return DESK;

      const { data: place } = await supabase
        .from("places")
        .select("id, title")
        .eq("id", placeId)
        .maybeSingle();
      // A place since deleted: its things are back on the desk.
      return place
        ? { href: `/place/${place.id}`, place: (place as { title: string }).title }
        : DESK;
    };

    void find().then((b) => {
      if (alive) setBack(b);
    });
    return () => {
      alive = false;
    };
    // `key` stands for `source`, which is a new object on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, storylineId]);

  return back;
}
