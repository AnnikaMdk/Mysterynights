"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import ImageDrop from "@/components/ImageDrop";
import type { Lock, LockKind, Storyline } from "@/lib/types";

const KINDS: { value: LockKind; label: string; hint: string }[] = [
  { value: "keypad", label: "Keypad", hint: "Digits on a brass pad" },
  { value: "dial", label: "Dial", hint: "A combination, entered as digits" },
  { value: "text", label: "Cipher", hint: "They type the deciphered answer" },
];

/**
 * Write the locks: what the players are looking at, and what opens it.
 *
 * Only the admin can read this table. The solution, the reward and the hint
 * never reach a player's browser — they call try_lock() and are told whether
 * it opened. That's why the answer can safely be an ordinary field here.
 */
export default function LockEditor() {
  const [locks, setLocks] = useState<Lock[]>([]);
  const [storylines, setStorylines] = useState<Storyline[]>([]);
  const [storyFilter, setStoryFilter] = useState<string>("all");
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [lockRes, storyRes] = await Promise.all([
      supabase.from("locks").select("*").order("sort_order"),
      supabase.from("storylines").select("*").order("sort_order"),
    ]);

    if (lockRes.error) {
      setError(lockRes.error.message);
      setLoading(false);
      return;
    }

    setLocks((lockRes.data ?? []) as Lock[]);
    setStorylines((storyRes.data ?? []) as Storyline[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Loader is async and awaits before touching state; the rule can't see
    // across the await, so it reads this as a synchronous update.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const visible = locks.filter(
    (l) => storyFilter === "all" || l.storyline_id === storyFilter,
  );

  async function addLock() {
    const nextOrder = locks.length
      ? Math.max(...locks.map((l) => l.sort_order)) + 1
      : 1;

    const { data, error } = await supabase
      .from("locks")
      .insert({
        title: "New lock",
        prompt: "",
        kind: "keypad",
        code_length: 4,
        solution: "0000",
        sort_order: nextOrder,
        storyline_id:
          storyFilter !== "all" ? storyFilter : (storylines[0]?.id ?? null),
      })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the lock.");
      return;
    }
    setLocks((prev) => [...prev, data as Lock]);
    setRevealed((prev) => new Set(prev).add((data as Lock).id));
  }

  function edit(id: string, patch: Partial<Lock>) {
    setLocks((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  async function save(lock: Lock) {
    setSavingId(lock.id);
    setError(null);

    const { error } = await supabase
      .from("locks")
      .update({
        title: lock.title,
        prompt: lock.prompt,
        image_url: lock.image_url,
        kind: lock.kind,
        code_length: lock.code_length,
        solution: lock.solution,
        case_sensitive: lock.case_sensitive,
        success_text: lock.success_text,
        failure_text: lock.failure_text,
        hint_text: lock.hint_text,
        max_attempts: lock.max_attempts,
        storyline_id: lock.storyline_id,
      })
      .eq("id", lock.id);

    if (error) setError(error.message);
    setSavingId(null);
  }

  async function remove(id: string) {
    if (
      !window.confirm(
        "Delete this lock? Everyone's attempts and progress on it go too.",
      )
    )
      return;
    setLocks((prev) => prev.filter((l) => l.id !== id));
    const { error } = await supabase.from("locks").delete().eq("id", id);
    if (error) setError(error.message);
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[var(--th-mute)]">
        CHECKING THE CASES…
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="typewriter text-[11px] leading-relaxed tracking-[0.14em] text-[var(--th-mute-warm)]">
          THE ANSWER NEVER LEAVES THE DATABASE — PLAYERS SEND A GUESS AND ARE
          <br className="hidden sm:block" /> TOLD ONLY WHETHER IT OPENED.
        </p>
        <div className="flex items-center gap-2">
          {storylines.length > 1 && (
            <select
              value={storyFilter}
              onChange={(e) => setStoryFilter(e.target.value)}
              className="typewriter border border-[var(--th-brass)]/70 bg-[var(--th-field)] px-2 py-1.5 text-[11px] text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none"
            >
              <option value="all">All storylines</option>
              {storylines.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={addLock}
            className="btn btn-go btn-sm"
          >
            + NEW LOCK
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        {visible.map((lock) => {
          const showAnswer = revealed.has(lock.id);
          const digits = lock.kind !== "text";

          return (
            <article key={lock.id} className="paper grain p-5">
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <span className="stamp rotate-[-4deg] text-[8px]">
                    {lock.kind}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(lock.id)}
                    className="btn btn-danger btn-sm"
                  >
                    DELETE
                  </button>
                </div>

                <div className="mt-3">
                  <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                    TITLE
                  </p>
                  <input
                    value={lock.title}
                    onChange={(e) => edit(lock.id, { title: e.target.value })}
                    className="typewriter mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[15px] text-[var(--th-ink)] focus:border-[var(--th-danger)] focus:outline-none"
                  />
                </div>

                <div className="mt-3">
                  <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                    THE PUZZLE THEY SEE
                  </p>
                  <textarea
                    value={lock.prompt ?? ""}
                    rows={4}
                    onChange={(e) => edit(lock.id, { prompt: e.target.value })}
                    placeholder={"The ciphertext, the riddle, the scratched note.\nLine breaks are kept."}
                    className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none"
                  />
                </div>

                {/* The answer */}
                <div className="mt-4 border-2 border-dashed border-[var(--th-danger)]/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-danger)]">
                      WHAT OPENS IT
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealed((prev) => {
                          const next = new Set(prev);
                          if (next.has(lock.id)) next.delete(lock.id);
                          else next.add(lock.id);
                          return next;
                        })
                      }
                      className="typewriter text-[9px] tracking-[0.14em] text-[var(--th-label)] underline"
                    >
                      {showAnswer ? "HIDE" : "SHOW"}
                    </button>
                  </div>

                  <input
                    value={lock.solution}
                    type={showAnswer ? "text" : "password"}
                    inputMode={digits ? "numeric" : "text"}
                    onChange={(e) => edit(lock.id, { solution: e.target.value })}
                    className="typewriter mt-2 w-full border-0 border-b border-[var(--th-danger)]/60 bg-transparent pb-1 text-lg tracking-[0.3em] text-[var(--th-ink)] focus:outline-none"
                  />

                  {!digits && (
                    <label className="mt-2 flex cursor-pointer items-center gap-2 text-[11px] text-[var(--th-ink)]">
                      <input
                        type="checkbox"
                        checked={lock.case_sensitive}
                        onChange={(e) =>
                          edit(lock.id, { case_sensitive: e.target.checked })
                        }
                        className="h-3.5 w-3.5 accent-[var(--th-danger)]"
                      />
                      <span className="typewriter text-[9px] tracking-[0.12em]">
                        CASE SENSITIVE
                      </span>
                    </label>
                  )}
                </div>

                {/* Shape of the input */}
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                      INPUT
                    </p>
                    <select
                      value={lock.kind}
                      onChange={(e) =>
                        edit(lock.id, { kind: e.target.value as LockKind })
                      }
                      className="typewriter mt-1 w-full border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[12px] text-[var(--th-ink)] focus:outline-none"
                    >
                      {KINDS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {digits && (
                    <div>
                      <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                        DIGITS
                      </p>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={lock.code_length}
                        onChange={(e) =>
                          edit(lock.id, { code_length: Number(e.target.value) })
                        }
                        className="typewriter mt-1 w-full border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[13px] text-[var(--th-ink)] focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                      ATTEMPTS EACH
                    </p>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={lock.max_attempts}
                      onChange={(e) =>
                        edit(lock.id, { max_attempts: Number(e.target.value) })
                      }
                      className="typewriter mt-1 w-full border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[13px] text-[var(--th-ink)] focus:outline-none"
                    />
                  </div>
                </div>

                {/* What it says back */}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                      WHEN IT OPENS
                    </p>
                    <textarea
                      value={lock.success_text}
                      rows={3}
                      onChange={(e) =>
                        edit(lock.id, { success_text: e.target.value })
                      }
                      className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:outline-none"
                    />
                  </div>
                  <div>
                    <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                      ON A WRONG GUESS
                    </p>
                    <textarea
                      value={lock.failure_text}
                      rows={3}
                      onChange={(e) =>
                        edit(lock.id, { failure_text: e.target.value })
                      }
                      className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                    HINT — FOR YOU TO READ OUT, NOT SHOWN AUTOMATICALLY
                  </p>
                  <textarea
                    value={lock.hint_text ?? ""}
                    rows={2}
                    onChange={(e) => edit(lock.id, { hint_text: e.target.value })}
                    className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:outline-none"
                  />
                </div>

                <div className="mt-3">
                  <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                    PART OF WHICH STORYLINE
                  </p>
                  <select
                    value={lock.storyline_id ?? ""}
                    onChange={(e) =>
                      edit(lock.id, { storyline_id: e.target.value || null })
                    }
                    className="typewriter mt-1 w-full border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[13px] text-[var(--th-ink)] focus:outline-none"
                  >
                    <option value="">Unassigned — hidden from players</option>
                    {storylines.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>

                <ImageDrop
                  className="mt-3"
                  label="PICTURE OF THE LOCK (OPTIONAL)"
                  value={lock.image_url}
                  prefix="locks"
                  onChange={(url) => edit(lock.id, { image_url: url })}
                />

                <button
                  type="button"
                  onClick={() => save(lock)}
                  disabled={savingId === lock.id}
                  className="btn btn-primary mt-4"
                >
                  {savingId === lock.id ? "SAVING…" : "SAVE LOCK"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length === 0 && (
        <p className="typewriter py-12 text-center text-[11px] tracking-[0.16em] text-[var(--th-mute)]">
          NO LOCKS YET.
        </p>
      )}
    </div>
  );
}
