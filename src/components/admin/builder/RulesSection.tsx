"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { input, label, Problem, select, type Item, type Request, type Slide } from "./shared";

/**
 * The case's own rules: WHEN something happens, IF something is true, THEN
 * do these things (schema-v68). The rules made from slides and requests are
 * not shown here: the slides and requests sections are where those change.
 *
 * The form only offers what the engine accepts. Postgres checks every rule
 * again when it is saved, so a rule that slipped past the form is refused.
 */

type When = { kind: "slide" | "lock" | "request" | "timeline_done" | "timeline_failed"; ref: string };
type If = { kind: "always" | "lock_solved" | "slide_shown" | "flag" | "not_flag"; ref: string; mine: boolean };
type Then =
  | { kind: "show_slide"; ref: string }
  | { kind: "release"; ref: string }
  | { kind: "revoke"; ref: string }
  | { kind: "set_flag"; ref: string; mine: boolean }
  | { kind: "open_accusation" };

type Form = { id: string | null; name: string; when: When; if: If; then: Then[]; once: boolean; enabled: boolean };

type Row = {
  id: string; name: string; on_event: string; match: Record<string, string>;
  conditions: Record<string, unknown>; actions: Record<string, unknown>[]; once: boolean; enabled: boolean;
};

const EVENTS: Record<When["kind"], { event: string; key: string | null; text: string }> = {
  slide: { event: "slide.shown", key: "slide", text: "a slide is shown" },
  lock: { event: "lock.solved", key: "lock", text: "a lock is opened" },
  request: { event: "request.granted", key: "request", text: "a request is granted" },
  timeline_done: { event: "timeline.completed", key: null, text: "a timeline is put in the right order" },
  timeline_failed: { event: "timeline.failed", key: null, text: "a timeline runs out of tries" },
};

function toRule(f: Form, storyId: string) {
  const e = EVENTS[f.when.kind];
  const conditions =
    f.if.kind === "lock_solved" ? { lock_solved: f.if.ref }
    : f.if.kind === "slide_shown" ? { slide_shown: f.if.ref }
    : f.if.kind === "flag" ? { flag: { key: f.if.ref, equals: true, player: f.if.mine } }
    : f.if.kind === "not_flag" ? { not: { flag: { key: f.if.ref, player: f.if.mine } } }
    : {};
  const actions = f.then.map((t) =>
    t.kind === "show_slide" ? { show_slide: t.ref }
    : t.kind === "release" ? { release: [t.ref] }
    : t.kind === "revoke" ? { revoke: [t.ref] }
    : t.kind === "set_flag" ? { set_flag: { key: t.ref, value: true, player: t.mine } }
    : { open_accusation: true });
  return {
    story_id: storyId,
    name: f.name,
    on_event: e.event,
    match: e.key && f.when.ref ? { [e.key]: f.when.ref } : {},
    conditions,
    actions,
    once: f.once,
    enabled: f.enabled,
    source: "author",
  };
}

/** A saved rule back into the form, or null if it was made some other way. */
function toForm(r: Row): Form | null {
  const kind = (Object.keys(EVENTS) as When["kind"][]).find((k) => EVENTS[k].event === r.on_event);
  if (!kind) return null;
  const key = EVENTS[kind].key;
  const c = r.conditions as Record<string, unknown>;
  const flag = (c.flag ?? (c.not as Record<string, unknown> | undefined)?.flag) as
    | { key: string; player?: boolean } | undefined;
  const cond: If =
    "lock_solved" in c ? { kind: "lock_solved", ref: String(c.lock_solved), mine: false }
    : "slide_shown" in c ? { kind: "slide_shown", ref: String(c.slide_shown), mine: false }
    : "flag" in c ? { kind: "flag", ref: flag?.key ?? "", mine: !!flag?.player }
    : "not" in c ? { kind: "not_flag", ref: flag?.key ?? "", mine: !!flag?.player }
    : { kind: "always", ref: "", mine: false };
  const then: Then[] = [];
  for (const a of r.actions) {
    if ("show_slide" in a) then.push({ kind: "show_slide", ref: String(a.show_slide) });
    else if ("release" in a) for (const id of a.release as string[]) then.push({ kind: "release", ref: id });
    else if ("revoke" in a) for (const id of a.revoke as string[]) then.push({ kind: "revoke", ref: id });
    else if ("set_flag" in a) {
      const f = a.set_flag as { key: string; player?: boolean };
      then.push({ kind: "set_flag", ref: f.key, mine: !!f.player });
    } else if ("open_accusation" in a) then.push({ kind: "open_accusation" });
    else return null;
  }
  return {
    id: r.id, name: r.name, once: r.once, enabled: r.enabled, if: cond, then,
    when: { kind, ref: key ? r.match?.[key] ?? "" : "" },
  };
}

