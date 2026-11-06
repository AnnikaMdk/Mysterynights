"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import InterviewRoom from "@/components/interview/InterviewRoom";
import type {
  AskResult,
  Folder,
  InterviewQuestion,
  InterviewReply,
  InterviewRosterRow,
} from "@/lib/types";
import { useFeatureGate } from "@/lib/caseSettings";
import { useScreenLoading } from "@/lib/screenReady";

/**
 * One person, in the chair.
 *
 * Nothing here checks whether this player is allowed to be in the room —
 * interview_questions has a policy that says so, and a folder whose questions
 * come back empty is one that has not been released. Re-stating the rule in
 * TypeScript would only give it somewhere to be wrong.
 */
export default function InterviewPage() {
  // Back to the desk if this case does not have interviews.
  useFeatureGate("interviews");
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { player, loading: sessionLoading } = useSession();

  const [person, setPerson] = useState<Folder | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<InterviewQuestion | null>(null);
  const [replies, setReplies] = useState<InterviewReply[]>([]);
  const [chosen, setChosen] = useState<InterviewReply | null>(null);
  const [heard, setHeard] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  useScreenLoading(loading);
  const [error, setError] = useState<string | null>(null);
  /** The last thing they typed, and what came back. */
  const [typed, setTyped] = useState<{ asked: string; result: AskResult } | null>(
    null,
  );
  /** Set when this team used their interview on this person in an earlier
   *  round. What is left of it is a few lines, and no way to ask anything. */
  const [summary, setSummary] = useState<string | null>(null);

  const load = useCallback(
    async (folderId: string, playerId: string, sessionId: string | null) => {
      const [folderRes, questionRes, roomRes] = await Promise.all([
        supabase.from("folders").select("*").eq("id", folderId).maybeSingle(),
        supabase
          .from("interview_questions")
          .select("*")
          .eq("folder_id", folderId)
          .order("sort_order"),
        sessionId
          ? supabase.from("sessions").select("show_interview_questions").eq("id", sessionId).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (questionRes.error) {
        setError(questionRes.error.message);
        setLoading(false);
        return;
      }

      // The game manager can read every question, for writing them. Sitting
      // in a room, they see what a player there would: the prepared lines only
      // once the room has been handed them, and never one still waiting on
      // evidence (schema-v76). For a player the database already does this.
      const handedOver = !!(roomRes.data as { show_interview_questions?: boolean } | null)
        ?.show_interview_questions;
      const rows = ((questionRes.data ?? []) as (InterviewQuestion & { needs?: object })[])
        .filter((r) => handedOver && (!r.needs || Object.keys(r.needs).length === 0));

      // An empty question list no longer means anything about access.
      //
      // It used to: the policy was the only thing withholding them, so no
      // rows meant not released. Since schema-v48 the prepared list is off
      // for every room until the manager hands it over, so the usual case is
      // a released interview with no questions in it — the team types their
      // own. The roster is the authority on who may be spoken to, so ask it
      // every time and let the questions be whatever they are.
      const { data: rosterRows } = await supabase.rpc("interview_roster");
      const mine = ((rosterRows ?? []) as InterviewRosterRow[]).find(
        (r) => r.folder_id === folderId,
      );

      if (mine?.state === "closed") {
        setSummary(
          mine.summary ??
            "You spoke to them. That round is over and the room is shut.",
        );
        setLoading(false);
        return;
      }

      if (!mine || mine.state === "unavailable") {
        setError(
          "This interview has not been released to your case yet. It will " +
            "appear on the roster the moment it is.",
        );
        setLoading(false);
        return;
      }

      const ids = rows.map((r) => r.id);

      // All the replies for this person in one read rather than one per
      // question opened. It is a handful of rows and it means choosing a line
      // never waits on the network.
      const [askedRes, replyRes] = await Promise.all([
        supabase
          .from("interview_asked")
          .select("question_id")
          .eq("player_id", playerId)
          .in("question_id", ids),
        supabase
          .from("interview_replies")
          .select("*")
          .in("question_id", ids)
          .order("sort_order"),
      ]);

      const askedRows = askedRes.data;
      const allReplies = (replyRes.data ?? []) as InterviewReply[];

      const { data: heardRows } = await supabase
        .from("interview_replies_seen")
        .select("reply_id")
        .eq("player_id", playerId)
        .in(
          "reply_id",
          allReplies.map((r) => r.id),
        );

      setReplies(allReplies);
      setHeard(new Set((heardRows ?? []).map((r) => r.reply_id)));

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
    const sessionId = player.current_session_id;
    let active = true;
    void Promise.resolve().then(() =>
      active ? load(folderId, playerId, sessionId) : undefined,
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
    // A new question starts the exchange over; the last answer's chosen line
    // has nothing to do with this one.
    setChosen(null);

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

  /**
   * Say one of the three things back.
   *
   * Shown first and recorded after, like asking a question: none of the three
   * is right, all of them stay available, and the record only exists so the
   * room can grey out what has already been heard. Nobody should wait on a
   * round trip to hear a line of dialogue.
   */
  async function reply(r: InterviewReply) {
    setChosen(r);

    if (!player || heard.has(r.id)) return;

    setHeard((prev) => new Set(prev).add(r.id));

    const { error: seenError } = await supabase
      .from("interview_replies_seen")
      .upsert(
        { player_id: player.id, reply_id: r.id },
        { onConflict: "player_id,reply_id", ignoreDuplicates: true },
      );

    if (seenError) {
      console.error("[mn] could not record the reply as heard:", seenError.message);
    }
  }

  // A closed interview is not a room any more. It is a page of notes.
  if (summary) {
    return (
      <main className="min-h-screen bg-[var(--th-night)] px-4 py-10 text-[var(--th-text)] sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <button
            type="button"
            onClick={() => router.push("/interviews")}
            className="font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-dim)] transition hover:text-[var(--th-accent)]"
          >
            ‹ BACK TO THE ROSTER
          </button>

          <p className="mt-8 font-mono text-[12px] tracking-[0.12em] text-[var(--th-accent)]">
            INTERVIEW CLOSED
          </p>
          <h1 className="mt-2 font-mono text-xl font-bold tracking-[0.12em] text-[var(--th-text-bright)]">
            {person?.title ?? "SUBJECT"}
          </h1>
          {person?.subject && (
            <p className="mt-1 font-mono text-[13px] text-[var(--th-text-dim)]">
              {person.subject}
            </p>
          )}

          <div className="mt-6 border-l-2 border-[var(--th-accent)] bg-[var(--th-surface)] p-5">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--th-text)]">
              {summary}
            </p>
          </div>

          <p className="mt-6 font-mono text-[12px] leading-relaxed tracking-[0.1em] text-[var(--th-text-faint)]">
            YOU QUESTIONED THEM EARLIER IN THE CASE. WHAT THEY SAID IS YOURS TO
            REMEMBER; THE ROOM IS SHUT.
          </p>
        </div>
      </main>
    );
  }

  /**
   * A question in the player's own words.
   *
   * ask_interview() does the matching in the database against the questions
   * written for this person, including the hidden ones that are never listed.
   * It answers with a row somebody wrote or with this person's own refusal;
   * nothing is generated. See supabase/schema-v43.sql.
   */
  async function askInWords(text: string) {
    const { data, error: rpcError } = await supabase.rpc("ask_interview", {
      p_folder_id: params?.id ?? "",
      p_text: text,
    });
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    const row = (Array.isArray(data) ? data[0] : data) as AskResult | null;
    if (row) setTyped({ asked: text, result: row });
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
          interview_group: null,
    interview_summary: null,
          sort_order: 0,
          created_at: "",
        }
      }
      questions={questions}
      asked={asked}
      open={open}
      replies={open ? replies.filter((r) => r.question_id === open.id) : []}
      chosen={chosen}
      heard={heard}
      onReply={reply}
      onAsk={ask}
      onType={askInWords}
      askResult={typed}
      onClose={() => {
        setOpen(null);
        setChosen(null);
      }}
      onBack={() => router.push("/interviews")}
      busy={sessionLoading || loading}
      error={error}
    />
  );
}
