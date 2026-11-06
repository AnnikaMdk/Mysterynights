// Interviews that open up (schema-v76), in a throwaway case.
// See docs/architecture/10-interviews-that-open-up.md, §4.7.
// Everything happens in one transaction and is rolled back.

import { psql } from "./lib.mjs";

const ALICE = "00000000-0000-4000-8000-0000000000a1";
const BEN = "00000000-0000-4000-8000-0000000000b2";
const MANAGER = "00000000-0000-4000-8000-0000000000aa";
const T = "00e00000-0000-4000-8000-0000000000e0";
const X = (n) => `00e00000-0000-4000-8000-0000000000e${n}`;
const PERSON = X(1); // the person in the chair
const PHOTO = X(2); // a file that opens the truthful answer
const KEY = X(3); // a file the key answer hands over
const SLIDE = X(4); // a slide only an answer can show
const Q = { night: X(5), really: X(6), key: X(7), drain: X(8) };
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const as = (uid) => `set local role authenticated; set local request.jwt.claim.sub = ${q(uid)};`;

const steps = [];
const step = (name, sql) => steps.push(`select '@ ${name.replace(/'/g, "''")}|' || coalesce((${sql})::text, 'null');`);
const run = (sql) => steps.push(sql);
const ask = (text) => `(select answer from public.ask_interview(${q(PERSON)}, ${q(text)}))`;

run(`begin;`);
run(`
  insert into storylines (id, title) values (${q(T)}, 'Interview case');
  insert into folders (id, storyline_id, title, kind, interview_declines) values
    (${q(PERSON)}, ${q(T)}, 'Witness', 'person', array['No.', 'Not that.']),
    (${q(PHOTO)},  ${q(T)}, 'The photo', 'topic', '{}'),
    (${q(KEY)},    ${q(T)}, 'The key', 'topic', '{}');
  insert into storyline_beats (id, storyline_id, sort_order, title, trigger_kind)
    values (${q(SLIDE)}, ${q(T)}, 1, 'Shown by an answer', 'lock_solved');
  insert into interview_questions (id, folder_id, sort_order, question, answer, needs, actions, priority, keywords) values
    (${q(Q.night)},  ${q(PERSON)}, 1, 'Where were you that night?', 'At home.', '{}', '[]', 0, '{}'),
    (${q(Q.really)}, ${q(PERSON)}, 2, 'Where were you really?', 'Fine. At the station.',
       '{"item_released": "${PHOTO}"}', '[]', 2, '{night}'),
    (${q(Q.key)},    ${q(PERSON)}, 3, 'Do you have the key?', 'Here. Take it.',
       '{}', '[{"release": ["${KEY}"]}, {"show_slide": "${SLIDE}"}]', 0, '{}'),
    (${q(Q.drain)},  ${q(PERSON)}, 4, 'What went in the drain?', 'A phone.',
       '{"asked": "${Q.night}"}', '[]', 1, '{}');
`);

// A room with Alice and Ben, holding the witness this round.
run(`${as(MANAGER)} select (start_test_room(${q(T)})).id; reset role;`);
run(`create temporary table room as select id from sessions where storyline_id = ${q(T)}; grant select on room to authenticated;`);
run(`update players set current_session_id = (select id from room) where user_id in (${q(ALICE)}, ${q(BEN)});
  insert into session_interview_picks (session_id, folder_id, round)
    select r.id, ${q(PERSON)}, s.interview_round from room r join sessions s on s.id = r.id;
  update sessions set show_interview_questions = true where id = (select id from room);`);

run(`${as(ALICE)}`);
step("a player reads only the open questions", `select count(*) from public.interview_questions where folder_id = ${q(PERSON)}`);
step("refused before an answer opens it", `select ${ask("what went in the drain?")}`);
step("the cover story, before the photo", `select ${ask("where were you that night?")}`);
step("asked: opens once the other answer is given", `select ${ask("what went in the drain?")}`);
run(`reset role; select public.rule_release((select id from room), ${q(PHOTO)}, true);`);
run(`${as(BEN)}`);
step("with the photo, the higher priority wins", `select ${ask("where were you that night?")}`);
step("the key answer", `select ${ask("do you have the key?")}`);
run(`reset role;`);
step("it hands the key to the room", `select count(*) from session_item_access where session_id = (select id from room) and item_id = ${q(KEY)}`);
step("and shows its slide", `select count(*) from session_beats where session_id = (select id from room) and beat_id = ${q(SLIDE)}`);
run(`delete from session_item_access where session_id = (select id from room) and item_id = ${q(KEY)};`);
run(`${as(ALICE)}`);
step("a teammate asking again", `select ${ask("do you have the key?")}`);
run(`reset role;`);
step("hands nothing over a second time", `select count(*) from session_item_access where session_id = (select id from room) and item_id = ${q(KEY)}`);
run(`${as(ALICE)}`);
step("first refusal", `select ${ask("what is your favourite colour?")}`);
step("second refusal", `select ${ask("do you like cricket?")}`);
step("third refusal comes round again", `select ${ask("which film did you see?")}`);
run(`reset role;`);
step("every answer is logged", `select count(*) from session_events where session_id = (select id from room) and type = 'interview.answered'`);
step("every refusal is logged", `select count(*) from session_events where session_id = (select id from room) and type = 'interview.declined'`);
run(`create temporary table said (t text);`);
steps.push(`do $$ begin
  update interview_questions set needs = '{"run_code": "drop table players"}' where id = ${q(Q.night)};
  insert into said values ('accepted');
exception when check_violation then insert into said values ('refused'); end $$;`);
step("the bad needs", `select t from said`);
run(`rollback;`);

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
  "a player reads only the open questions": "2",
  "refused before an answer opens it": "No.",
  "the cover story, before the photo": "At home.",
  "asked: opens once the other answer is given": "A phone.",
  "with the photo, the higher priority wins": "Fine. At the station.",
  "the key answer": "Here. Take it.",
  "it hands the key to the room": "1",
  "and shows its slide": "1",
  "a teammate asking again": "Here. Take it.",
  "hands nothing over a second time": "0",
  "first refusal": "Not that.",
  "second refusal": "No.",
  "third refusal comes round again": "Not that.",
  "every answer is logged": "5",
  "every refusal is logged": "4",
  "the bad needs": "refused",
};
let failed = 0;
for (const [what, want] of Object.entries(expect)) {
  const ok = got[what] === want;
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${what}${ok ? "" : `  (got ${got[what] ?? "nothing"}, wanted ${want})`}`);
}
if (failed) {
  console.error(`\nInterviews test FAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nInterviews test passed.");