const BLANK: Form = {
  id: null, name: "", once: true, enabled: true,
  when: { kind: "slide", ref: "" }, if: { kind: "always", ref: "", mine: false }, then: [],
};

export default function RulesSection({
  storyId, slides, items, requests,
}: { storyId: string; slides: Slide[]; items: Item[]; requests: Request[] }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from("story_rules").select("*")
      .eq("story_id", storyId).eq("source", "author").order("sort_order").order("name");
    setError(e ? e.message : null);
    setRows((data ?? []) as Row[]);
  }, [storyId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const locks = items.filter((i) => i.module_id === "locks");
  const pick = (kind: "slide" | "lock" | "request" | "item", value: string, onChange: (v: string) => void, none = "Any") => (
    <select className={select} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{none}</option>
      {kind === "slide" && slides.map((s) => <option key={s.id} value={s.id}>Slide {s.sort_order}: {s.title}</option>)}
      {kind === "lock" && locks.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
      {kind === "request" && requests.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
      {kind === "item" && items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
    </select>
  );

  async function save() {
    if (!form) return;
    const body = toRule(form, storyId);
    const { error: e } = form.id
      ? await supabase.from("story_rules").update(body).eq("id", form.id)
      : await supabase.from("story_rules").insert(body);
    setError(e ? (/story_rules_valid/.test(e.message) ? "That rule is not complete. Check every choice is filled in." : e.message) : null);
    if (!e) {
      setForm(null);
      await load();
    }
  }

  async function remove(r: Row) {
    if (!window.confirm(`Delete the rule "${r.name}"?`)) return;
    const { error: e } = await supabase.from("story_rules").delete().eq("id", r.id);
    setError(e ? e.message : null);
    await load();
  }

  const setThen = (n: number, t: Then) => form && setForm({ ...form, then: form.then.map((x, i) => (i === n ? t : x)) });

  return (
    <div>
      <Problem text={error} />

      {!form && (
        <>
          <ul className="grid gap-2">
            {rows.map((r) => {
              const f = toForm(r);
              return (
                <li key={r.id} className="paper grain flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="relative z-10 text-[14px] text-[var(--th-ink)]">
                    {r.name}
                    {!r.enabled && " (off)"}
                    {!f && " (made outside the builder)"}
                  </span>
                  <span className="relative z-10 flex gap-2">
                    {f && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(f)}>EDIT</button>}
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => void remove(r)}>DELETE</button>
                  </span>
                </li>
              );
            })}
          </ul>
          {!rows.length && <p className="mt-2 text-[13px] text-[var(--th-mute)]">This case has no rules of its own yet.</p>}
          <button type="button" className="btn btn-primary mt-4" onClick={() => setForm(BLANK)}>ADD A RULE</button>
        </>
      )}

      {form && (
        <article className="paper grain p-5">
          <div className="relative z-10 grid gap-4">
            <div>
              <p className={label}>NAME</p>
              <input className={input} value={form.name} placeholder="What this rule is for"
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className={label}>WHEN</p>
                <select className={select} value={form.when.kind}
                  onChange={(e) => setForm({ ...form, when: { kind: e.target.value as When["kind"], ref: "" } })}>
                  {(Object.keys(EVENTS) as When["kind"][]).map((k) => <option key={k} value={k}>{EVENTS[k].text}</option>)}
                </select>
              </div>
              {EVENTS[form.when.kind].key && (
                <div>
                  <p className={label}>WHICH ONE</p>
                  {pick(form.when.kind as "slide" | "lock" | "request", form.when.ref,
                    (v) => setForm({ ...form, when: { ...form.when, ref: v } }))}
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className={label}>IF</p>
                <select className={select} value={form.if.kind}
                  onChange={(e) => setForm({ ...form, if: { kind: e.target.value as If["kind"], ref: "", mine: false } })}>
                  <option value="always">Always</option>
                  <option value="lock_solved">A lock is already open</option>
                  <option value="slide_shown">A slide has already been shown</option>
                  <option value="flag">A flag is set</option>
                  <option value="not_flag">A flag is not set</option>
                </select>
              </div>
              {(form.if.kind === "lock_solved" || form.if.kind === "slide_shown") && (
                <div>
                  <p className={label}>WHICH ONE</p>
                  {pick(form.if.kind === "lock_solved" ? "lock" : "slide", form.if.ref,
                    (v) => setForm({ ...form, if: { ...form.if, ref: v } }), "Choose one")}
                </div>
              )}
              {(form.if.kind === "flag" || form.if.kind === "not_flag") && (
                <div>
                  <p className={label}>FLAG NAME</p>
                  <input className={input} value={form.if.ref} placeholder="lowercase_with_underscores"
                    onChange={(e) => setForm({ ...form, if: { ...form.if, ref: e.target.value } })} />
                  <label className="mt-2 flex items-center gap-2 text-[13px] text-[var(--th-ink)]">
                    <input type="checkbox" checked={form.if.mine}
                      onChange={(e) => setForm({ ...form, if: { ...form.if, mine: e.target.checked } })} />
                    The player&apos;s own flag, not the room&apos;s
                  </label>
                </div>
              )}
            </div>

            <div>
              <p className={label}>THEN</p>
              {form.then.map((t, n) => (
                <div key={n} className="mt-2 grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <select className={select} value={t.kind}
                    onChange={(e) => {
                      const k = e.target.value as Then["kind"];
                      setThen(n, k === "open_accusation" ? { kind: k } : k === "set_flag" ? { kind: k, ref: "", mine: false } : { kind: k, ref: "" });
                    }}>
                    <option value="show_slide">Show a slide</option>
                    <option value="release">Hand something out</option>
                    <option value="revoke">Take something back</option>
                    <option value="set_flag">Set a flag</option>
                    <option value="open_accusation">Open the accusation</option>
                  </select>
                  <div>
                    {t.kind === "show_slide" && pick("slide", t.ref, (v) => setThen(n, { ...t, ref: v }), "Choose a slide")}
                    {(t.kind === "release" || t.kind === "revoke") && pick("item", t.ref, (v) => setThen(n, { ...t, ref: v }), "Choose a thing")}
                    {t.kind === "set_flag" && (
                      <>
                        <input className={input} value={t.ref} placeholder="lowercase_with_underscores"
                          onChange={(e) => setThen(n, { ...t, ref: e.target.value })} />
                        <label className="mt-1 flex items-center gap-2 text-[12px] text-[var(--th-ink)]">
                          <input type="checkbox" checked={t.mine} onChange={(e) => setThen(n, { ...t, mine: e.target.checked })} />
                          For the player who did it
                        </label>
                      </>
                    )}
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm"
                    onClick={() => setForm({ ...form, then: form.then.filter((_, i) => i !== n) })}>REMOVE</button>
                </div>
              ))}
              <button type="button" className="btn btn-ghost btn-sm mt-2"
                onClick={() => setForm({ ...form, then: [...form.then, { kind: "show_slide", ref: "" }] })}>
                ADD WHAT HAPPENS
              </button>
            </div>

            <div className="flex flex-wrap gap-5 text-[13px] text-[var(--th-ink)]">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.once} onChange={(e) => setForm({ ...form, once: e.target.checked })} />
                Only once per room
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
                On
              </label>
            </div>

            <div className="flex gap-2">
              <button type="button" className="btn btn-go btn-sm" onClick={() => void save()}>SAVE</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(null)}>CANCEL</button>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
