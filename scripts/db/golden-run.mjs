// npm run db:golden   (reset, then this, then compare)
//
// Plays one scripted Falling Star night against the test database: one room,
// two players and a manager, from the first slide to the settled ending.
// Every call runs as a real signed-in user through `set role authenticated`,
// so the policies are exercised and not skipped.
//
// It writes golden/latest.json. Nothing in it is a clock value or a random
// id: order is recorded as order, ids as titles, so two runs of the same code
// write the same file.

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { HERE, psql } from "./lib.mjs";

// --- Who plays ---------------------------------------------------------------

const MANAGER = "00000000-0000-4000-8000-0000000000aa";
const ALICE = "00000000-0000-4000-8000-0000000000a1";
const BEN = "00000000-0000-4000-8000-0000000000b2";
// Plays the third room, the one that is restarted.
const DAN = "00000000-0000-4000-8000-0000000000d4";

// --- Falling Star's fixed ids, from case-02-seed.sql -------------------------

const STORY = "0c2a0001-0000-4000-8000-000000000001";
const id = (prefix, n) => `0c2a${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const LOCK = {
  trace: id("0006", 1),
  door: id("0006", 2),
  cuttings: id("0006", 9),
  cabin: id("0006", 10),
};
const PHONE = id("0008", 1);
const LAPTOP = id("0008", 2);
const FOLDER = { reed: id("0002", 5), carter: id("0002", 6), cole: id("0002", 7) };
const PLACE = { agency: id("0010", 1), house: id("0010", 2), cabin: id("0010", 3) };

// Falling Star has no scenes, so the run brings one of its own. The manager
// adds it the way the Control Room would. Test database only.
const SCENE = "00f00000-0000-4000-8000-000000000001";
const SPOT = { wrong: "00f00000-0000-4000-8000-000000000002", right: "00f00000-0000-4000-8000-000000000003" };
const REQUEST = {
  coleFile: id("000a", 13),
  coleSuspended: id("000a", 1),
  consoleLogs: id("000a", 2),
  interviewReed: id("000a", 19),
  interviewCarter: id("000a", 20),
  interviewCole: id("000a", 21),
};

// --- Talking to the database -------------------------------------------------

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

/** Rows of `query`, as JSON, run as `uid` (or as the superuser when null). */
function rows(uid, query) {
  const who = uid
    ? `set local role authenticated; set local request.jwt.claim.sub = ${q(uid)};`
    : "";
  const out = psql(
    `begin; ${who}
     select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (${query}) t;
     commit;`,
    { label: query.slice(0, 80) },
  );
  return JSON.parse(out.trim().split("\n").filter(Boolean).pop());
}
const one = (uid, query) => rows(uid, query)[0] ?? null;

/** A statement with no rows to return, run as `uid`. */
function exec(uid, statement) {
  psql(`begin; set local role authenticated; set local request.jwt.claim.sub = ${q(uid)};
        ${statement}; commit;`, { label: statement.slice(0, 80) });
}

/** A call that is expected to be refused. Returns the refusal, or null. */
function refused(uid, query) {
  try {
    rows(uid, query);
    return null;
  } catch (e) {
    return (/ERROR:\s+(.*)/.exec(e.message) ?? [, e.message])[1].trim();
  }
}

// --- What the room has, seen from outside it ---------------------------------

let SESSION = null;

function state(session = SESSION) {
  const s = q(session);
  return {
    slides: rows(null, `
      select b.sort_order as n, b.title
      from session_beats sb join storyline_beats b on b.id = sb.beat_id
      where sb.session_id = ${s} order by b.sort_order`).map((r) => `${r.n}. ${r.title}`),
    files: rows(null, `
      select f.title from session_access a join folders f on f.id = a.folder_id
      where a.session_id = ${s}
      union select f.title from player_access a join folders f on f.id = a.folder_id
        join players p on p.id = a.player_id where p.current_session_id = ${s}
      order by 1`).map((r) => r.title),
    locks: rows(null, `
      select l.title from session_lock_access a join locks l on l.id = a.lock_id
      where a.session_id = ${s} order by 1`).map((r) => r.title),
    devices: rows(null, `
      select d.label from session_device_access a join devices d on d.id = a.device_id
      where a.session_id = ${s} order by 1`).map((r) => r.label),
    scenes: rows(null, `
      select f.title from session_floor_plan_access a join floor_plans f on f.id = a.floor_plan_id
      where a.session_id = ${s} order by 1`).map((r) => r.title),
  };
}

/** What changed since the last step, so the file reads as a story in order. */
let before = { slides: [], files: [], locks: [], devices: [], scenes: [] };
function arrived() {
  const now = state();
  const diff = {};
  for (const k of Object.keys(now)) {
    const added = now[k].filter((x) => !before[k].includes(x));
    const gone = before[k].filter((x) => !now[k].includes(x));
    if (added.length) diff[k] = added;
    if (gone.length) diff[`${k} withdrawn`] = gone;
  }
  before = now;
  return diff;
}

/**
 * Both players read every slide as soon as it lands, and their browsers poll
 * — the fastest a room can go. Stops when nothing more will land on its own.
 */
function readEverything(uid = ALICE, session = SESSION) {
  for (let guard = 0; guard < 50; guard++) {
    const fired = one(uid, `select public.advance_session(${q(session)}, false) as n`).n;
    const last = one(null, `
      select b.id from session_beats sb join storyline_beats b on b.id = sb.beat_id
      where sb.session_id = ${q(session)} order by b.sort_order desc, b.created_at desc limit 1`);
    const next = last
      ? one(uid, `select public.next_slide(${q(session)}, ${q(last.id)}) as n`).n
      : 0;
    if (!fired && !next) return;
  }
  throw new Error("The deck never settled: a slide keeps firing.");
}

// --- The night ---------------------------------------------------------------

const log = [];
function step(name, fn) {
  const result = fn() ?? {};
  readEverything();
  log.push({ step: name, ...result, arrived: arrived() });
}

function lockRow(uid, lock) {
  return one(null, `
    select g.attempts_used as tries, g.solved, g.passed
    from player_lock_progress g join players p on p.id = g.player_id
    where p.user_id = ${q(uid)} and g.lock_id = ${q(lock)}`);
}

function tryLock(uid, lock, guess) {
  const r = one(uid, `select * from public.try_lock(${q(lock)}, ${q(guess)})`);
  return { correct: r.correct, attempts_left: r.attempts_left };
}

function ask(text) {
  const r = one(ALICE, `select matched, question, score, replies
                        from public.ask_interview(${q(FOLDER.cole)}, ${q(text)})`);
  return {
    asked: text,
    matched: r.matched,
    landed_on: r.question,
    score: Math.round(r.score * 100) / 100,
    follow_ups_offered: (r.replies ?? []).length,
  };
}

// 1. Two players sign up, a manager opens a room, both join and press READY.
// A second run without a reset must give the same file, so first clear away
// whatever the last run left behind.
psql(`
  delete from public.sessions where name in ('Golden room', 'Next room', 'Restart room');
  delete from auth.users where id in (${q(MANAGER)}, ${q(ALICE)}, ${q(BEN)}, ${q(DAN)});
  delete from public.floor_plans where id = ${q(SCENE)};
