// Do the new item tables say exactly what the old ones say? Run after the
// golden run, so there are rooms, releases, withdrawals and a restart to
// compare. See schema-v65.sql and 05-phase-2-8-plan.md, tests 2.1 and 2.2.
//
// Each check counts rows on one side and not the other. Anything above zero
// fails, and the first few rows are printed.

import { psql } from "./lib.mjs";

const OLD_ITEMS = `
  select id, storyline_id as story_id, 'files' as module_id, kind, title, place_id, carryable, sort_order from public.folders
  union all select id, storyline_id, 'locks', kind, title, place_id, carryable, sort_order from public.locks
  union all select id, storyline_id, 'devices', kind, label, place_id, carryable, sort_order from public.devices
  union all select id, storyline_id, 'scenes', 'scene', title, place_id, false, sort_order from public.floor_plans`;
// Only the four kinds that have old tables. A module added later (the
// timeline, schema-v74) keeps its things and grants in the new tables alone,
// so there is nothing old to compare them with.
const OLD_KINDS = `('files', 'locks', 'devices', 'scenes')`;
const NEW_ITEMS = `
  select id, story_id, module_id, kind, title, place_id, carryable, sort_order from public.story_items
  where module_id in ${OLD_KINDS}`;

const OLD_SESSION = `
  select session_id, folder_id as item_id from public.session_access
  union all select session_id, lock_id from public.session_lock_access
  union all select session_id, device_id from public.session_device_access
  union all select session_id, floor_plan_id from public.session_floor_plan_access`;
const NEW_SESSION = `select a.session_id, a.item_id from public.session_item_access a
  join public.story_items i on i.id = a.item_id where i.module_id in ${OLD_KINDS}`;

const OLD_PLAYER = `
  select player_id, folder_id as item_id from public.player_access
  union all select player_id, lock_id from public.player_lock_access
  union all select player_id, floor_plan_id from public.player_floor_plan_access`;
const NEW_PLAYER = `select a.player_id, a.item_id from public.player_item_access a
  join public.story_items i on i.id = a.item_id where i.module_id in ${OLD_KINDS}`;

const checks = [
  ["items: in the module tables, missing from story_items", OLD_ITEMS, NEW_ITEMS],
  ["items: in story_items, not in the module tables", NEW_ITEMS, OLD_ITEMS],
  ["rooms: released the old way, missing from the new", OLD_SESSION, NEW_SESSION],
  ["rooms: in the new table, not released the old way", NEW_SESSION, OLD_SESSION],
  ["players: released the old way, missing from the new", OLD_PLAYER, NEW_PLAYER],
  ["players: in the new table, not released the old way", NEW_PLAYER, OLD_PLAYER],
];

let failed = 0;
for (const [what, a, b] of checks) {
  const out = psql(`
    select count(*) || '|' || coalesce(string_agg(x::text, ' ; '), '')
    from (select * from ((${a}) except (${b})) d limit 5) x;
    select count(*) from ((${a}) except (${b})) d;`).trim().split("\n");
  const n = Number(out[1]);
  if (n) failed++;
  console.log(`${n ? `FAIL ${n}` : "pass"}`.padEnd(8), what, n ? `\n         ${out[0].split("|")[1]}` : "");
}

const counts = psql(`
  select (select count(*) from public.story_items) || ' items, ' ||
         (select count(*) from public.session_item_access) || ' room grants, ' ||
         (select count(*) from public.player_item_access) || ' player grants'`).trim();

if (failed) {
  console.error(`\nParity FAILED: ${failed} check(s). (${counts})`);
  process.exit(1);
}
console.log(`\nParity passed: ${checks.length} checks. (${counts})`);
