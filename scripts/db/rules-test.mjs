// The rules engine (schema-v68), tested where the golden run cannot reach:
// a loop, a rule with code in it, a player's own flag, and the log that says
// why each thing happened. Run after the golden run. Everything here is
// rolled back, so the rooms are left as the night left them.
//
// Plan tests 3.3 to 3.6, in 05-phase-2-8-plan.md.

import { psql } from "./lib.mjs";

const ALICE = "00000000-0000-4000-8000-0000000000a1";
const BEN = "00000000-0000-4000-8000-0000000000b2";
const STORY = "0c2a0001-0000-4000-8000-000000000001";
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

let failed = 0;
function check(what, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${what}${detail ? `  (${detail})` : ""}`);
}
/** The last line a block of SQL prints, or the error it stops on. */
function run(sql) {
  try {
    return { out: psql(sql).trim().split("\n").filter(Boolean).pop() ?? "" };
  } catch (e) {
    return { error: (/ERROR:\s+(.*)/.exec(e.message) ?? [, e.message])[1].trim() };
  }
}

const room = run(`select id from sessions where name = 'Golden room'`).out;
const player = (uid) => run(`select id from players where user_id = ${q(uid)}`).out;
const alice = player(ALICE), ben = player(BEN);
const rule = (name, on, conditions, actions, once = "false") => `
  insert into story_rules (story_id, name, on_event, conditions, actions, once)
  values (${q(STORY)}, ${q(name)}, ${q(on)}, ${q(conditions)}, ${q(actions)}, ${once});`;

// --- 3.4: a rule cannot carry code ---------------------------------------------
for (const [what, conditions, actions] of [
  ["an action that is not in the list", "{}", `[{"sql": "drop table players"}]`],
  ["SQL in place of an id", `{"lock_solved": "x'); drop table players; --"}`, "[]"],
  ["script in an event name", "{}", `[{"emit": {"type": "<script>alert(1)</script>"}}]`],
  ["a flag key that is not a plain word", "{}", `[{"set_flag": {"key": "a; drop", "value": 1}}]`],
]) {
  const r = run(`begin; ${rule("bad", "test.ping", conditions, actions)} rollback;`);
  check(`refused on save: ${what}`, /story_rules_valid/.test(r.error ?? ""), r.error ?? "accepted");
}

// Put in by hand, past the check on the table: the runner still refuses it.
{
  const r = run(`begin;
    alter table story_rules drop constraint story_rules_valid;
    ${rule("smuggled", "test.ping", "{}", `[{"sql": "delete from players"}, {"set_flag": {"key": "ran", "value": true}}]`)}
    select emit_event(${q(room)}, 'test.ping');
    select (select count(*) from players)::text || ' players, ' ||
           (select count(*) from session_flags where session_id = ${q(room)})::text || ' flags';
    rollback;`);
  check("refused at run time when put in by hand", /players, 0 flags/.test(r.out ?? "") && !r.error, r.error ?? r.out);
}

// --- 3.3: a loop stops at depth 5 ----------------------------------------------
{
  const r = run(`begin;
    ${rule("ping", "test.ping", "{}", `[{"emit": {"type": "test.pong"}}]`)}
    ${rule("pong", "test.pong", "{}", `[{"emit": {"type": "test.ping"}}]`)}
    select emit_event(${q(room)}, 'test.ping');
    select (select count(*) from session_events where session_id = ${q(room)} and type in ('test.ping', 'test.pong'))::text
      || ' events, ' ||
      (select count(*) from session_events where session_id = ${q(room)} and type = 'rule.depth_exceeded')::text
      || ' stopped';
    rollback;`);
  check("two rules that call each other stop at depth 5, and say so", r.out === "7 events, 1 stopped", r.error ?? r.out);
}

// --- 3.5: a player's flag is theirs alone; a room's is everyone's ----------------
{
  const asPlayer = (uid) => `set local role authenticated; set local request.jwt.claim.sub = ${q(uid)};`;
  const r = run(`begin;
    ${rule("the sight", "test.power", "{}", `[{"set_flag": {"key": "sight", "value": true, "player": true}}]`)}
    ${rule("the storm", "test.weather", "{}", `[{"set_flag": {"key": "storm", "value": true}}]`)}
    ${rule("seer only", "test.look", `{"flag": {"key": "sight", "equals": true, "player": true}}`,
           `[{"set_flag": {"key": "seen_by_seer", "value": true}}]`)}
    select emit_event(${q(room)}, 'test.power', '{}', ${q(alice)});
    select emit_event(${q(room)}, 'test.weather');
    select emit_event(${q(room)}, 'test.look', '{}', ${q(ben)});
    select emit_event(${q(room)}, 'test.look', '{}', ${q(alice)});
    select string_agg(key, ',' order by key) from session_flags where player_id = ${q(alice)};
    rollback;`);
  check("a flag set for Alice is stored against Alice", r.out === "sight", r.error ?? r.out);

  const seen = (uid) => run(`begin;
    ${rule("the sight", "test.power", "{}", `[{"set_flag": {"key": "sight", "value": true, "player": true}}]`)}
    ${rule("the storm", "test.weather", "{}", `[{"set_flag": {"key": "storm", "value": true}}]`)}
    select emit_event(${q(room)}, 'test.power', '{}', ${q(alice)});
    select emit_event(${q(room)}, 'test.weather');
    ${asPlayer(uid)}
    select coalesce(string_agg(key, ',' order by key), '') from session_flags;
    rollback;`);
  const a = seen(ALICE), b = seen(BEN);
  check("Alice sees her own flag and the room's", a.out === "sight,storm", a.error ?? a.out);
  check("Ben sees only the room's", b.out === "storm", b.error ?? b.out);

  const look = run(`begin;
    ${rule("the sight", "test.power", "{}", `[{"set_flag": {"key": "sight", "value": true, "player": true}}]`)}
    ${rule("seer only", "test.look", `{"flag": {"key": "sight", "equals": true, "player": true}}`,
           `[{"set_flag": {"key": "seen_by_seer", "value": true}}]`)}
    select emit_event(${q(room)}, 'test.power', '{}', ${q(alice)});
    select emit_event(${q(room)}, 'test.look', '{}', ${q(ben)});
    select count(*)::text from session_flags where key = 'seen_by_seer';
    select emit_event(${q(room)}, 'test.look', '{}', ${q(alice)});
    select count(*)::text from session_flags where key = 'seen_by_seer';
    rollback;`);
  check("a rule that waits on the player's own flag fires for Alice, not for Ben", look.out === "1", look.error ?? look.out);
}

// --- 3.6: the log says why each thing happened -----------------------------------
{
  const r = run(`
    with released as (
      select item_id from session_item_access where session_id = ${q(room)}
    ), explained as (
      select distinct (x #>> '{}')::uuid as item_id
      from session_events e
      join story_rules sr on sr.id = (e.payload ->> 'rule')::uuid
      cross join lateral jsonb_array_elements(sr.actions) a
      cross join lateral jsonb_array_elements(a -> 'release') x
      where e.session_id = ${q(room)} and e.type = 'rule.fired' and a ? 'release'
    )
    select (select count(*) from released)::text || ' released, ' ||
           (select count(*) from released where item_id not in (select item_id from explained))::text || ' unexplained';`);
  check("every item in the golden room has the rule that released it in the log", /^\d+ released, 0 unexplained$/.test(r.out ?? ""), r.error ?? r.out);

  const s = run(`
    select (select count(*) from session_beats where session_id = ${q(room)})::text || ' slides, ' ||
           (select count(*) from session_beats sb where sb.session_id = ${q(room)} and not exists (
              select 1 from session_events e where e.session_id = ${q(room)} and e.type = 'slide.shown'
                and e.payload ->> 'slide' = sb.beat_id::text))::text || ' without a slide.shown';`);
  check("every slide that landed is in the log", /^\d+ slides, 0 without/.test(s.out ?? ""), s.error ?? s.out);
}

// --- A browser cannot start the engine itself ----------------------------------
{
  const r = run(`begin; set local role authenticated; set local request.jwt.claim.sub = ${q(ALICE)};
    select emit_event(${q(room)}, 'test.ping'); rollback;`);
  check("a player cannot call emit_event()", /permission denied/.test(r.error ?? ""), r.error ?? "allowed");
}

if (failed) {
  console.error(`\nRules test FAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nRules test passed.");
