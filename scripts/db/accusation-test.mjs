// Characters and the accusation module (schema-v70), after the golden run.
// Everything that changes anything is rolled back.

import { psql } from "./lib.mjs";

const MANAGER = "00000000-0000-4000-8000-0000000000aa";
const STORY = "0c2a0001-0000-4000-8000-000000000001";
const CARTER = "0c2a0002-0000-4000-8000-000000000006";
const REED = "0c2a0002-0000-4000-8000-000000000005";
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
const room = last(`select id from sessions where name = 'Golden room'`);

// --- Characters --------------------------------------------------------------
check("every person file is a character, with the same words",
  last(`select count(*) from folders f where f.kind = 'person' and not exists (
          select 1 from characters c where c.id = f.id and c.name = f.title
            and c.intro is not distinct from f.interview_intro
            and c.summary is not distinct from f.interview_summary)`) === "0"
  && last(`select count(*) from characters`) === last(`select count(*) from folders where kind = 'person'`));
check("every interview question and pick names its character",
  last(`select (select count(*) from interview_questions where character_id is distinct from folder_id)
             + (select count(*) from session_interview_picks where character_id is distinct from folder_id)`) === "0");
check("renaming a person's file renames the character",
  last(`begin; update folders set title = 'D. Carter' where id = ${q(CARTER)};
        select name from characters where id = ${q(CARTER)}; rollback;`) === "D. Carter");

// --- Falling Star, as it was ---------------------------------------------------
check("Falling Star has one culprit: Carter",
  last(`select mode || ' ' || (answers -> 0 ->> 'character_id') from accusation_config where story_id = ${q(STORY)}`)
    === `one_culprit ${CARTER}`);

// --- Several right answers ------------------------------------------------------
{
  const r = last(`begin;
    update accusation_config set mode = 'several',
      answers = jsonb_build_array(jsonb_build_object('character_id', ${q(CARTER)}),
                                  jsonb_build_object('character_id', ${q(REED)}))
     where story_id = ${q(STORY)};
    ${asManager}
    select public.settle_case(${q(room)});
    select (select string_agg(p.name || '=' || a.was_correct, ',' order by p.name)
              from accusations a join players p on p.id = a.player_id where a.session_id = ${q(room)})
        || ' | ' || (select named_right || ' named right, ' || score from public.leaderboard() where room = 'Golden room');
    rollback;`);
  check("a case with two right answers: Alice and Ben both score", r === "Alice=true,Ben=true | 2 named right, 77", r);
}

// --- No accusation ----------------------------------------------------------------
{
  const r = last(`begin;
    update accusation_config set mode = 'none', answers = '[]' where story_id = ${q(STORY)};
    ${asManager}
    select public.settle_case(${q(room)});
    select (select count(*) from accusations where session_id = ${q(room)} and was_correct is not null)
        || ' marked | ' || (select named_right || ' named right, ' || score from public.leaderboard() where room = 'Golden room');
    rollback;`);
  check("a case with no accusation marks nobody and pays nothing for it", r === "0 marked | 0 named right, 27", r);

  const next = last(`select id from sessions where name = 'Next room'`);
  const opens = (mode) => last(`begin;
    update accusation_config set mode = ${q(mode)}, answers = '[]' where story_id = ${q(STORY)};
    update sessions set accusation_stage = 'closed' where id = ${q(next)};
    select public.rule_actions(${q(next)}, null, '[{"open_accusation": true}]', 0);
    select accusation_stage from sessions where id = ${q(next)};
    rollback;`);
  check("the open-accusation action opens it for a case that has one", opens("several") === "open");
  check("and does nothing for a case that has none", opens("none") === "closed");
}

// --- The Control Room's culprit ----------------------------------------------------
check("changing the culprit in the Control Room changes a one-culprit case",
  last(`begin; update storyline_solutions set culprit_folder_id = ${q(REED)} where storyline_id = ${q(STORY)};
        select answers -> 0 ->> 'character_id' from accusation_config where story_id = ${q(STORY)}; rollback;`) === REED);
check("but does not overwrite a case set up with several",
  last(`begin;
        update accusation_config set mode = 'several',
          answers = jsonb_build_array(jsonb_build_object('character_id', ${q(CARTER)}),
                                      jsonb_build_object('character_id', ${q(REED)}))
         where story_id = ${q(STORY)};
        update storyline_solutions set culprit_folder_id = ${q(REED)} where storyline_id = ${q(STORY)};
        select jsonb_array_length(answers) from accusation_config where story_id = ${q(STORY)}; rollback;`) === "2");
check("one culprit means one answer",
  /check constraint/.test(last(`begin; update accusation_config
     set answers = jsonb_build_array(jsonb_build_object('character_id', ${q(CARTER)}),
                                     jsonb_build_object('character_id', ${q(REED)}))
   where story_id = ${q(STORY)}; rollback;`)));

if (failed) {
  console.error(`\nAccusation test FAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nAccusation test passed.");
