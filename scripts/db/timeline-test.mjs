// The timeline module (schema-v74), played through in a throwaway case.
// Plan test 8.1. Everything happens in one transaction and is rolled back.

import { psql } from "./lib.mjs";

const MANAGER = "00000000-0000-4000-8000-0000000000aa";
const ALICE = "00000000-0000-4000-8000-0000000000a1";
const T = "00f00000-0000-4000-8000-0000000000f0";
const E = (n) => `00f00000-0000-4000-8000-0000000000f${n}`;
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const as = (uid) => `set local role authenticated; set local request.jwt.claim.sub = ${q(uid)};`;

// The whole case, and every step, in one transaction. Each step's answer is
// one line starting "@ name|", so the printout can be read back.
const steps = [];
const step = (name, sql) => steps.push(`select '@ ${name.replace(/'/g, "''")}|' || coalesce((${sql})::text, 'null');`);
const run = (sql) => steps.push(sql);

run(`begin;`);
// A case the way the builder makes one: a room, one slide that hands out the
// timeline through a rule, and a rule waiting on timeline.completed.
run(`
  insert into storylines (id, title, scoring) values (${q(T)}, 'Timeline case', '{"timeline": 15}');
  insert into timelines (id, storyline_id, title, max_attempts, tolerance, show_times)
    values (${q(T)}, ${q(T)}, 'The night of the fire', 3, 0, true);
  insert into timeline_events (id, timeline_id, label, time_label, rank) values
    (${q(E(1))}, ${q(T)}, 'The lamp is lit', '8 pm', 1),
    (${q(E(2))}, ${q(T)}, 'The guard leaves', '9 pm', 2),
    (${q(E(3))}, ${q(T)}, 'The smoke is seen', '10 pm', 3),
    (${q(E(4))}, ${q(T)}, 'The bell rings', '11 pm', 4);
  insert into storyline_beats (id, storyline_id, sort_order, title, trigger_kind)
    values (${q(E(5))}, ${q(T)}, 1, 'The fire', 'start'),
           (${q(E(6))}, ${q(T)}, 2, 'You have it', 'lock_solved');
  update storyline_beats set trigger_lock_id = null where id = ${q(E(6))};
  insert into story_rules (story_id, name, on_event, match, actions, once) values
    (${q(T)}, 'Hand out the timeline', 'slide.shown', '{"slide": "${E(5)}"}', '[{"release": ["${T}"]}]', true),
    (${q(T)}, 'Order found', 'timeline.completed', '{}', '[{"show_slide": "${E(6)}"}, {"set_flag": {"key": "fire_solved", "value": true}}]', true);
`);
step("in the item list", `select module_id from story_items where id = ${q(T)}`);

// Before the room has it.
run(`${as(MANAGER)} select (start_test_room(${q(T)})).id; reset role;`);
run(`create temporary table room as select id from sessions where storyline_id = ${q(T)}; grant select on room to authenticated;
  create temporary table said (t text); grant all on said to authenticated;`);
run(`update players set current_session_id = (select id from room) where user_id = ${q(ALICE)};`);
run(`savepoint before; ${as(ALICE)}`);
step("refused before it is handed out", `select count(*) from public.timeline_events_public`);
run(`rollback to savepoint before;`);

// The room starts; the slide's rule hands it out.
run(`${as(ALICE)} select public.advance_session((select id from room), true); reset role;`);
step("on Alice's desk", `select count(*) from (select 1 from (select 1) x) y, lateral (
  select 1 from public.session_item_access a where a.session_id = (select id from room) and a.item_id = ${q(T)}) z`);
run(`${as(ALICE)}`);
step("Alice sees the four moments", `select count(*) from public.timeline_events_public`);
step("with their times", `select count(time_label) from public.timeline_events_public`);
step("but not their order", `select count(*) from information_schema.columns where table_name = 'timeline_events_public' and column_name = 'rank'`);
step("and not the table with the answer", `select count(*) from public.timeline_events`);
step("an order that leaves one out is refused", `(select 'x')`);
run(`savepoint s1;`);
steps.push(`do $$ begin perform public.submit_timeline(${q(T)}, array[${q(E(1))}, ${q(E(2))}]::uuid[]);
  insert into said values ('accepted'); exception when others then insert into said values (sqlerrm); end $$;`);
