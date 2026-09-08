"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { Folder, InterviewQuestion, InterviewReply } from "@/lib/types";

/**
 * Writing the interviews.
 *
 * An interview belongs to a person, and a person is already a folder, so this
 * edits folders rather than introducing anything new to manage. Only person
 * folders appear: a topic file has nobody to put in the chair.
 *
 * There is deliberately no release switch here. interview_questions keys its
 * policy off the same session_access row the folder does, so releasing
 * somebody's file opens their interview room with it — one switch, one rule,
 * and no second place for the two to disagree. The panel says so out loud,
 * because a rule you cannot see is one people work around.
 */
export default function InterviewEditor() {
  const [people, setPeople] = useState<Folder[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  /** Replies, keyed by the question they belong to. */
  const [replies, setReplies] = useState<Record<string, InterviewReply[]>>({});
  const [counts, setCounts] = useState<Record<string, number>>({});

  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const selected = people.find((p) => p.id === selectedId) ?? null;

  const loadPeople = useCallback(async () => {
    const [folderRes, questionRes] = await Promise.all([
      supabase
        .from("folders")
        .select("*")
        .eq("kind", "person")
        .order("sort_order"),
      supabase.from("interview_questions").select("folder_id"),
    ]);

    if (folderRes.error) {
      setError(folderRes.error.message);
      setLoaded(true);
      return;
    }

    // A missing table here means schema-v16 has not been run. Say which file
    // rather than showing an empty panel that looks like there is nothing to
    // edit.
    if (questionRes.error) {
      setError(
        `${questionRes.error.message} — run supabase/schema-v16.sql if you have not yet.`,
      );
    }

    const tally: Record<string, number> = {};
    for (const row of questionRes.data ?? []) {
      tally[row.folder_id] = (tally[row.folder_id] ?? 0) + 1;
    }

    setPeople((folderRes.data ?? []) as Folder[]);
    setCounts(tally);
    setLoaded(true);
  }, []);

  const loadQuestions = useCallback(async (folderId: string) => {
    const { data, error: qError } = await supabase
      .from("interview_questions")
      .select("*")
      .eq("folder_id", folderId)
      .order("sort_order");

    if (qError) {
      setError(qError.message);
      return;
    }

    const rows = (data ?? []) as InterviewQuestion[];
    setQuestions(rows);

    if (rows.length === 0) {
      setReplies({});
      return;
    }

    const { data: replyRows } = await supabase
      .from("interview_replies")
      .select("*")
      .in(
        "question_id",
        rows.map((q) => q.id),
      )
      .order("sort_order");

    const grouped: Record<string, InterviewReply[]> = {};
    for (const r of (replyRows ?? []) as InterviewReply[]) {
      (grouped[r.question_id] ??= []).push(r);
    }
    setReplies(grouped);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => (active ? loadPeople() : undefined));
    return () => {
      active = false;
    };
  }, [loadPeople]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void Promise.resolve().then(() =>
      active ? loadQuestions(selectedId) : undefined,
    );
    return () => {
      active = false;
    };
  }, [selectedId, loadQuestions]);

  /** Edit the selected person in place; nothing is written until SAVE. */
  function editPerson(patch: Partial<Folder>) {
    setPeople((prev) =>
      prev.map((p) => (p.id === selectedId ? { ...p, ...patch } : p)),
    );
  }

  async function savePerson() {
    if (!selected) return;
    setSaving(true);
    setError(null);

    const { error: sError } = await supabase
      .from("folders")
      .update({
        interview_intro: selected.interview_intro,
        interview_room_url: selected.interview_room_url,
        interview_figure_url: selected.interview_figure_url,
      })
      .eq("id", selected.id);

    if (sError) setError(sError.message);
    else setNote("The room is saved.");
    setSaving(false);
  }

  async function addQuestion() {
    if (!selected) return;
    setError(null);

    const nextOrder =
      questions.length > 0
        ? Math.max(...questions.map((q) => q.sort_order)) + 1
        : 0;

    const { data, error: aError } = await supabase
      .from("interview_questions")
      .insert({
        folder_id: selected.id,
        sort_order: nextOrder,
        question: "New question",
        answer: "",
      })
      .select()
      .single();

    if (aError) {
      setError(aError.message);
      return;
    }

    setQuestions((prev) => [...prev, data as InterviewQuestion]);
    setCounts((prev) => ({ ...prev, [selected.id]: (prev[selected.id] ?? 0) + 1 }));
  }

  function editQuestion(id: string, patch: Partial<InterviewQuestion>) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    );
  }

  async function saveQuestion(q: InterviewQuestion) {
    setSaving(true);
    setError(null);

    const { error: sError } = await supabase
      .from("interview_questions")
      .update({
        question: q.question,
        answer: q.answer,
        figure_url: q.figure_url,
        sort_order: q.sort_order,
      })
      .eq("id", q.id);

    if (sError) setError(sError.message);
    else setNote("Saved.");
    setSaving(false);
  }

  async function addReply(q: InterviewQuestion) {
    const existing = replies[q.id] ?? [];
    if (existing.length >= 3) return;

    const { data, error: aError } = await supabase
      .from("interview_replies")
      .insert({
        question_id: q.id,
        sort_order: existing.length,
        reply: "Something you could say",
        response: "",
      })
      .select()
      .single();

    if (aError) {
      setError(aError.message);
      return;
    }

    setReplies((prev) => ({
      ...prev,
      [q.id]: [...(prev[q.id] ?? []), data as InterviewReply],
    }));
  }

  function editReply(qid: string, id: string, patch: Partial<InterviewReply>) {
    setReplies((prev) => ({
      ...prev,
      [qid]: (prev[qid] ?? []).map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }

  async function saveReply(r: InterviewReply) {
    setSaving(true);
    setError(null);

    const { error: sError } = await supabase
      .from("interview_replies")
      .update({
        reply: r.reply,
        response: r.response,
        figure_url: r.figure_url,
      })
      .eq("id", r.id);

    if (sError) setError(sError.message);
    else setNote("Saved.");
    setSaving(false);
  }

  async function removeReply(r: InterviewReply) {
    if (!window.confirm(`Delete this line?\n\n"${r.reply}"`)) return;

    setReplies((prev) => ({
      ...prev,
      [r.question_id]: (prev[r.question_id] ?? []).filter((x) => x.id !== r.id),
    }));

    const { error: dError } = await supabase
      .from("interview_replies")
      .delete()
      .eq("id", r.id);

    if (dError) setError(dError.message);
  }

  async function removeQuestion(q: InterviewQuestion) {
    if (
      !window.confirm(
        `Delete this question?\n\n"${q.question}"\n\nThe answer goes with it, ` +
          "and so does the record of who has already asked it.",
      )
    )
      return;

    setQuestions((prev) => prev.filter((x) => x.id !== q.id));
    if (selectedId) {
      setCounts((prev) => ({
        ...prev,
        [selectedId]: Math.max(0, (prev[selectedId] ?? 1) - 1),
      }));
    }

    const { error: dError } = await supabase
      .from("interview_questions")
      .delete()
      .eq("id", q.id);

    if (dError) setError(dError.message);
  }

  /** Swap a question with its neighbour, and persist both new orders. */
  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;

    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];

    // Renumber from zero rather than swapping the two values: a list that has
    // been edited by hand can hold duplicate or gapped orders, and swapping
    // preserves the mess.
    const renumbered = next.map((q, i) => ({ ...q, sort_order: i }));
    setQuestions(renumbered);

    const { error: mError } = await supabase
      .from("interview_questions")
      .upsert(
        renumbered.map((q) => ({
          id: q.id,
          folder_id: q.folder_id,
          question: q.question,
          answer: q.answer,
          tell: q.tell,
          sort_order: q.sort_order,
        })),
      );

    if (mError) setError(mError.message);
  }

  if (!loaded) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[var(--th-mute)]">
        OPENING THE INTERVIEW FILES…
      </p>
    );
  }

  return (
    <div className="mt-6">
      {error && (
        <p className="mb-4 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 font-mono text-[11px] text-[var(--th-err)]">
          {error}
        </p>
      )}
      {note && !error && (
        <p className="mb-4 font-mono text-[11px] text-[var(--th-ok)]">{note}</p>
      )}

      <p className="typewriter text-[11px] leading-relaxed tracking-[0.14em] text-[var(--th-mute-warm)]">
        FIVE OR SO QUESTIONS EACH, AND WHAT THEY SAY BACK.
        <br className="hidden sm:block" /> RELEASING SOMEBODY&rsquo;S FILE TO A
        CASE OPENS THEIR INTERVIEW ROOM WITH IT — THERE IS NO SEPARATE SWITCH.
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[16rem_1fr]">
        {/* Who there is to interview */}
        <nav className="flex flex-col gap-1.5">
          {people.length === 0 && (
            <p className="dossier-body text-[12px]">
              No person files yet. Make one under FILES first — an interview
              hangs off the person, not the other way round.
            </p>
          )}
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`typewriter flex items-center justify-between gap-2 border px-3 py-2 text-left text-[11px] tracking-[0.12em] transition ${
                selectedId === p.id
                  ? "border-[var(--th-danger)] bg-[var(--th-danger)]/10 text-[var(--th-danger)]"
                  : "border-[var(--th-label)]/40 text-[var(--th-label)] hover:border-[var(--th-danger)]"
              }`}
            >
              <span className="truncate">{p.title}</span>
              <span className="shrink-0 text-[9px] opacity-70">
                {counts[p.id] ? `${counts[p.id]} Q` : "—"}
              </span>
            </button>
          ))}
        </nav>

        {/* The room, and the questions put in it */}
        <section>
          {!selected ? (
            <p className="dossier-body text-[12px]">
              Pick somebody on the left.
            </p>
          ) : (
            <>
              <div className="border border-dashed border-[var(--th-label)]/50 p-4">
                <p className="typewriter text-[9px] tracking-[0.22em] text-[var(--th-label)]">
                  THE ROOM — {selected.title.toUpperCase()}
                </p>

                <div className="mt-3">
                  <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                    WHAT THE ROOM SAYS BEFORE THE FIRST QUESTION
                  </p>
                  <textarea
                    value={selected.interview_intro ?? ""}
                    rows={2}
                    onChange={(e) => editPerson({ interview_intro: e.target.value })}
                    placeholder="She was already sitting down when you came in."
                    className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none"
                  />
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <ImageDrop
                    label="THE ROOM BEHIND THEM"
                    value={selected.interview_room_url}
                    prefix="interviews"
                    onChange={(url) => editPerson({ interview_room_url: url })}
                  />
                  <ImageDrop
                    label="THEM, CUT OUT (TRANSPARENT PNG)"
                    value={selected.interview_figure_url}
                    prefix="interviews"
                    onChange={(url) => editPerson({ interview_figure_url: url })}
                  />
                </div>

                <p className="dossier-body mt-2 text-[11px]">
                  Crop the cut-out to the person before uploading. Empty canvas
                  around them is not ignored — the picture is scaled to fit its
                  box, so transparent margin makes them render smaller.
                </p>

                <button
                  type="button"
                  onClick={savePerson}
                  disabled={saving}
                  className="btn btn-primary btn-sm mt-3"
                >
                  {saving ? "SAVING…" : "SAVE THE ROOM"}
                </button>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[var(--th-label)]">
                  QUESTIONS ({questions.length})
                </p>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="btn btn-go btn-sm"
                >
                  + QUESTION
                </button>
              </div>

              <ol className="mt-3 flex flex-col gap-3">
                {questions.map((q, i) => (
                  <li
                    key={q.id}
                    className="border border-[var(--th-label)]/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                        LINE {i + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => move(i, -1)}
                          disabled={i === 0}
                          aria-label={`Move line ${i + 1} earlier`}
                          className="btn btn-ghost btn-sm"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => move(i, 1)}
                          disabled={i === questions.length - 1}
                          aria-label={`Move line ${i + 1} later`}
                          className="btn btn-ghost btn-sm"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removeQuestion(q)}
                          aria-label={`Delete line ${i + 1}`}
                          className="btn btn-danger btn-sm"
                        >
                          DELETE
                        </button>
                      </div>
                    </div>

                    <input
                      value={q.question}
                      onChange={(e) => editQuestion(q.id, { question: e.target.value })}
                      placeholder="What you put to them"
                      className="dossier-body mt-2 w-full border-b border-[var(--th-label)]/50 bg-transparent pb-1 focus:border-[var(--th-danger)] focus:outline-none"
                    />

                    <textarea
                      value={q.answer}
                      rows={4}
                      onChange={(e) => editQuestion(q.id, { answer: e.target.value })}
                      placeholder="What they say back"
                      className="dossier-body mt-2 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none"
                    />

                    {/* How they are while giving this answer. This is the
                        body-language mechanic: a player should read the
                        posture, not be told what it means. Leave it empty and
                        the person's default picture is used. */}
                    <ImageDrop
                      className="mt-3"
                      label="HOW THEY ARE WHILE ANSWERING (OPTIONAL)"
                      value={q.figure_url}
                      prefix="interviews"
                      onChange={(url) => editQuestion(q.id, { figure_url: url })}
                    />

                    <button
                      type="button"
                      onClick={() => saveQuestion(q)}
                      disabled={saving}
                      className="btn btn-primary btn-sm mt-3"
                    >
                      {saving ? "SAVING…" : "SAVE LINE"}
                    </button>

                    {/* What the player can say back. Three is the shape the
                        room is built for; none of them is correct and all
                        three stay open to a player, so write them as three
                        different pressures rather than one right answer and
                        two wrong ones. */}
                    <div className="mt-4 border-l-2 border-[var(--th-label)]/30 pl-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                          WHAT THEY CAN SAY BACK ({(replies[q.id] ?? []).length}/3)
                        </p>
                        {(replies[q.id] ?? []).length < 3 && (
                          <button
                            type="button"
                            onClick={() => addReply(q)}
                            className="btn btn-go btn-sm"
                          >
                            + LINE
                          </button>
                        )}
                      </div>

                      {(replies[q.id] ?? []).length === 0 && (
                        <p className="dossier-body mt-2 text-[11px]">
                          None yet. Without these the answer simply ends and the
                          player closes the card.
                        </p>
                      )}

                      {(replies[q.id] ?? []).map((r, ri) => (
                        <div
                          key={r.id}
                          className="mt-3 border border-[var(--th-label)]/30 p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="typewriter text-[9px] tracking-[0.18em] text-[var(--th-label)]">
                              OPTION {ri + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeReply(r)}
                              aria-label={`Delete option ${ri + 1}`}
                              className="btn btn-danger btn-sm"
                            >
                              DELETE
                            </button>
                          </div>

                          <input
                            value={r.reply}
                            onChange={(e) =>
                              editReply(q.id, r.id, { reply: e.target.value })
                            }
                            placeholder="What the player says"
                            className="dossier-body mt-2 w-full border-b border-[var(--th-label)]/50 bg-transparent pb-1 focus:border-[var(--th-danger)] focus:outline-none"
                          />

                          <textarea
                            value={r.response}
                            rows={3}
                            onChange={(e) =>
                              editReply(q.id, r.id, { response: e.target.value })
                            }
                            placeholder="What they say back to that line"
                            className="dossier-body mt-2 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none"
                          />

                          <ImageDrop
                            className="mt-2"
                            label="HOW THEY ARE AFTER THIS LINE (OPTIONAL)"
                            value={r.figure_url}
                            prefix="interviews"
                            onChange={(url) =>
                              editReply(q.id, r.id, { figure_url: url })
                            }
                          />

                          <button
                            type="button"
                            onClick={() => saveReply(r)}
                            disabled={saving}
                            className="btn btn-primary btn-sm mt-2"
                          >
                            {saving ? "SAVING…" : "SAVE OPTION"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>

              {questions.length === 0 && (
                <p className="dossier-body mt-3 text-[12px]">
                  Nothing to ask them yet.
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
