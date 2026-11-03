// The points ledger (schema-v69), after the golden run. Plan tests 4.1 to 4.5.
// Everything that changes anything is rolled back.

import { psql } from "./lib.mjs";

const MANAGER = "00000000-0000-4000-8000-0000000000aa";
const STORY = "0c2a0001-0000-4000-8000-000000000001";
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

let failed = 0;
function check(what, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${what}${detail ? `  (${detail})` : ""}`);
}
function last(sql) {
  try {
    return psql(sql).trim().split("\n").filter(Boolean).pop() ?? "";
  } catch (e) {
    return `ERROR ${(/ERROR:\s+(.*)/.exec(e.message) ?? [, e.message])[1]}`;
  }
}
const asManager = `set local role authenticated; set local request.jwt.claim.sub = ${q(MANAGER)};`;
const DIFF = `
  select count(*) from (
    (select * from public.leaderboard_v1() except select * from public.leaderboard_ledger())
    union all
    (select * from public.leaderboard_ledger() except select * from public.leaderboard_v1())) d`;

// 4.1 / 4.2: the ledger says what the old sum says, for every room.
check("ledger and old sum agree for every room",
  last(`begin; ${asManager} ${DIFF}; rollback;`) === "0");
check("the golden room still has 52",
  last(`begin; ${asManager} select score from public.leaderboard() where room = 'Golden room'; rollback;`) === "52");

// 4.3: working a room out again changes nothing; one thing cannot pay twice.
{
  const before = last(`select md5(string_agg(session_id || source || ref_id || points || reason, ',' order by id)) from session_points`);
  psql(`do $$ begin perform public.score_room(id) from public.sessions; end $$;`);
  const after = last(`select md5(string_agg(session_id || source || ref_id || points || reason, ',' order by id)) from session_points`);
  check("working every room out again changes no row", before === after);
  const twice = last(`begin;
    insert into session_points (session_id, source, ref_id, points, reason)
      select session_id, source, ref_id, points, reason from session_points limit 1;
    rollback;`);
  check("the same thing cannot be paid for twice", /duplicate key|unique/.test(twice), twice);
}

// 4.4: every row says what earned it.
{
  const rows = psql(`select source || ' | ' || points || ' | ' || reason from session_points p
                     join sessions s on s.id = p.session_id where s.name = 'Golden room' order by p.id`)
    .trim().split("\n").filter(Boolean);
  check("every row in the golden room has a reason", rows.length > 0 && rows.every((r) => r.split(" | ")[2]?.length > 5),
    `${rows.length} rows`);
  for (const r of rows) console.log(`        ${r}`);
  check("a team reads its own rows through my_points()",
    last(`begin; set local role authenticated;
      set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
      select count(*) from public.my_points(); rollback;`) === String(rows.length));
  check("and not another room's",
    last(`begin; set local role authenticated;
      set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000c3';
      select count(*) from public.session_points p join sessions s on s.id = p.session_id
       where s.name = 'Golden room'; rollback;`) === "0");
}

// 4.5: a story's own numbers move its own scores, and nothing else.
{
  const r = last(`begin; ${asManager}
    create temporary table before as select room, score from public.leaderboard();
    reset role;
    update storylines set scoring = scoring || '{"lock": {"first": 20, "last": 5}, "accusation": 50}'
     where id = ${q(STORY)};
    ${asManager}
    select (select score from public.leaderboard() where room = 'Golden room') || ' now, '
        || (select score from before where room = 'Golden room') || ' before';
    rollback;`);
  // The trace and the cabin, opened at the first try, go from 10 to 20; the
  // cuttings, 2 tries of 3, from 7 to 12; the right name from 25 to 50.
  check("a higher lock top and accusation move the golden room from 52 to 102", r === "102 now, 52 before", r);
}

// The one difference on purpose: points stay with the room that earned them.
{
  // Past the room-change guard, as only the database can be.
  const r = last(`begin;
    set local session_replication_role = replica;
    update players set current_session_id = (select id from sessions where name = 'Next room')
     where user_id = '00000000-0000-4000-8000-0000000000a1';
    ${asManager}
    select (select score from public.leaderboard_ledger() where room = 'Golden room') || ' ledger, '
        || (select score from public.leaderboard_v1() where room = 'Golden room') || ' old sum';
    rollback;`);
  console.log(`note  when Alice is moved to the next room, the golden room keeps: ${r}`);
}

if (failed) {
  console.error(`\nPoints test FAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nPoints test passed.");
