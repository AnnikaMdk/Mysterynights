"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import InterviewGrid from "@/components/interview/InterviewGrid";
import type { Folder, InterviewRosterRow } from "@/lib/types";

/**
 * Who you can go and talk to.
 *
 * The list is derived from the questions rather than from the folders, which
 * is the important bit: interview_questions carries the same release policy
 * evidence does, so asking it "what can I see?" and then fetching only those
 * people means the roster cannot show somebody whose file has not been
 * released. Reading the folders first and filtering afterwards would put that
 * rule in this file, where it would be a second copy of it — free to drift
 * from the one in the database that actually decides.
 */
export default function InterviewsPage() {
  const router = useRouter();
  const { player, session, loading: sessionLoading } = useSession();

  const [people, setPeople] = useState<Folder[]>([]);
  /** Where each person stands with this team, by folder id. */
  const [roster, setRoster] = useState<Record<string, InterviewRosterRow>>({});
  const [picksLeft, setPicksLeft] = useState(0);
  /**
   * Whether the first read has come back — not "am I busy". A plain loading
   * flag has to be switched off from inside the effect that decides there is
   * nothing to load, which is a synchronous setState during an effect and the
   * thing React now warns about. Deriving it costs nothing and cannot get out
   * of step with the data.
   */
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    // interview_roster() (schema-v26) lists everyone released with an
    // interview, INCLUDING grouped people the team has not chosen yet — whose
    // questions the policy now withholds until they are chosen. So the roster
    // can no longer be read off interview_questions alone.
    const roster = await supabase.rpc("interview_roster");

    let folderIds: string[];
    const next: Record<string, InterviewRosterRow> = {};

    if (!roster.error) {
      // The page is always open: everybody released stays on it, whatever
      // state they are in. Nobody is hidden; they are just not clickable.
      const rows = (roster.data ?? []) as InterviewRosterRow[];
      folderIds = rows.map((r) => r.folder_id);
      for (const r of rows) next[r.folder_id] = r;
      setPicksLeft(rows[0]?.picks_left ?? 0);
    } else {
      // No schema-v26 on this database: no groups, the roster as it was.
      // Only the folder ids RLS is willing to hand over.
      const { data: questions, error: qError } = await supabase
        .from("interview_questions")
        .select("folder_id");

      if (qError) {
        setError(qError.message);
        setLoaded(true);
        return;
      }
      folderIds = [...new Set((questions ?? []).map((q) => q.folder_id))];
    }

    setRoster(next);

    if (folderIds.length === 0) {
      setPeople([]);
      setLoaded(true);
      return;
    }

    const { data: folders, error: fError } = await supabase
      .from("folders")
      .select("*")
      .in("id", folderIds)
      .order("sort_order");

    if (fError) {
      setError(fError.message);
      setLoaded(true);
      return;
    }

    // interview_questions_select begins with is_admin(), so a game manager
    // sitting at a desk is handed every interview in the database — other
    // storylines included. Correct for authoring, wrong for playing. Narrow
    // to the case in hand. Presentation only: a player is already limited to
    // what has been released to them and this changes nothing for them.
    const storylineId = session?.storyline_id ?? null;
    setPeople(
      ((folders ?? []) as Folder[]).filter(
        (f) => !storylineId || f.storyline_id === storylineId,
      ),
    );
    setLoaded(true);
  }, [session?.storyline_id]);

  useEffect(() => {
    if (sessionLoading || !player) return;

    // Deferred off the synchronous phase of the effect, the same way
    // SessionProvider kicks off its first read. Calling load() straight from
    // the body puts its first setState in the same tick as the render that
    // scheduled the effect, which is the cascade React now warns about.
    let active = true;
    void Promise.resolve().then(() => (active ? load() : undefined));

    return () => {
      active = false;
    };
  }, [sessionLoading, player, load]);

  // A file released mid-game should put its person on the roster without
  // anybody reloading, the same way the desk works.
  useEffect(() => {
    if (!session) return;

    const channel = supabase
      .channel(`interviews:${session.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "session_access" },
        () => load(),
      )
      // A teammate choosing, or the manager granting, changes the roster.
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_interview_picks",
          filter: `session_id=eq.${session.id}`,
        },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, load]);

  /** Spend one of this arc's interviews on a person, then go in. */
  async function choose(person: Folder) {
    const after = picksLeft - 1;
    if (
      !window.confirm(
        `Question ${person.title}?\n\n` +
          (after > 0
            ? `That leaves you ${after} more at this stage of the case. `
            : `That is your last interview until the case moves on. `) +
          `You cannot come back to them afterwards.`,
      )
    )
      return;

    const { data, error: pickError } = await supabase.rpc("pick_interview", {
      p_folder_id: person.id,
    });
    const row = (Array.isArray(data) ? data[0] : data) as
      | { ok: boolean; message: string }
      | undefined;

    if (pickError || !row?.ok) {
      setError(pickError?.message ?? row?.message ?? "That choice did not go through.");
      await load();
      return;
    }
    router.push(`/interviews/${person.id}`);
  }

  return (
    <InterviewGrid
      people={people}
      roster={roster}
      picksLeft={picksLeft}
      onChoose={choose}
      busy={sessionLoading || (!!player && !loaded)}
      error={error}
      onOpen={(id) => router.push(`/interviews/${id}`)}
      onBack={() => router.push("/table")}
    />
  );
}
