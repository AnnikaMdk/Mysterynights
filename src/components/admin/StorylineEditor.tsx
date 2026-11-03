"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { coerceTheme, THEMES, THEME_LABELS, type Theme } from "@/lib/theme";
import ImageDrop from "@/components/ImageDrop";
import { useSession } from "@/components/SessionProvider";
import type { Folder, Storyline, StorylineSolution } from "@/lib/types";

/**
 * The cases players can pick from. A storyline holds folders, and folders
 * hold the pages people actually read.
 */
export default function StorylineEditor() {
  const router = useRouter();
  const { refreshPlayer } = useSession();
  const [items, setItems] = useState<Storyline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});

  /**
   * The entrance a visitor gets before they are on any case. One row in
   * app_settings, admin-write only — deliberately not a player preference.
   * See supabase/schema-v14.sql.
   */
  const [landingTheme, setLandingTheme] = useState<Theme | null>(null);

  /** The names a player can be accused of, per storyline. */
  const [suspects, setSuspects] = useState<
    Record<string, Pick<Folder, "id" | "title">[]>
  >({});
  /** Who did it, per storyline. Admin-only table — see schema-v7.sql. */
  const [solutions, setSolutions] = useState<Record<string, StorylineSolution>>(
    {},
  );

  useEffect(() => {
    (async () => {
      const [storyRes, folderRes, solutionRes] = await Promise.all([
        supabase.from("storylines").select("*").order("sort_order"),
        supabase
          .from("folders")
          .select("id, title, storyline_id, is_suspect")
          .order("sort_order"),
        supabase.from("storyline_solutions").select("*"),
      ]);

      // Its own read: it isn't per-storyline, and a failure here should cost
      // the front-door control, not the whole case list.
      const { data: house } = await supabase
        .from("app_settings")
        .select("landing_theme")
        .maybeSingle();
      if (house) setLandingTheme(coerceTheme(house.landing_theme));

      if (storyRes.error) {
        setError(storyRes.error.message);
        setLoading(false);
        return;
      }

      setItems((storyRes.data ?? []) as Storyline[]);

      const tally: Record<string, number> = {};
      const named: Record<string, Pick<Folder, "id" | "title">[]> = {};
      for (const f of (folderRes.data ?? []) as (Pick<
        Folder,
        "id" | "title" | "is_suspect"
      > & { storyline_id: string | null })[]) {
        if (!f.storyline_id) continue;
        tally[f.storyline_id] = (tally[f.storyline_id] ?? 0) + 1;
        if (f.is_suspect) {
          (named[f.storyline_id] ??= []).push({ id: f.id, title: f.title });
        }
      }
      setCounts(tally);
      setSuspects(named);

      setSolutions(
        Object.fromEntries(
          ((solutionRes.data ?? []) as StorylineSolution[]).map((s) => [
            s.storyline_id,
            s,
          ]),
        ),
      );
      setLoading(false);
    })();
  }, []);

  async function add() {
    const nextOrder = items.length
      ? Math.max(...items.map((i) => i.sort_order)) + 1
      : 1;

    const { data, error } = await supabase
      .from("storylines")
      .insert({ title: "Untitled case", blurb: "", sort_order: nextOrder })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the storyline.");
      return;
    }
    setItems((prev) => [...prev, data as Storyline]);
  }

  function edit(id: string, patch: Partial<Storyline>) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  function editSolution(
    storylineId: string,
    patch: Partial<StorylineSolution>,
  ) {
    setSolutions((prev) => {
      const base: StorylineSolution = prev[storylineId] ?? {
        storyline_id: storylineId,
        culprit_folder_id: null,
        closing_text: null,
        updated_at: new Date().toISOString(),
      };
      return { ...prev, [storylineId]: { ...base, ...patch } };
    });
  }

  async function save(item: Storyline) {
    setSavingId(item.id);

    const { error } = await supabase
      .from("storylines")
      .update({
        title: item.title,
        blurb: item.blurb,
        cover_image_url: item.cover_image_url,
        is_published: item.is_published,
        theme: item.theme,
      })
      .eq("id", item.id);

    if (error) {
      setError(error.message);
      setSavingId(null);
      return;
    }

    // The answer lives in its own table so that it isn't sitting on a row
    // every player can read. Only written if the case has one on file.
    const solution = solutions[item.id];
    if (solution) {
      const { error: solutionError } = await supabase
        .from("storyline_solutions")
        .upsert(
          {
            storyline_id: item.id,
            culprit_folder_id: solution.culprit_folder_id,
            closing_text: solution.closing_text,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "storyline_id" },
        );
      if (solutionError) setError(solutionError.message);
    }

    setSavingId(null);
  }

  /**
   * A case's world saves the moment it is picked, like the front door's.
   * It used to wait for the case's SAVE button, so a world picked and left
   * looked chosen and was never written: the case stayed in the terminal.
   * Then the session reads it again, so this screen and the desk repaint now
   * rather than on the next reload. Other rooms on the case get it the next
   * time they load a page.
   */
  async function saveTheme(id: string, next: Theme) {
    const previous = items.find((s) => s.id === id)?.theme;
    edit(id, { theme: next });
    const { error } = await supabase.from("storylines").update({ theme: next }).eq("id", id);
    if (error) {
      if (previous) edit(id, { theme: previous });
      setError(error.message);
      return;
    }
    await refreshPlayer();
  }

  async function saveLandingTheme(next: Theme) {
    const previous = landingTheme;
    setLandingTheme(next);

    const { error } = await supabase
      .from("app_settings")
      .update({ landing_theme: next, updated_at: new Date().toISOString() })
      .eq("id", true);

    // Put it back if the write was refused, rather than showing a switch that
    // says one thing while the database says another.
    if (error) {
      setLandingTheme(previous);
      setError(error.message);
      return;
    }

    // The front door is read on the server, in the root layout, so nothing on
    // screen knows it changed. Refresh re-runs that read — without this the
    // setting is saved but the app keeps showing the old entrance until a
    // manual reload, which looks exactly like the save having failed.
    router.refresh();
  }

  async function remove(id: string) {
    if (
      !window.confirm(
        "Delete this storyline? Its files, pages, evidence and any cases played on it go too.",
      )
    )
      return;
    setItems((prev) => prev.filter((i) => i.id !== id));
    const { error } = await supabase.from("storylines").delete().eq("id", id);
    if (error) setError(error.message);
  }

  if (loading) {
    return (
      <p className="typewriter mt-16 text-center text-xs tracking-[0.3em] text-[var(--th-mute)]">
        OPENING THE CASE LIST…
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

      {/* The front door. Separate from the list because it is not a property
          of any one case — it is what somebody sees before they have picked
          one, and at an event it is what is on the projector. */}
      <div className="mb-6 border border-dashed border-[var(--th-label)]/50 p-4">
        <p className="typewriter text-[9px] tracking-[0.22em] text-[var(--th-label)]">
          THE FRONT DOOR — WHAT VISITORS SEE BEFORE A CASE
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {THEMES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => saveLandingTheme(t)}
              disabled={landingTheme === null}
              className={`typewriter border px-3 py-1.5 text-[10px] tracking-[0.16em] transition ${
                landingTheme === t
                  ? "border-[var(--th-danger)] bg-[var(--th-danger)]/15 text-[var(--th-danger)]"
                  : "border-[var(--th-label)]/50 text-[var(--th-label)] hover:border-[var(--th-danger)]"
              }`}
            >
              {THEME_LABELS[t]}
            </button>
          ))}
        </div>
        <p className="dossier-body mt-2 text-[11px]">
          {landingTheme === null
            ? "Not loaded — run supabase/schema-v14.sql if this stays blank."
            : "This is only for visitors who are not on a case yet. The moment somebody joins one, that case's own theme takes over — including here. If the entrance looks wrong to you, check the case you are on below, not this. Players cannot change either."}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="typewriter text-[11px] leading-relaxed tracking-[0.14em] text-[var(--th-mute-warm)]">
          PLAYERS PICK ONE OF THESE BEFORE THEY REACH THE TABLE.
          <br className="hidden sm:block" /> ONLY PUBLISHED CASES ARE OFFERED.
        </p>
        <button
          type="button"
          onClick={add}
          className="btn btn-go btn-sm"
        >
          + NEW STORYLINE
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <article key={item.id} className="paper grain p-5">
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                  {counts[item.id] ?? 0} FILE{(counts[item.id] ?? 0) === 1 ? "" : "S"}
                </span>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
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
                  value={item.title}
                  onChange={(e) => edit(item.id, { title: e.target.value })}
                  className="typewriter mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[15px] text-[var(--th-ink)] focus:border-[var(--th-danger)] focus:outline-none"
                />
              </div>

              <div className="mt-3">
                <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                  THE HOOK PLAYERS SEE
                </p>
                <textarea
                  value={item.blurb ?? ""}
                  rows={3}
                  onChange={(e) => edit(item.id, { blurb: e.target.value })}
                  className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none"
                />
              </div>

              <ImageDrop
                className="mt-3"
                label="COVER"
                value={item.cover_image_url}
                prefix="storylines"
                onChange={(url) => edit(item.id, { cover_image_url: url })}
              />

              {/* The theme lives on the case, not in a player's browser, so
                  that everyone at one table sees the same world. See
                  supabase/schema-v13.sql. */}
              <div className="mt-3">
                <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                  THE WORLD IT IS PLAYED IN
                </p>
                <select
                  value={item.theme}
                  onChange={(e) =>
                    void saveTheme(item.id, e.target.value as Theme)
                  }
                  className="dossier-body mt-1 w-full border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none"
                >
                  {THEMES.map((t) => (
                    <option key={t} value={t}>
                      {THEME_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-[var(--th-ink)]">
                <input
                  type="checkbox"
                  checked={item.is_published}
                  onChange={(e) => edit(item.id, { is_published: e.target.checked })}
                  className="h-4 w-4 accent-[var(--th-danger)]"
                />
                <span className="typewriter text-[10px] tracking-[0.14em]">
                  PUBLISHED — PLAYERS CAN PICK IT
                </span>
              </label>

              {/* The answer. Lives in storyline_solutions, which has no
                  player SELECT policy at all — this never reaches a browser
                  until settle_case() puts it there. */}
              <div className="mt-4 border-t-2 border-dashed border-[var(--th-danger)]/40 pt-3">
                <p className="typewriter text-[9px] tracking-[0.2em] text-[var(--th-danger)]">
                  WHO DID IT — NEVER SENT TO A PLAYER
                </p>
                <select
                  value={solutions[item.id]?.culprit_folder_id ?? ""}
                  onChange={(e) =>
                    editSolution(item.id, {
                      culprit_folder_id: e.target.value || null,
                    })
                  }
                  className="typewriter mt-1 w-full border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-[13px] text-[var(--th-ink)] focus:outline-none"
                >
                  <option value="">
                    Nobody on file — the app scores nothing
                  </option>
                  {(suspects[item.id] ?? []).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title}
                    </option>
                  ))}
                </select>

                {(suspects[item.id] ?? []).length === 0 && (
                  <p className="typewriter mt-1.5 text-[9px] leading-relaxed tracking-[0.1em] text-[var(--th-label)]">
                    NO NAMES TO PICK FROM. TICK{" "}
                    <span className="text-[var(--th-danger)]">CAN BE ACCUSED</span> ON
                    THE SUSPECTS&apos; FILES FIRST.
                  </p>
                )}

                <p className="typewriter mt-3 text-[9px] tracking-[0.2em] text-[var(--th-label)]">
                  READ OUT WHEN THE CASE IS SETTLED
                </p>
                <textarea
                  value={solutions[item.id]?.closing_text ?? ""}
                  rows={3}
                  placeholder="Optional. Leave it blank if the last lock is already the read-out."
                  onChange={(e) =>
                    editSolution(item.id, { closing_text: e.target.value })
                  }
                  className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 placeholder:text-[var(--th-label)]/60 focus:border-[var(--th-danger)] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => save(item)}
                disabled={savingId === item.id}
                className="btn btn-primary mt-4"
              >
                {savingId === item.id ? "SAVING…" : "SAVE"}
              </button>
            </div>
          </article>
        ))}
      </div>

      {items.length === 0 && (
        <p className="typewriter py-12 text-center text-[11px] tracking-[0.16em] text-[var(--th-mute)]">
          NO STORYLINES YET.
        </p>
      )}
    </div>
  );
}
