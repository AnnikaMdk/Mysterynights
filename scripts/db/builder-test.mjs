// What the Story Builder relies on (schema-v72): test rooms, and
// check_story(). Plan tests 7.3 and 7.6. Everything is rolled back.

import { psql } from "./lib.mjs";

const MANAGER = "00000000-0000-4000-8000-0000000000aa";
const FS = "0c2a0001-0000-4000-8000-000000000001";
const B = "00f00000-0000-4000-8000-0000000000b0";
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const asManager = `set local role authenticated; set local request.jwt.claim.sub = ${q(MANAGER)};`;

let failed = 0;
function check(what, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${what}${detail ? `  (${detail})` : ""}`);
}
function lines(sql) {
  try {
    return psql(sql).trim().split("\n").filter(Boolean);
  } catch (e) {
    return [`ERROR ${(/ERROR:\s+(.*)/.exec(e.message) ?? [, e.message])[1]}`];
  }
}

// Falling Star: nothing stops it. The golden run's own test scene is the
// only thing never handed out.
{
  const out = lines(`begin; ${asManager} select level || ' ' || problem from check_story(${q(FS)}); rollback;`);
  check("Falling Star has nothing that stops it", !out.some((l) => l.startsWith("stop")), out.join(" / "));
}

// A broken story, with one of everything the checker looks for.
{
  const L = "00f00000-0000-4000-8000-0000000000b1";
  const S1 = "00f00000-0000-4000-8000-0000000000b2";
  const out = lines(`begin;
    insert into storylines (id, title) values (${q(B)}, 'Broken');
    insert into locks (id, storyline_id, title, solution, kind, code_length, success_text, failure_text, max_attempts)
      values (${q(L)}, ${q(B)}, 'The box', '1234', 'keypad', 4, 'Open.', 'No.', 5);
    insert into storyline_beats (id, storyline_id, sort_order, title, trigger_kind, trigger_lock_id)
      values (${q(S1)}, ${q(B)}, 1, 'The box opens', 'lock_solved', ${q(L)});
    insert into story_rules (story_id, name, on_event, actions)
      values (${q(B)}, 'Hand out a ghost', 'slide.shown', '[{"release": ["00000000-0000-4000-8000-00000000dead"]}]'),
             (${q(B)}, 'Waits for nothing', 'nobody.sends.this', '[]');
    ${asManager}
    select level || ' ' || problem from check_story(${q(B)});
    rollback;`);
  const has = (frag) => out.some((l) => l.includes(frag));
  check("no slide when the room starts", has("No slide shows when the room starts"));
  check("a slide waiting for a lock nothing hands out", has("waits for The box, but nothing ever hands that lock out"));
  check("a thing never handed out", has(`Lock "The box" is never handed out`));
  check("a rule handing out something not in the case", has(`Rule "Hand out a ghost" hands out something that is not in this case`));
  check("a rule that will never run", has(`Rule "Waits for nothing" waits for "nobody.sends.this"`));
  check("no ending", has("No slide opens the accusation"));
  check("no right answer", has("Nobody is marked as the right answer"));
}

// Test rooms.
{
  const out = lines(`begin; ${asManager}
    select (start_test_room(${q(FS)})).is_test;
    select count(*) from leaderboard() where room like 'Test:%';
    select count(*) from leaderboard();
    rollback;`);
  check("a test room is marked as one", out[0] === "t", out.join(" / "));
  check("and never appears in the standings", out[1] === "0");
  const player = lines(`begin; set local role authenticated;
    set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
    select (start_test_room(${q(FS)})).id; rollback;`);
  check("a player cannot open one", /Only the game manager/.test(player[0] ?? ""), player[0]);
  const chk = lines(`begin; set local role authenticated;
    set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
    select count(*) from check_story(${q(FS)}); rollback;`);
  check("a player cannot run the checker", /Only the game manager/.test(chk[0] ?? ""), chk[0]);
}

if (failed) {
  console.error(`\nBuilder test FAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nBuilder test passed.");
