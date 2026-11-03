// Can a player read an answer? Run after the golden run, which leaves two
// players behind: Alice, in a room that has everything and is settled, and
// Cara, who joins the manager's next room, which has only the opening.
//
// For every column that holds an answer, a password, a reward or the
// culprit, it asks as each player how many non-empty values they can see.
// "permission denied" is a pass. Any number above zero is a leak.

import { psql } from "./lib.mjs";

const ALICE = "00000000-0000-4000-8000-0000000000a1";
const CARA = "00000000-0000-4000-8000-0000000000c3";

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

function asPlayer(uid, sql) {
  try {
    const out = psql(
      `begin; set local role authenticated; set local request.jwt.claim.sub = ${q(uid)};
       ${sql}; commit;`,
      { label: sql.slice(0, 60) },
    );
    return { value: out.trim().split("\n").filter(Boolean).pop() };
  } catch (e) {
    return { denied: /permission denied/.test(e.message), error: e.message.split("\n")[1] ?? e.message };
  }
}

// Cara joins the room the manager opened last, which nobody has played.
psql(`
  delete from auth.users where id = ${q(CARA)};
  insert into auth.users (id, email, raw_user_meta_data)
    values (${q(CARA)}, 'cara@test.local', '{"full_name":"Cara"}');
`);
const code = psql(`select join_code from sessions where name = 'Next room'`).trim();
if (!code) {
  console.error("No 'Next room': run the golden run first.");
  process.exit(1);
}
asPlayer(CARA, `select (public.join_session(${q(code)})).id`);

// Columns a player must never read, table by table. `*` means no row at all:
// those are read only through open_device().
const SECRETS = {
  locks: ["solution", "success_text", "failure_text", "hint_text"],
  devices: ["password", "success_text", "failure_text", "late_hint"],
  device_notes: ["password", "body"],
  device_threads: ["*"],
  device_messages: ["*"],
  device_calls: ["*"],
  device_emails: ["*"],
  device_files: ["*"],
  floor_plan_hotspots: ["is_correct", "response_text"],
  storyline_requests: ["is_granted", "response"],
  storyline_solutions: ["culprit_folder_id", "closing_text"],
  // Off unless the manager turns the prepared questions on (schema-v48).
  interview_questions: ["*"],
  interview_replies: ["response"],
  // The rules give the story away, and the log says what is coming (v68).
  story_rules: ["*"],
  session_events: ["*"],
  session_rules_fired: ["*"],
  // The right answers (v70).
  accusation_config: ["*"],
  // A timeline's true order (v74).
  timeline_events: ["*"],
};

// The same names, looked for in every view.
const SECRET_NAMES = new Set(
  Object.values(SECRETS).flat().filter((c) => c !== "*" && c !== "body"),
);

const views = psql(`
  select c.relname, a.attname
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
  where n.nspname = 'public' and c.relkind in ('v', 'm')
  order by 1, 2`)
  .trim().split("\n").filter(Boolean).map((l) => l.split("|"))
  .filter(([, col]) => SECRET_NAMES.has(col));

const checks = [];
for (const [table, cols] of Object.entries(SECRETS)) {
  for (const col of cols) {
    const where = col === "*" ? "true" : `${col} is not null`;
    checks.push({ what: `${table}.${col}`, sql: `select count(*) from public.${table} where ${where}` });
  }
}
for (const [view, col] of views) {
  // Alice's room is settled, so the verdict is hers to read. Cara's is not.
  const only = view === "session_verdict" ? CARA : undefined;
  checks.push({ what: `${view}.${col} (view)`, sql: `select count(*) from public.${view} where ${col} is not null`, only });
}
// Nothing has released a device to Cara's room, so she sees none of them.
checks.push({ what: "devices_public (none released)", sql: `select count(*) from public.devices_public`, only: CARA });
// The item list (schema-v65) shows a player only what their room or they
// were given: nothing from another room.
checks.push({
  what: "story_items not released to my room or me",
  sql: `select count(*) from public.story_items i
        where not exists (select 1 from public.session_item_access a
                          where a.item_id = i.id and a.session_id = public.current_session_id())
          and not exists (select 1 from public.player_item_access a
                          where a.item_id = i.id and a.player_id = public.current_player_id())`,
});
checks.push({
  what: "session_item_access of another room",
  sql: `select count(*) from public.session_item_access where session_id <> public.current_session_id()`,
});
// Cara's room is not settled, so the verdict must not be readable to her.
checks.push({ what: "session_verdict (unsettled room)", sql: `select count(*) from public.session_verdict`, only: CARA });
// An interview asked for in an earlier arc shows as askable again, with the
// answer it got then. That answer was earned; one never asked for was not.
checks.push({
  what: "request_menu() answer text for a request never asked",
  sql: `select count(*) from public.request_menu() m
        where m.response is not null and m.asked_at is null`,
});

// Leaks already found and not yet fixed. Each one is printed on every run
// and does not fail it, so a NEW leak still stands out. Remove the line in
// the same change that fixes it.
const KNOWN = {};

let leaks = 0;
const lines = [];
for (const c of checks) {
  for (const [name, uid] of [["Alice", ALICE], ["Cara", CARA]]) {
    if (c.only && c.only !== uid) continue;
    const r = asPlayer(uid, c.sql);
    let verdict;
    if (r.denied) verdict = "pass (denied)";
    else if (r.error) verdict = `ERROR ${r.error}`;
    else if (Number(r.value) === 0) verdict = "pass";
    else verdict = `LEAK: ${r.value} readable`;
    if (!verdict.startsWith("pass")) {
      if (KNOWN[c.what] && verdict.startsWith("LEAK")) verdict = `KNOWN ${verdict}`;
      else leaks++;
    }
    lines.push(`${verdict.padEnd(22)} ${name.padEnd(6)} ${c.what}`);
  }
}

console.log(lines.join("\n"));
const known = lines.filter((l) => l.startsWith("KNOWN"));
if (known.length) {
  console.log(`\n${known.length} known leak(s), not yet fixed:`);
  for (const [what, why] of Object.entries(KNOWN)) console.log(`  ${what}: ${why}`);
}
if (leaks) {
  console.error(`\nLeak test FAILED: ${leaks} problem(s).`);
  process.exit(1);
}
console.log(`\nLeak test passed: ${lines.length} checks, no new leaks.`);