step("incomplete", `select t from said`);
run(`rollback to savepoint s1;`);
step("two swapped: 2 out of place, 2 tries left",
  `select misplaced || ',' || attempts_left from public.submit_timeline(${q(T)}, array[${q(E(2))}, ${q(E(1))}, ${q(E(3))}, ${q(E(4))}]::uuid[])`);
step("the right order", `select correct || ',' || attempts_left from public.submit_timeline(${q(T)}, array[${q(E(1))}, ${q(E(2))}, ${q(E(3))}, ${q(E(4))}]::uuid[])`);
run(`reset role;`);
step("pays the case's own number", `select points || ' ' || reason from session_points where session_id = (select id from room) and source = 'timeline'`);
step("its rule shows the next slide", `select count(*) from session_beats where session_id = (select id from room) and beat_id = ${q(E(6))}`);
step("and sets the flag", `select count(*) from session_flags where session_id = (select id from room) and key = 'fire_solved'`);
step("sending again changes nothing", `(select 'x')`);
run(`${as(ALICE)} select public.submit_timeline(${q(T)}, array[${q(E(4))}, ${q(E(3))}, ${q(E(2))}, ${q(E(1))}]::uuid[]); reset role;`);
step("still one try that counted right, one row of points",
  `select (select count(*) from session_timeline_attempts where session_id = (select id from room)) || ',' ||
          (select count(*) from session_points where session_id = (select id from room) and source = 'timeline')`);

// Restart: the tries and the points go.
run(`${as(MANAGER)} select public.restart_session((select id from room)); reset role;`);
step("a restart clears the tries and the points",
  `select (select count(*) from session_timeline_attempts where session_id = (select id from room)) || ',' ||
          (select count(*) from session_points where session_id = (select id from room) and source = 'timeline')`);

// Out of tries.
run(`${as(ALICE)} select public.advance_session((select id from room), true);`);
for (let i = 0; i < 3; i++) {
  run(`select public.submit_timeline(${q(T)}, array[${q(E(4))}, ${q(E(3))}, ${q(E(2))}, ${q(E(1))}]::uuid[]);`);
}
run(`reset role;`);
step("three wrong sends timeline.failed", `select count(*) from session_events where session_id = (select id from room) and type = 'timeline.failed'`);
run(`${as(ALICE)}`);
step("and a fourth try is not allowed", `select coalesce(attempts_left::text, '-') from public.submit_timeline(${q(T)}, array[${q(E(1))}, ${q(E(2))}, ${q(E(3))}, ${q(E(4))}]::uuid[])`);
run(`reset role; rollback;`);

let out;
try {
  out = psql(steps.join("\n"));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const got = Object.fromEntries(
  [...out.matchAll(/@ ([^|]+)\|(.*)/g)].map((m) => [m[1].trim(), m[2].trim()]),
);

const expect = {
  "in the item list": "timeline",
  "refused before it is handed out": "0",
  "on Alice's desk": "1",
  "Alice sees the four moments": "4",
  "with their times": "4",
  "but not their order": "0",
  "and not the table with the answer": "0",
  incomplete: "Put every moment in the line before you send it.",
  "two swapped: 2 out of place, 2 tries left": "2,2",
  "the right order": "true,1",
  "pays the case's own number": "15 Put The night of the fire in order in 2 tries",
  "its rule shows the next slide": "1",
  "and sets the flag": "1",
  "still one try that counted right, one row of points": "2,1",
  "a restart clears the tries and the points": "0,0",
  "three wrong sends timeline.failed": "1",
  "and a fourth try is not allowed": "0",
};
let failed = 0;
for (const [what, want] of Object.entries(expect)) {
  const ok = got[what] === want;
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${what}${ok ? "" : `  (got ${got[what] ?? "nothing"}, wanted ${want})`}`);
}
if (failed) {
  console.error(`\nTimeline test FAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nTimeline test passed.");
