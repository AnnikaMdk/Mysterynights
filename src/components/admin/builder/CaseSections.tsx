"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { THEME_LABELS, type Theme } from "@/lib/theme";
import { area, input, label, Problem, select, type Person } from "./shared";

// ---------------------------------------------------------------------------
// The look (schema-v71)
// ---------------------------------------------------------------------------

/** The colours most worth changing. Any --th-* name can be given. */
const COLOURS: { name: string; text: string }[] = [
  { name: "--th-night", text: "Background" },
  { name: "--th-surface", text: "Panels" },
  { name: "--th-text", text: "Text" },
  { name: "--th-accent", text: "Accent" },
  { name: "--th-ink", text: "Ink on paper" },
];
const SLOTS = [
  { as: "--th-font-display", text: "Headings" },
  { as: "--th-font-body", text: "Body text" },
  { as: "--th-font-print", text: "Printed matter" },
];
/** Words the screens will ask a look for. More can be added by name. */
const WORDS = ["agency", "director", "operative", "case", "suspect"];

type Look = {
  id: string | null;
  name: string;
  base: Theme;
  tokens: Record<string, string>;
  fonts: { family: string; url: string; as: string }[];
  words: Record<string, string>;
};

export function LookSection({ storyId }: { storyId: string }) {
  const [look, setLook] = useState<Look | null>(null);
  const [preset, setPreset] = useState<Theme>("noir");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    const { data: story } = await supabase.from("storylines").select("theme, theme_id").eq("id", storyId).maybeSingle();
    const s = story as { theme: Theme; theme_id: string | null } | null;
    setPreset(s?.theme ?? "noir");
    if (!s?.theme_id) return setLook(null);
    const { data } = await supabase.from("themes").select("*").eq("id", s.theme_id).maybeSingle();
    const t = data as (Look & { is_preset: boolean }) | null;
    setLook(t && !t.is_preset ? { id: t.id, name: t.name, base: t.base, tokens: t.tokens, fonts: t.fonts, words: t.words } : null);
  }, [storyId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function save() {
    if (!look) return;
    const body = { name: look.name || "A look of its own", base: look.base, tokens: look.tokens, fonts: look.fonts, words: look.words };
    const res = look.id
      ? await supabase.from("themes").update(body).eq("id", look.id).select("id").single()
      : await supabase.from("themes").insert(body).select("id").single();
    if (res.error) {
      setError(/themes_(tokens|fonts|words)_ok/.test(res.error.message)
        ? "Something in the look is not allowed. Colours must be plain colours, and fonts must come from Google Fonts."
        : res.error.message);
      return;
    }
    const id = (res.data as { id: string }).id;
    const { error: e } = await supabase.from("storylines").update({ theme_id: id }).eq("id", storyId);
    setError(e ? e.message : null);
    setSaved(!e);
    await load();
  }

  async function drop() {
    if (!window.confirm("Go back to the plain preset? The look stays saved, but this case stops using it.")) return;
    const { error: e } = await supabase.from("storylines").update({ theme_id: null }).eq("id", storyId);
    setError(e ? e.message : null);
    await load();
  }

  if (!look) {
    return (
      <div>
        <Problem text={error} />
        <p className="text-[14px] text-[var(--th-ink)]">
          This case uses the {THEME_LABELS[preset]} preset as it is. Change the preset on the STORYLINES tab.
        </p>
        <button type="button" className="btn btn-primary mt-4"
          onClick={() => setLook({ id: null, name: "", base: preset, tokens: {}, fonts: [], words: {} })}>
          GIVE IT A LOOK OF ITS OWN
        </button>
      </div>
    );
  }

  return (
    <article className="paper grain p-5">
      <div className="relative z-10 grid gap-5">
        <Problem text={error} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className={label}>NAME</p>
            <input className={input} value={look.name} onChange={(e) => setLook({ ...look, name: e.target.value })} />
          </div>
          <div>
            <p className={label}>STARTS FROM</p>
            <select className={select} value={look.base} onChange={(e) => setLook({ ...look, base: e.target.value as Theme })}>
              {(Object.keys(THEME_LABELS) as Theme[]).map((t) => <option key={t} value={t}>{THEME_LABELS[t]}</option>)}
            </select>
          </div>
        </div>

        <div>
          <p className={label}>COLOURS</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {COLOURS.map((c) => (
              <label key={c.name} className="flex items-center gap-3 text-[13px] text-[var(--th-ink)]">
                <input type="color" value={look.tokens[c.name] ?? "#000000"}
                  onChange={(e) => setLook({ ...look, tokens: { ...look.tokens, [c.name]: e.target.value } })} />
                {c.text}
                {look.tokens[c.name] && (
                  <button type="button" className="text-[11px] underline"
                    onClick={() => { const t = { ...look.tokens }; delete t[c.name]; setLook({ ...look, tokens: t }); }}>
                    use the preset&apos;s
                  </button>
                )}
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className={label}>FONTS, FROM GOOGLE FONTS</p>
          {SLOTS.map((slot) => {
            const f = look.fonts.find((x) => x.as === slot.as);
            const put = (patch: Partial<{ family: string; url: string }>) => {
              const rest = look.fonts.filter((x) => x.as !== slot.as);
              const next = { family: f?.family ?? "", url: f?.url ?? "", as: slot.as, ...patch };
              setLook({ ...look, fonts: next.family || next.url ? [...rest, next] : rest });
            };
            return (
              <div key={slot.as} className="mt-2 grid gap-2 sm:grid-cols-[8rem_1fr_2fr]">
                <span className="pt-2 text-[13px] text-[var(--th-ink)]">{slot.text}</span>
                <input className={input} placeholder="Family name" value={f?.family ?? ""} onChange={(e) => put({ family: e.target.value })} />
                <input className={input} placeholder="https://fonts.googleapis.com/css2?family=..." value={f?.url ?? ""}
                  onChange={(e) => put({ url: e.target.value })} />
              </div>
            );
          })}
        </div>

        <div>
          <p className={label}>WORDS</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {WORDS.map((w) => (
              <label key={w} className="text-[13px] text-[var(--th-ink)]">
                {w}
                <input className={input} value={look.words[w] ?? ""}
                  onChange={(e) => {
                    const words = { ...look.words, [w]: e.target.value };
                    if (!e.target.value) delete words[w];
                    setLook({ ...look, words });
                  }} />
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-go btn-sm" onClick={() => void save()}>SAVE THE LOOK</button>
          {look.id && <button type="button" className="btn btn-ghost btn-sm" onClick={() => void drop()}>USE THE PLAIN PRESET</button>}
          {saved && <span className="pt-1 text-[12px] text-[var(--th-ok)]">Saved. Rooms see it the next time a screen opens.</span>}
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Scoring (schema-v69)
// ---------------------------------------------------------------------------

type Scoring = { lock: { first: number; last: number }; scene: number; accusation: number; passed_lock: number };
const DEFAULT_SCORING: Scoring = { lock: { first: 10, last: 5 }, scene: 5, accusation: 25, passed_lock: 0 };

export function ScoringSection({ storyId }: { storyId: string }) {
  const [s, setS] = useState<Scoring>(DEFAULT_SCORING);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void supabase.from("storylines").select("scoring").eq("id", storyId).maybeSingle().then(({ data }) => {
      const stored = (data as { scoring: Partial<Scoring> } | null)?.scoring ?? {};
      setS({ ...DEFAULT_SCORING, ...stored, lock: { ...DEFAULT_SCORING.lock, ...(stored.lock ?? {}) } });
    });
  }, [storyId]);

  async function save() {
    const { error: e } = await supabase.from("storylines").update({ scoring: s }).eq("id", storyId);
    setError(e ? e.message : null);
    setSaved(!e);
  }

  const num = (value: number, set: (n: number) => void, text: string) => (
    <label className="text-[13px] text-[var(--th-ink)]">
      {text}
      <input type="number" min={0} className={input} value={value}
        onChange={(e) => { set(Number(e.target.value)); setSaved(false); }} />
    </label>
  );

  return (
    <article className="paper grain p-5">
      <div className="relative z-10 grid gap-4 sm:grid-cols-2">
        <Problem text={error} />
        {num(s.lock.first, (n) => setS({ ...s, lock: { ...s.lock, first: n } }), "A lock opened at the first try")}
        {num(s.lock.last, (n) => setS({ ...s, lock: { ...s.lock, last: n } }), "A lock opened at the last try")}
        {num(s.scene, (n) => setS({ ...s, scene: n }), "Each spot found in a scene")}
        {num(s.accusation, (n) => setS({ ...s, accusation: n }), "Naming the right person")}
        {num(s.passed_lock, (n) => setS({ ...s, passed_lock: n }), "A lock the analyst got them past")}
        <div className="sm:col-span-2">
          <button type="button" className="btn btn-go btn-sm" onClick={() => void save()}>SAVE THE POINTS</button>
          {saved && <span className="ml-3 text-[12px] text-[var(--th-ok)]">Saved. The standings follow at once.</span>}
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// The accusation (schema-v70)
// ---------------------------------------------------------------------------

type Mode = "one_culprit" | "several" | "none";

export function AccusationSection({ storyId, people }: { storyId: string; people: Person[] }) {
  const [mode, setMode] = useState<Mode>("one_culprit");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void supabase.from("accusation_config").select("mode, answers").eq("story_id", storyId).maybeSingle().then(({ data }) => {
      const c = data as { mode: Mode; answers: { character_id: string; closing_text?: string }[] } | null;
      setMode(c?.mode ?? "one_culprit");
      setAnswers(Object.fromEntries((c?.answers ?? []).map((a) => [a.character_id, a.closing_text ?? ""])));
    });
  }, [storyId]);

  async function save() {
    let e;
    if (mode === "one_culprit") {
      // One culprit is still written where the Control Room and the verdict
      // screen read it; accusation_config follows it by itself.
      const [id] = Object.keys(answers);
      ({ error: e } = await supabase.from("accusation_config").upsert({ story_id: storyId, mode, answers: [] }));
      if (!e) {
        ({ error: e } = await supabase.from("storyline_solutions").upsert({
          storyline_id: storyId, culprit_folder_id: id ?? null, closing_text: id ? answers[id] : null,
        }));
      }
    } else {
      ({ error: e } = await supabase.from("accusation_config").upsert({
        story_id: storyId, mode,
        answers: mode === "none" ? [] : Object.entries(answers).map(([character_id, closing_text]) => ({ character_id, closing_text })),
      }));
    }
    setError(e ? e.message : null);
    setSaved(!e);
  }

  function tick(id: string, on: boolean) {
    setSaved(false);
    if (mode === "one_culprit") return setAnswers(on ? { [id]: answers[id] ?? "" } : {});
    const next = { ...answers };
    if (on) next[id] = next[id] ?? "";
    else delete next[id];
    setAnswers(next);
  }

  return (
    <article className="paper grain p-5">
      <div className="relative z-10 grid gap-4">
        <Problem text={error} />
        <div>
          <p className={label}>THE ENDING</p>
          <select className={select} value={mode} onChange={(e) => { setMode(e.target.value as Mode); setSaved(false); }}>
            <option value="one_culprit">They name one person, and one is right</option>
            <option value="several">They name one person, and more than one is right</option>
            <option value="none">There is no accusation</option>
          </select>
        </div>
        {mode !== "none" && (
          <div>
            <p className={label}>WHO IS RIGHT</p>
            {people.map((p) => (
              <div key={p.id} className="mt-2">
                <label className="flex items-center gap-2 text-[13px] text-[var(--th-ink)]">
                  <input type={mode === "one_culprit" ? "radio" : "checkbox"} name="answer"
                    checked={p.id in answers} onChange={(e) => tick(p.id, e.target.checked)} />
                  {p.name}
                </label>
                {p.id in answers && (
                  <textarea rows={2} className={area} placeholder="What the players read once it is settled"
                    value={answers[p.id]} onChange={(e) => { setAnswers({ ...answers, [p.id]: e.target.value }); setSaved(false); }} />
                )}
              </div>
            ))}
            {!people.length && <p className="mt-2 text-[13px] text-[var(--th-mute)]">This case has no people yet. Add them on the FILES tab, as person files.</p>}
          </div>
        )}
        <div>
          <button type="button" className="btn btn-go btn-sm" onClick={() => void save()}>SAVE THE ENDING</button>
          {saved && <span className="ml-3 text-[12px] text-[var(--th-ok)]">Saved.</span>}
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Check, and test play (schema-v72)
// ---------------------------------------------------------------------------

export function CheckSection({ storyId }: { storyId: string }) {
  const router = useRouter();
  const [problems, setProblems] = useState<{ level: "stop" | "note"; problem: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    const { data, error: e } = await supabase.rpc("check_story", { p_story: storyId });
    setError(e ? e.message : null);
    setProblems((data ?? []) as { level: "stop" | "note"; problem: string }[]);
  }

  async function testRoom() {
    if (!window.confirm("Open a test room on this case and sit in it yourself? It stays out of the standings.")) return;
    const { error: e } = await supabase.rpc("start_test_room", { p_story: storyId });
    if (e) return setError(e.message);
    router.push("/table");
  }

  return (
    <article className="paper grain p-5">
      <div className="relative z-10">
        <Problem text={error} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void run()}>CHECK THE CASE</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void testRoom()}>PLAY IT IN A TEST ROOM</button>
        </div>
        {problems && (
          problems.length === 0
            ? <p className="mt-4 text-[14px] text-[var(--th-ok)]">Nothing found. The case can be played through.</p>
            : (
              <ul className="mt-4 grid gap-2">
                {problems.map((p, n) => (
                  <li key={n} className="text-[14px] text-[var(--th-ink)]">
                    <span className={`stamp mr-2 text-[8px] ${p.level === "stop" ? "" : "opacity-60"}`}>
                      {p.level === "stop" ? "MUST FIX" : "NOTE"}
                    </span>
                    {p.problem}
                  </li>
                ))}
              </ul>
            )
        )}
      </div>
    </article>
  );
}