`);

// Which engines run the night: `--engine=v1` plays it on the old ones, the
// old advance_session (schema-v68) and the old standings sum (v69); the
// default plays it on the rules and the ledger. Both must give the same
// file. A database from before v68 has only the old ones, and no setting.
const ENGINE = (process.argv.find((a) => a.startsWith("--engine=")) ?? "--engine=rules").split("=")[1];
const settingExists = (column) => psql(`select count(*) from information_schema.columns
  where table_name = 'app_settings' and column_name = ${q(column)}`).trim() === "1";
const hasEngine = settingExists("progression_engine");
if (hasEngine) psql(`update public.app_settings set progression_engine = ${q(ENGINE)}`);
if (settingExists("scoring_engine")) {
  psql(`update public.app_settings set scoring_engine = ${q(ENGINE === "v1" ? "v1" : "ledger")}`);
}

psql(`
  insert into auth.users (id, email, raw_user_meta_data) values
    (${q(MANAGER)}, 'manager@test.local', '{"full_name":"Manager"}'),
    (${q(ALICE)},   'alice@test.local',   '{"full_name":"Alice"}'),
    (${q(BEN)},     'ben@test.local',     '{"full_name":"Ben"}'),
    (${q(DAN)},     'dan@test.local',     '{"full_name":"Dan"}');
  insert into public.admins (user_id, note) values (${q(MANAGER)}, 'golden run');
