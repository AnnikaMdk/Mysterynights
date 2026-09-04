"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import InterviewRoom from "@/components/interview/InterviewRoom";
import type { Folder, InterviewQuestion } from "@/lib/types";

/**
 * One person, in the chair.
 *
 * Nothing here checks whether this player is allowed to be in the room —
 * interview_questions has a policy that says so, and a folder whose questions
 * come back empty is one that has not been released. Re-stating the rule in
 * TypeScript would only give it somewhere to be wrong.
 */
export default function InterviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { player, loading: sessionLoading } = useSession();

  const [person, setPerson] = useState<Folder | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<InterviewQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (folderId: string, playerId: string) => {
      const [folderRes, questionRes] = await Promise.all([
        supabase.from("folders").select("*").eq("id", folderId).maybeSingle(),
        supabase
          .from("interview_questions")
          .select("*")
          .eq("folder_id", folderId)
          .order("sort_order"),
      ]);

      if (questionRes.error) {
        setError(questionRes.error.message);
        setLoading(false);
        return;
      }

      const rows = (questionRes.data ?? []) as InterviewQuestion[];

      // No questions means no access, not an empty interview — the policy
      // filtered them out. Say so plainly rather than showing an empty room.
      if (rows.length === 0) {
        setError(
          "This interview has not been released to your case yet. It will " +
            "appear on the roster the moment it is.",
        );
        setLoading(false);
        return;
      }

      const { data: askedRows } = await supabase
        .from("interview_asked")
        .select("question_id")
        .eq("player_id", playerId)
        .in(
          "question_id",
          rows.map((r) => r.id),
        );

      setPerson((folderRes.data as Folder | null) ?? null);
      setQuestions(rows);
      setAsked(new Set((askedRows ?? []).map((r) => r.question_id)));
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (sessionLoading || !player || !params?.id) return;

    // Deferred off the synchronous phase — see the note on the same pattern
    // in src/app/interviews/page.tsx.
    const folderId = params.id;
    const playerId = player.id;
    let active = true;
    void Promise.resolve().then(() =>
      active ? load(folderId, playerId) : undefined,
    );

    return () => {
      active = false;
    };
  }, [sessionLoading, player, params?.id, load]);

  /**
   * Put a question to them.
   *
   * The card opens first and the write follows. Recording that you asked is
   * a convenience — it greys the line out afterwards so a group splitting
   * five suspects between them can see what has been covered — and it is not
   * worth making anybody wait on a round trip to hear an answer. If the write
   * fails the answer is still correct; the line simply is not marked.
   */
  async function ask(question: InterviewQuestion) {
    setOpen(question);

    if (!player || asked.has(question.id)) return;

    setAsked((prev) => new Set(prev).add(question.id));

    const { error: askError } = await supabase
      .from("interview_asked")
      .upsert(
        { player_id: player.id, question_id: question.id },
        { onConflict: "player_id,question_id", ignoreDuplicates: true },
      );

    if (askError) {
      console.error("[mn] could not record the question as asked:", askError.message);
    }
  }

  return (
    <InterviewRoom
      person={
        person ?? {
          id: params?.id ?? "",
          storyline_id: null,
          title: "SUBJECT",
          subject: null,
          kind: "person",
          cover_label: null,
          is_suspect: false,
          interview_room_url: null,
          interview_figure_url: null,
          interview_intro: null,
          sort_order: 0,
          created_at: "",
        }
      }
      questions={questions}
      asked={asked}
      open={open}
      onAsk={ask}
      onClose={() => setOpen(null)}
      onBack={() => router.push("/interviews")}
      busy={sessionLoading || loading}
      error={error}
    />
  );
}