`);

step("1. The manager opens a room, two players join, both press READY", () => {
  // As on the night: Falling Star is unpublished, so only a manager can open
  // a room, and start_session() seats whoever opens it.
  const room = one(MANAGER, `select * from public.start_session(${q(STORY)}, 'Golden room', true)`);
  SESSION = room.id;
  const code = room.join_code;
  one(ALICE, `select (public.join_session(${q(code)})).id`);
  one(BEN, `select (public.join_session(${q(code)})).id`);
  const status = one(MANAGER, `select (public.set_case_status(${q(SESSION)}, 'open')).status`);
  one(ALICE, `select public.mark_ready(${q(SESSION)}, true)`);
  one(BEN, `select public.mark_ready(${q(SESSION)}, true)`);
  return {
    seated: rows(null, `select name from players where current_session_id = ${q(SESSION)} order by name`)
      .map((r) => r.name),
    room_status: status.status,
  };
});

step("2. Lock 1 (the trace), right on the first try", () => ({
  alice: tryLock(ALICE, LOCK.trace, "203.0.113.47"),
}));

step("3. Lock 2 (the door): both players spend every try, then the analyst", () => {
  const max = one(null, `select max_attempts as n from locks where id = ${q(LOCK.door)}`).n;
  for (let i = 0; i < max; i++) tryLock(ALICE, LOCK.door, "000000");
  // One player out of tries is not enough: the analyst waits for the room.
  const tooEarly = one(ALICE, `select ok, pieces is not null as has_pieces
                               from public.lock_salvage(${q(LOCK.door)})`);
  for (let i = 0; i < max; i++) tryLock(BEN, LOCK.door, "000000");
  // Both players are out, but the manager is still seated in this room and
  // has not spent a try, so the room does not count as out.
  const managerSeated = one(ALICE, `select ok, pieces is not null as has_pieces
                                    from public.lock_salvage(${q(LOCK.door)})`);
  // The manager opens the next team's room, which moves them out of this one.
  one(MANAGER, `select (public.start_session(${q(STORY)}, 'Next room', true)).id`);
  const salvage = one(ALICE, `select ok, array_length(pieces, 1) as pieces
                              from public.lock_salvage(${q(LOCK.door)})`);
  const wrongOrder = one(ALICE, `select ok from public.submit_salvage(${q(LOCK.door)}, '091372')`);
  const rightOrder = one(ALICE, `select ok from public.submit_salvage(${q(LOCK.door)}, '190372')`);
  return {
    analyst_with_one_player_out: tooEarly,
    analyst_with_both_out_and_manager_seated: managerSeated,
    analyst_after_manager_moves_on: salvage,
    wrong_order_accepted: wrongOrder.ok,
    right_order_accepted: rightOrder.ok,
    alice: lockRow(ALICE, LOCK.door),
    ben: lockRow(BEN, LOCK.door),
  };
});

step("4. The devices: the phone at the second try; the laptop's late hint", () => {
  const unlock = (dev, guess) =>
    one(ALICE, `select correct, attempts_left from public.unlock_device(${q(dev)}, ${q(guess)})`);
  const open = (dev) => one(ALICE, `select public.open_device(${q(dev)}) as d`).d;
  const shape = (d) => ({
    locked: d.locked,
    late_hint_shown: Boolean(d.late_hint),
    threads: (d.threads ?? []).length,
    calls: (d.calls ?? []).length,
    notes: (d.notes ?? []).length,
    locked_notes: (d.notes ?? []).filter((n) => n.locked).length,
    emails: (d.emails ?? []).length,
    files: (d.files ?? []).length,
  });

  const phoneWrong = unlock(PHONE, "1111");
  const phoneRight = unlock(PHONE, "0361");

  // The laptop holds its second hint back until two tries are left.
  const laptop = [];
  for (let i = 0; i < 3; i++) {
    const r = unlock(LAPTOP, "000000");
    laptop.push({ ...r, late_hint_shown: Boolean(open(LAPTOP).late_hint) });
  }
  const laptopRight = unlock(LAPTOP, "131184");
  return {
    phone: { wrong: phoneWrong, right: phoneRight, once_open: shape(open(PHONE)) },
    laptop: { wrong: laptop, right: laptopRight, once_open: shape(open(LAPTOP)) },
  };
});

step("5. Requests: Cole's file, then his suspension, then the console logs", () => {
  const menu = rows(ALICE, `select label from public.request_menu()`).length;
  const r = (req) => one(ALICE, `select ok, granted from public.submit_request(${q(req)})`);
  const logsTooEarly = refused(ALICE, `select * from public.submit_request(${q(REQUEST.consoleLogs)})`)
    ?? one(ALICE, `select ok, granted, message from public.submit_request(${q(REQUEST.consoleLogs)})`);
  return {
    requests_on_the_menu: menu,
    console_logs_before_suspension: logsTooEarly,
    cole_file: r(REQUEST.coleFile),
    cole_suspended: r(REQUEST.coleSuspended),
    console_logs: r(REQUEST.consoleLogs),
  };
});

step("6. Interview Cole: one exact question, one loose, one nobody wrote", () => {
  const granted = one(ALICE, `select ok, granted from public.submit_request(${q(REQUEST.interviewCole)})`);
  return {
    interview_request: granted,
    questions: [
      ask("You got suspended on Thursday."),
      ask("why did they suspend u on thursday"),
      ask("what is your favourite colour of submarine"),
    ],
  };
});

step("7. Keep asking for interviews until the arc's allowance runs out", () => {
  // Slide 11 grants this arc four. Cole is already one of them.
  const others = [18, 19, 20, 22, 23, 24, 25].map((n) => id("000a", n));
  const granted = [];
  let refusal = null;
  for (const req of others) {
    const r = one(ALICE, `select ok, granted, message from public.submit_request(${q(req)})`);
    const label = one(null, `select label from storyline_requests where id = ${q(req)}`).label;
    if (!r.granted) {
      const logged = one(null, `select count(*)::int as n from session_requests
                                where session_id = ${q(SESSION)} and request_id = ${q(req)}`).n;
      refusal = { request: label, ok: r.ok, message: r.message, rows_logged: logged };
      break;
    }
    granted.push(label);
  }
  return { also_granted: granted, refused: refusal, roster: roster() };
});

function roster() {
  return rows(ALICE, `
    select f.title as person, r.state, r.round, r.picks_left, r.summary is not null as has_summary
    from public.interview_roster() r join folders f on f.id = r.folder_id
    order by f.sort_order`);
}

step("8. The cabin, then the cuttings (one wrong guess): the arc turns", () => ({
  cabin: tryLock(ALICE, LOCK.cabin, "Lone Pine"),
  cuttings_wrong: tryLock(BEN, LOCK.cuttings, "161"),
  cuttings_right: tryLock(BEN, LOCK.cuttings, "162"),
}));

step("9. After the turn, Cole is closed and leaves his summary", () => ({
  round: one(null, `select interview_round as n from sessions where id = ${q(SESSION)}`).n,
  roster: roster(),
}));

step("10. Accusations filed, revealed and settled", () => {
  const stage = () => one(null, `select accusation_stage as s from sessions where id = ${q(SESSION)}`).s;
  const atStart = stage();
  if (atStart === "closed") one(MANAGER, `select public.set_accusation_stage(${q(SESSION)}, 'open')`);
  const file = (uid, folder, name) => {
    try {
      exec(uid, `
        insert into public.accusations (session_id, player_id, suspect_folder_id, suspect_name, reason)
        values (${q(SESSION)}, public.current_player_id(), ${q(folder)}, ${q(name)}, 'golden run')`);
      return null;
    } catch (e) {
      return (/ERROR:\s+(.*)/.exec(e.message) ?? [, e.message])[1].trim();
    }
  };
  const alice = file(ALICE, FOLDER.carter, "Daniel Carter");
  const ben = file(BEN, FOLDER.reed, "Marcus Reed");
  one(MANAGER, `select public.set_accusation_stage(${q(SESSION)}, 'revealed')`);
  one(MANAGER, `select public.settle_case(${q(SESSION)})`);
  return {
    stage_when_the_deck_ended: atStart,
    filing_refused: { alice, ben },
    final_stage: stage(),
    verdicts: rows(null, `
      select p.name, a.suspect_name, a.was_correct
      from accusations a join players p on p.id = a.player_id
      where a.session_id = ${q(SESSION)} order by p.name`),
  };
});

step("11. The standings", () => ({
  standings: rows(ALICE, `
    select room, locks_opened, scenes_found, named_right, adjustment, score, is_mine
    from public.leaderboard()`),
}));

// 12 and 13 play a third room, so the golden room stays as the night left it
// for the leak test. They cover what phase 2 moves: places, the bag, a
// scene, and restarting a room.
let RESTART = null;

step("12. A third room: the map, the bag and a scene", () => {
  // The manager sets the case up, as on the MAP and SWITCHES tabs.
  exec(MANAGER, `
    update public.storylines set features = features || '{"bag": true}'
     where id = ${q(STORY)};
    update public.folders set carryable = true
     where storyline_id = ${q(STORY)} and title = 'Three days of the President';
    update public.locks set place_id = ${q(PLACE.house)} where id = ${q(LOCK.door)};
    insert into public.floor_plans (id, storyline_id, title, place_id)
      values (${q(SCENE)}, ${q(STORY)}, 'Test scene (golden run only)', ${q(PLACE.house)});
    insert into public.floor_plan_hotspots (id, floor_plan_id, label, is_correct, response_text, sort_order)
      values (${q(SPOT.wrong)}, ${q(SCENE)}, 'The sofa', false, 'Nothing under the cushions.', 0),
             (${q(SPOT.right)}, ${q(SCENE)}, 'The desk', true, 'A key, taped under the drawer.', 1)`);

  const room = one(MANAGER, `select * from public.start_session(${q(STORY)}, 'Restart room', true)`);
  RESTART = room.id;
  one(DAN, `select (public.join_session(${q(room.join_code)})).id`);
  one(MANAGER, `select (public.set_case_status(${q(RESTART)}, 'open')).status`);
  // The manager has moved on to this room, so they are seated here and must
  // press READY too. See 03-database-workflow.md, problem 4.
  one(DAN, `select public.mark_ready(${q(RESTART)}, true)`);
  one(MANAGER, `select public.mark_ready(${q(RESTART)}, true)`);
  readEverything(DAN, RESTART);
  const trace = tryLock(DAN, LOCK.trace, "203.0.113.47");
  readEverything(DAN, RESTART);

  // The scene is released by hand, from CASES IN PLAY.
  exec(MANAGER, `insert into public.session_floor_plan_access (session_id, floor_plan_id)
                 values (${q(RESTART)}, ${q(SCENE)})`);

  // The map, as Dan's screen reads it.
  const map = rows(DAN, `
    select p.title, p.has_interviews, p.has_requests,
      (select coalesce(jsonb_agg(l.title order by l.title), '[]') from public.locks_public l where l.place_id = p.id) as locks,
      (select coalesce(jsonb_agg(f.title order by f.title), '[]') from public.floor_plans f where f.place_id = p.id) as scenes,
      (select coalesce(jsonb_agg(f.title order by f.title), '[]') from public.folders f where f.place_id = p.id) as files
    from public.places p where p.storyline_id = ${q(STORY)} order by p.sort_order`);

  const folder = one(null, `select id from folders where storyline_id = ${q(STORY)}
                            and title = 'Three days of the President'`).id;
  const putFolder = refused(DAN, `select public.bag_put('folder', ${q(folder)})::text as done`);
  const putDoor = refused(DAN, `select public.bag_put('lock', ${q(LOCK.door)})::text as done`);

  const search = (spot) => one(DAN, `select is_correct, response_text from public.search_hotspot(${q(spot)})`);
  return {
    trace,
    room_has: state(RESTART),
    map,
    // The scene screen reads the view. Which spot is right stays hidden.
    spots_dan_sees: one(DAN, `select count(*)::int as n from public.floor_plan_hotspots_public`).n,
    answers_dan_can_read: one(DAN, `select count(*)::int as n from public.floor_plan_hotspots`).n,
    bag_put_carryable_file: putFolder ?? "ok",
    bag_put_door_lock: putDoor ?? "ok",
    bag: rows(DAN, `select b.item_kind, f.title from public.session_bag b
                    left join public.folders f on f.id = b.item_id
                    order by 1, 2`),
    scene_wrong: search(SPOT.wrong),
    scene_right: search(SPOT.right),
    dan_lock_tries: rows(null, `
      select l.title, g.attempts_used as tries, g.solved
      from player_lock_progress g join players p on p.id = g.player_id
      join locks l on l.id = g.lock_id where p.user_id = ${q(DAN)} order by l.sort_order`),
  };
});

step("13. The manager restarts the third room", () => {
  const r = q(RESTART);
  const count = (table) => one(null, `select count(*)::int as n from public.${table} where session_id = ${r}`).n;
  const left = () => ({
    session_bag: count("session_bag"),
    player_hotspot_attempts: count("player_hotspot_attempts"),
    session_ready: count("session_ready"),
    session_beats: count("session_beats"),
    dan_lock_progress: one(null, `
      select count(*)::int as n from player_lock_progress g join players p on p.id = g.player_id
      where p.user_id = ${q(DAN)}`).n,
  });
  const beforeRestart = left();
  const refusedForPlayer = refused(DAN, `select public.restart_session(${r})::text as done`);
  one(MANAGER, `select public.restart_session(${r})::text as done`);
  return {
    before: beforeRestart,
    a_player_may_not_restart: refusedForPlayer,
    after: left(),
    room_has_after: state(RESTART),
    room_after: one(null, `
      select status, accusation_stage, interview_round, interview_picks_allowed
      from sessions where id = ${r}`),
  };
});

// --- The whole room at the end -----------------------------------------------

const final = {
  ...state(),
  locks_by_player: rows(null, `
    select p.name, l.title, g.attempts_used as tries, g.solved, g.passed
    from player_lock_progress g join players p on p.id = g.player_id
    join locks l on l.id = g.lock_id
    where p.current_session_id = ${q(SESSION)} order by p.name, l.sort_order`),
  // What the desk reads: released devices, and whether each is locked.
  devices_on_alices_desk: rows(ALICE, `
    select label, kind, is_locked from public.devices_public order by label`),
  devices_by_player: rows(null, `
    select p.name, d.label, g.attempts_used as tries, g.unlocked
    from player_device_progress g join players p on p.id = g.player_id
    join devices d on d.id = g.device_id
    where p.current_session_id = ${q(SESSION)} order by p.name, d.label`),
  interview_picks: rows(null, `
    select f.title as person, k.round
    from session_interview_picks k join folders f on f.id = k.folder_id
    where k.session_id = ${q(SESSION)} order by k.round, f.title`),
  requests: rows(null, `
    select r.label, s.was_granted, s.round
    from session_requests s join storyline_requests r on r.id = s.request_id
    where s.session_id = ${q(SESSION)} order by r.sort_order`),
  room: one(null, `
    select status, accusation_stage, interview_round, interview_picks_allowed,
           beats_released, beats_released_used
    from sessions where id = ${q(SESSION)}`),
  // The standings line by line (schema-v69). A database before it has none.
  points: rows(null, `select to_regclass('public.session_points') is not null as has`)[0].has
    ? rows(null, `select source, points, reason from session_points
                  where session_id = ${q(SESSION)} order by source, reason`)
    : null,
  // How many rows each screen's table shows a player. The leak test catches
  // a rule that shows too much; this catches one that shows too little.
  what_players_can_read: Object.fromEntries([["Alice", ALICE], ["Dan", DAN]].map(([name, uid]) => [
    name,
    Object.fromEntries([
      "folders", "folder_pages", "evidence", "floor_plans", "interview_questions",
      "interview_replies", "locks_public", "devices_public", "floor_plan_hotspots_public",
    ].map((t) => [t, one(uid, `select count(*)::int as n from public.${t}`).n])),
  ])),
};

const out = join(HERE, "golden", "latest.json");
mkdirSync(join(HERE, "golden"), { recursive: true });
writeFileSync(out, JSON.stringify({ story: "Falling Star", steps: log, final }, null, 2) + "\n");
console.log(`Golden run played on the ${hasEngine ? ENGINE : "v1"} engine: ${log.length} steps, ${final.slides.length} slides landed.`);
