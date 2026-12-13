# Phases 2 to 8 — implementation plan

> **Done, phases 2 to 8. Kept because the schema files point here.** For what is true today, read [../STATUS.md](../STATUS.md).

Follows `01-engine-proposal.md` and `02-phase-0-1-plan.md`. Phase 0 (the
golden run) and phase 1 (the module registry) are assumed done.

Written against the schema as it stands: 57 tables, 72 hand-numbered
migrations, the functions listed in §0.2. Every table and function named below
exists today unless it says **new**.

**The rule for every phase: Falling Star keeps working.** Each phase ends with
`npm run db:golden` matching, and each is a release that can wait weeks before
the next one starts.

---

## 0. Before phase 2

Two things from the phase 0 review are preconditions, not phases.

### 0.1 Close the device leak

A signed-in player can read `devices.password`, `devices.failure_text` and
`devices.late_hint` straight from the table. `devices_read` grants the whole
row, and the comment claiming the view protects it is wrong — PostgREST
exposes `public.devices` to anybody with a token.

This must be fixed **before** phase 2, because phase 2 rewrites every RLS
policy and a hole carried into the new scheme is much harder to see.

The fix cannot be column grants, for two reasons: `devices_public` computes
`is_locked` as `password is not null` and runs `security_invoker = true`, so a
reader would still need the column; and admins share the `authenticated` role
with players, so a role-level revoke also breaks the Control Room.

What works:

```sql
alter table public.devices
  add column is_locked boolean generated always as (password is not null) stored;

create or replace view public.devices_public
  with (security_invoker = false) as
  select id, storyline_id, kind, label, owner_name, lock_hint, is_locked,
         max_attempts, sort_order, created_at, place_id, carryable
  from public.devices d
  where public.is_admin()
     or exists (select 1 from public.session_device_access sa
                 where sa.device_id = d.id
                   and sa.session_id = (select public.current_session_id()));

create or replace view public.devices_admin
  with (security_invoker = false) as
  select * from public.devices where public.is_admin();

revoke select on public.devices from authenticated, anon;
grant select on public.devices_public to authenticated;
grant select on public.devices_admin  to authenticated;
```

Code: `src/components/admin/DeviceEditor.tsx` reads `devices_admin`; nothing
else changes, because every other caller already uses `devices_public`.

Tests: the three `KNOWN` entries come out of `scripts/db/leak-test.mjs` and
must then pass as real checks. Golden run unchanged.

### 0.2 Fill the three holes in the golden run

From the review: **scenes** (five hotspots are seeded and never touched),
**places and the map** (three places seeded, never visited), and
**`restart_session()`** (never called, rewritten four times). Add them before
phase 2, because phase 2 is the phase that moves all three.

A fourth, noted and not fixable: `elapsed` slide triggers cannot be exercised
by a run that does not wait. Record it in `03-database-workflow.md` as a known
blind spot.

---

## Phase 2 — Items and one way to release them

### 2.1 Goal

One registry of things, and one pair of access tables, so that release,
placement, the bag, rules and scoring are written once rather than once per
type.

Today there are **four session access tables** (`session_access` for folders,
`session_lock_access`, `session_device_access`, `session_floor_plan_access`),
**three player ones** (`player_access`, `player_lock_access`,
`player_floor_plan_access`), **four beat release tables**
(`beat_folder_releases`, `beat_lock_releases`, `beat_device_releases`,
`beat_plan_releases`) and **three request release tables**
(`request_folder_releases`, `request_lock_releases`,
`request_device_releases`). Fourteen tables saying one thing.

### 2.2 Database — new

```sql
create table public.story_items (
  id          uuid primary key,          -- the module row's own id
  story_id    uuid not null references public.storylines(id) on delete cascade,
  module_id   text not null,             -- 'locks', 'devices', 'files', …
  kind        text not null,             -- 'lock', 'phone', 'person_file', …
  title       text not null,
  place_id    uuid references public.places(id) on delete set null,
  carryable   boolean not null default false,
  sort_order  integer not null default 0
);
create index story_items_story_module on public.story_items (story_id, module_id);
create index story_items_place on public.story_items (place_id) where place_id is not null;

create table public.session_item_access (
  session_id uuid not null references public.sessions(id) on delete cascade,
  item_id    uuid not null references public.story_items(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by text,                        -- 'beat:<id>', 'request:<id>', 'manager'
  primary key (session_id, item_id)
);

create table public.player_item_access (
  player_id uuid not null references public.players(id) on delete cascade,
  item_id   uuid not null references public.story_items(id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (player_id, item_id)
);
```

`story_items.id` is deliberately the same uuid as the module's own row. No
mapping table, no second id to keep in step, and every existing id in every
seed keeps working.

One helper, used by every policy from here on:

```sql
create function public.can_see_item(p_item uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
      or exists (select 1 from public.session_item_access a
                  where a.item_id = p_item
                    and a.session_id = (select public.current_session_id()))
      or exists (select 1 from public.player_item_access a
                  where a.item_id = p_item
                    and a.player_id = (select public.current_player_id()));
$$;
```

### 2.3 Backfill and dual-write

1. **Backfill `story_items`** from `folders`, `locks`, `devices`,
   `floor_plans`, and `places` where a place is itself an item. One insert per
   table, `on conflict do nothing`, ids preserved.
2. **Backfill the two access tables** from the seven existing ones.
3. **Triggers on the old tables** write the new ones, so anything still using
   the old path stays in step. Also triggers on `folders`/`locks`/`devices`/
   `floor_plans` insert and update `story_items` on write, so the Control Room
   keeps working untouched.
4. **Every release function writes both**: `release_beat_devices`,
   `advance_session`, `submit_request`, `pass_lock`, `submit_salvage`,
   `search_hotspot`, `bag_put`, `bag_take`, `restart_session`.
5. **Policies switch to `can_see_item`** one table at a time, each its own
   migration, each with the golden run between.
6. The old tables stay. They are emptied and dropped in phase 6 at the
   earliest, and only once nothing reads them.

### 2.4 Code

| File | Change |
|---|---|
| `src/app/table/page.tsx`, `src/components/desk/DeskScreen.tsx` | The desk reads one `session_item_access` join instead of four queries. |
| `src/components/BagButton.tsx` | `session_bag` points at `item_id`. |
| `src/components/admin/SessionsPanel.tsx` | Release switches become one list over `story_items`, grouped by module. |
| `src/app/map/*`, `src/app/place/*` | Placement reads `story_items.place_id`. |
| `src/lib/types.ts` | `StoryItem`, `ItemAccess`. |

### 2.5 Tests

| # | Test | Passes when |
|---|---|---|
| 2.1 | Backfill count | Rows in `story_items` equal the sum of folders + locks + devices + plans. |
| 2.2 | Access parity | For every room, the set released through the old tables equals the set in `session_item_access`. Run as a query, not by eye. |
| 2.3 | Golden run | Matches, after each policy switch. |
| 2.4 | Leak test | Every module table reachable only through `can_see_item`; no answer column readable. |
| 2.5 | Cross-room | A player in room B sees none of room A's items. |
| 2.6 | Manager release | Releasing from the Control Room appears on the desk within the realtime budget. |
| 2.7 | Restart | `restart_session` clears `session_item_access` and the old tables together. |
| 2.8 | Speed | The desk's item query is one round trip and under 50 ms on the test box with 100 rooms seeded. |

### 2.6 Acceptance

- No screen queries an old access table.
- The golden run matches, including the scene and place steps added in §0.2.
- 2.2 passes on a copy of production data, not only on the seed.

### 2.7 Rollback

Policies are the only risky part. Each policy switch is its own migration with
a `down` that restores the previous `using` clause verbatim, kept in the same
file as a comment block. The old tables still hold the truth, so reverting a
policy is enough — no data has to move back.

### 2.8 Risks

- **A policy that silently widens access.** Mitigated by 2.4 and 2.5 running
  after every single switch, not at the end.
- **`story_items` drifting from the module tables** if a trigger is missed.
  Mitigated by 2.1 as a scheduled check, not a one-off.
- **The bag.** `session_bag` is the one table that already behaves like
  `story_items`; it is converted first as the smallest case.

---

## Phase 3 — Events and rules

### 3.1 Goal

Replace every hardcoded "when this, then that" with data. Today progression
lives in `advance_session` (five `trigger_kind` values), the four
`beat_*_releases` tables, `advances_interview_round`, `grants_interviews`,
`closes_after_beat_id`, `advance_on_lock_solved`,
`advance_on_accusation_filed`, and `release_beat_devices`.

### 3.2 Database — new

```sql
create table public.session_events (
  id         bigserial primary key,
  session_id uuid not null references public.sessions(id) on delete cascade,
  type       text not null,
  payload    jsonb not null default '{}',
  player_id  uuid references public.players(id) on delete set null,
  at         timestamptz not null default now()
);
create index session_events_room on public.session_events (session_id, id);

create table public.session_flags (
  session_id uuid not null references public.sessions(id) on delete cascade,
  player_id  uuid references public.players(id) on delete cascade,  -- null = the room's
  key        text not null,
  value      jsonb not null,
  primary key (session_id, coalesce(player_id, '00000000-0000-0000-0000-000000000000'), key)
);

create table public.story_rules (
  id         uuid primary key default gen_random_uuid(),
  story_id   uuid not null references public.storylines(id) on delete cascade,
  name       text not null,
  sort_order integer not null default 0,
  on_event   text not null,
  match      jsonb not null default '{}',
  conditions jsonb not null default '{}',
  actions    jsonb not null default '[]',
  once       boolean not null default true,
  enabled    boolean not null default true
);
create index story_rules_lookup on public.story_rules (story_id, on_event) where enabled;

create table public.session_rules_fired (
  session_id uuid not null,
  rule_id    uuid not null,
  fired_at   timestamptz not null default now(),
  primary key (session_id, rule_id)
);
```

**`session_flags.player_id` is in from the first migration.** A power in a
fantasy story belongs to one player, and everything else in the engine is per
room. Adding it later means a migration plus a sweep of every rule.

### 3.3 The rule runner

```sql
emit_event(session_id, type, payload, player_id)  -- modules call this
run_rules(session_id, event_id)                   -- called by emit_event
```

Hard limits, enforced in the runner:

- **No arbitrary code.** `conditions` and `actions` are a closed vocabulary,
  validated on save by a check function and again at run time. No `eval`, no
  dynamic SQL built from manager input, no `execute`.
- **Depth limit of 5.** A rule may emit an event; that event may fire rules;
  five levels down the runner stops and logs `rule.depth_exceeded`.
- **`once` defaults true**, keyed by `session_rules_fired`.
- **Every run is logged** as an event, so the Control Room can answer "why did
  this slide not fire".

Condition vocabulary: `flag`, `item_released`, `lock_solved`,
`minutes_since_start`, `round`, `count_of`, `all`, `any`, `not`.

Action vocabulary: `release`, `revoke`, `show_slide`, `set_flag`,
`add_points`, `open_place`, `close_place`, `grant_attempts`, `emit`. Modules
register their own, declared in the manifest `accepts` field from phase 1.

### 3.4 Conversion

A script turns today's data into rules, and the golden run proves it:

| Today | Becomes |
|---|---|
| `storyline_beats.trigger_kind = 'lock_solved'` | `on lock.solved, match {item}, action show_slide` |
| `trigger_kind = 'ready'` | `on team.ready` |
| `trigger_kind = 'start' / 'elapsed'` | `on session.started` / `on time.elapsed` |
| `beat_*_releases` | `on slide.shown, action release` |
| `request_*_releases` | `on request.answered, action release` |
| `advances_interview_round` + `grants_interviews` | `action interviews.next_round {count}` |
| `closes_after_beat_id` (places) | `on slide.shown, action close_place` |

`advance_session` keeps its name and signature and becomes a thin caller of
the runner, so nothing in the app changes in this phase.

### 3.5 Tests

| # | Test | Passes when |
|---|---|---|
| 3.1 | Conversion parity | The generated rules reproduce every release the old tables did, compared as sets. |
| 3.2 | Golden run | Matches exactly — same slides, same order, same releases. |
| 3.3 | Loop guard | A deliberately circular pair of rules stops at depth 5 and logs it. |
| 3.4 | Injection | A rule whose `actions` contain SQL or JS is refused on save and, if inserted by hand, refused at run time. |
| 3.5 | Player flags | A flag set for one player is invisible to their partner; a room flag is visible to both. |
| 3.6 | Why log | For a given room, the event log explains which rule released each item. |
| 3.7 | Speed | 100 rooms × a full night of events: the runner adds under 10 ms per event. |

### 3.6 Acceptance

- `advance_session` contains no `case trigger_kind`.
- The four `beat_*_releases` and three `request_*_releases` tables are read by
  nothing.
- Golden run matches.

### 3.7 Rollback

The old columns and tables are untouched in this phase. `advance_session` has
its previous body kept as `advance_session_v1`, and a single `app_settings`
switch chooses which one runs. Reverting is one update, not a migration.

---

## Phase 4 — Points as rows

### 4.1 Goal

Replace the fixed formula — `lock_points` + scenes × 5 + named × 25 +
adjustment — with an auditable ledger. Scoring becomes configurable per story,
and a team can be shown why they have what they have.

### 4.2 Database — new

```sql
create table public.session_points (
  id         bigserial primary key,
  session_id uuid not null references public.sessions(id) on delete cascade,
  player_id  uuid references public.players(id) on delete set null,
  source     text not null,      -- 'locks', 'scenes', 'accusation', 'manager', module id
  ref_id     uuid,               -- the item or rule that caused it
  points     integer not null,
  reason     text not null,      -- shown to the player
  at         timestamptz not null default now(),
  unique (session_id, source, ref_id)   -- paying twice is a bug, not a feature
);

alter table public.storylines
  add column scoring jsonb not null default '{}';
```

`scoring` holds the story's own numbers: `{"lock": {"first": 10, "last": 5},
"scene": 5, "accusation": 25, "passed_lock": 0}`. Falling Star gets exactly
today's values, so nothing moves.

### 4.3 Conversion

- `leaderboard()` sums `session_points` plus `session_scores.adjustment`.
- The locks module writes a ledger row when a lock opens, using
  `lock_points(tries, allowance)` and the story's own numbers.
- `search_hotspot` writes a scene row. `settle_case` writes the accusation row.
- A backfill writes ledger rows for every finished room, so old standings do
  not change.

### 4.4 Tests

| # | Test | Passes when |
|---|---|---|
| 4.1 | Golden run standings | 52 for the golden room, to the point, with the same breakdown. |
| 4.2 | Backfill | Every historical room's new total equals its old total. |
| 4.3 | Idempotence | Replaying an event does not pay twice (the unique index). |
| 4.4 | Audit | Each row names what earned it, in words a player could read. |
| 4.5 | Configurable | Changing `scoring` for a test story changes its totals and nothing else. |
| 4.6 | Speed | `leaderboard()` with 100 rooms is faster than today's subquery version. |

### 4.5 Acceptance, rollback

Acceptance: 4.1 and 4.2 both exact. Rollback: `leaderboard_v1` kept, chosen by
the same `app_settings` switch as phase 3; the ledger is additive and can sit
unused.

---

## Phase 5 — Characters, and the accusation as a module

### 5.1 Goal

Two things are welded to Falling Star's shape: interviews live on `folders`
(eleven `interview_*` columns), and `storyline_solutions` allows exactly one
culprit.

### 5.2 Database

```sql
create table public.characters (
  id uuid primary key, story_id uuid not null, name text not null,
  role text, portrait_url text, figure_url text, room_url text,
  intro text, decline text, summary text, sort_order integer not null default 0
);

alter table public.interview_questions add column character_id uuid references public.characters(id);
alter table public.session_interview_picks add column character_id uuid;
```

`folders` keeps its columns, and a view `folders` over the new shape keeps the
Control Room and the seed script working until phase 7 replaces them.

**The accusation becomes a module** with its own settings:

```sql
create table public.accusation_config (
  story_id uuid primary key,
  mode text not null default 'one_culprit',   -- 'one_culprit' | 'several' | 'ranked' | 'none'
  answers jsonb not null default '[]',        -- [{character_id, weight, closing_text}]
  reason_required boolean not null default true,
  points integer not null default 25
);
```

`storyline_solutions` is backfilled into it as a single-answer config.

### 5.3 Tests

Golden run unchanged. New: a story with two culprits scores both; a story with
`mode: none` shows no accusation screen and no 25-point line; the `folders`
view returns the same rows it did before, column for column.

### 5.4 Rollback

Both changes are additive — new tables, old ones kept and still written. The
`folders` view is the only replacement, and it is one `create or replace` to
go back.

---

## Phase 6 — Themes as data

### 6.1 Goal

A story's look stops being code. Today: `storylines.theme` picks one of two
blocks in `globals.css`, `ThemeProvider` sets `data-theme`, fonts are imported
in `layout.tsx`, and Agency words are typed into components.

### 6.2 Database

```sql
create table public.themes (
  id uuid primary key, name text not null, is_preset boolean not null default false,
  tokens jsonb not null,      -- the --th-* variables
  fonts  jsonb not null,      -- [{family, url, weights, subsets}]
  words  jsonb not null,      -- {"agency": "The Agency", "director": "Director", …}
  shell  text not null default 'default'   -- which layout shell
);
alter table public.storylines add column theme_id uuid references public.themes(id);
```

`noir` and `cyber_cia` become presets holding exactly the values in
`globals.css` today.

**Fonts are part of a theme, not of `layout.tsx`.** An Indian or mythological
story needs Devanagari or Kannada, which neither current theme required. The
loader takes the font list from the theme and injects it per story.

**Words replace, not restyle.** Every string naming the Agency comes out of
components into the `words` map, with a lint rule that fails the build on a
new hardcoded one.

### 6.3 Tests

Golden run unchanged. Falling Star rendered under the `cyber_cia` preset is
pixel-identical to today (screenshot comparison of three screens). A third
preset with a Devanagari font loads it and renders. A missing word key falls
back to the key, visibly, rather than crashing.

---

## Phase 7 — The Story Builder, revisions and authors

### 7.1 Goal

CREATE STORY in the Control Room, end to end, with no SQL and no seed script.

### 7.2 The flow

1. **Create** — title, blurb, description.
2. **Look** — theme preset or a copy to edit; fonts; words.
3. **Modules** — tick the ones this story uses; dependencies enforced from the
   manifests.
4. **Content** — each module's own editor, from its manifest.
5. **Rules** — the WHEN / IF / THEN editor, in plain words, with a list of what
   each module emits and accepts.
6. **Scoring** — the `scoring` object as a form.
7. **Check** — a validator: unreachable items, rules that can never fire, locks
   with no answer, slides pointing at missing items, a story with no ending.
8. **Test play** — a throwaway room, marked as a test, excluded from standings.
9. **Publish** — cuts a revision.

### 7.3 Revisions — the part that must be right

```sql
create table public.story_revisions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.storylines(id) on delete cascade,
  number integer not null,
  published_at timestamptz not null default now(),
  published_by uuid,
  module_versions jsonb not null,   -- {"locks": "1.2.0", …} from the manifests
  content jsonb not null,           -- the whole story, frozen
  notes text,
  unique (story_id, number)
);

alter table public.sessions add column revision_id uuid references public.story_revisions(id);
```

- **A room pins its revision when it starts** and never moves, even if a newer
  one is published mid-night.
- **Publishing never edits a running room.** The manager may deliberately move
  one room to a new revision with a button that says exactly that.
- **Module versions are recorded.** Loading a revision whose module version is
  newer than the code refuses to start the room and says which module.

### 7.4 Authors

```sql
create table public.story_editors (
  story_id uuid not null, user_id uuid not null,
  role text not null check (role in ('owner','author','editor','manager')),
  primary key (story_id, user_id)
);
```

Owner: everything, including delete and granting roles. Author: edit and
publish. Editor: edit, not publish. Manager: run rooms, no editing. RLS on
every authoring table checks this table; `is_admin()` stays as the override.

### 7.5 Tests

| # | Test | Passes when |
|---|---|---|
| 7.1 | A story built only in the builder plays start to finish. |
| 7.2 | A room started on revision 3 is unaffected by publishing revision 4 mid-game. |
| 7.3 | The checker catches: an unreachable item, a rule that can never fire, a lock with no answer, a story with no ending. |
| 7.4 | An editor cannot publish; an author can; a manager can do neither. |
| 7.5 | A revision pinned to a module version newer than the code refuses to start, with a readable message. |
| 7.6 | Test-play rooms never appear in the standings. |
| 7.7 | Golden run — Falling Star, imported as revision 1, still matches. |

### 7.6 Rollback

The builder is additive: the old Control Room tabs stay until 7.1 and 7.7 both
pass. Revisions default to "the live story" until a story is published, so an
unpublished story behaves exactly as today.

---

## Phase 8 — Prove it

### 8.1 Timeline Reconstruction, the first new module

Chosen as the test because it needs no new SQL if phases 2–4 did their job:
content in the shared store, completion through `emit_event`, scoring through
the ledger.

- **Manager authors:** a set of events, each with a label, a true timestamp or
  rank, an optional image, and whether its time is shown or hidden.
- **Player sees:** the events shuffled, and orders them.
- **Validation:** exact order, or a tolerance (`n` adjacent swaps allowed).
- **Emits:** `timeline.completed`, `timeline.failed`, with the ordering.
- **Scoring:** configurable, through the ledger, including nothing.
- **Settings:** shuffle on or off, show timestamps, attempts, partial credit.

**The acceptance test for the whole architecture:** building Timeline must
require *no* change to the core engine, no new access table, no edit to
`advance_session`, and no edit to any other module. If it does, that is the
architecture failing its exam, and the fix belongs in the engine before the
module ships.

### 8.2 Story B

A short second story, built only in the builder, that:

- uses a **different set of modules** (say: slides, files, timeline, locks,
  accusation — no interviews, no request desk, no map);
- uses a **different theme**, with its own fonts and words;
- has **different scoring**;
- is **not** a CIA story.

Given the stories already named, the obvious candidate is a small Indian or
mythological case, which also proves the font work in phase 6.

### 8.3 Acceptance for phase 8

- Timeline built without touching the engine.
- Story B authored start to finish with no SQL, no seed script, no code.
- Both run through a golden run of their own.
- Falling Star still matches its golden run, unchanged.

---

## 9. Across all phases

### 9.1 Order, and what can wait

Phases 2, 3 and 4 are in strict order — rules need items, the ledger needs
rules. Phase 5 and phase 6 are independent of each other and can swap. Phase 7
needs 2–6. Phase 8 needs 7.

Any phase can be the last one for a while. Each is useful alone: phase 2
halves the plumbing, phase 3 makes new stories possible by hand, phase 4 makes
scoring explicable, phase 6 makes a new look possible without code.

### 9.2 What never changes

- No answer reaches a browser. Every phase ends with the leak test green.
- A room that is playing is never edited underneath it.
- The golden run matches, or the phase is not done.
- One session works in `supabase/` at a time.

### 9.3 The standing risks

| Risk | Where it bites | What to do |
|---|---|---|
| Policy rewrite widens access | Phase 2 | Leak test after each policy, not at the end |
| Rules unreadable to an author | Phase 3, 7 | Plain-words editor, the Check screen, the why-log |
| Scoring drift | Phase 4 | Backfill parity against every historical room |
| jsonb accepting bad data | 3, 4, 6, 7 | Check functions in Postgres, not only in TypeScript |
| A half-done phase on an event day | All | Never deploy a phase in the week of an event |
| Parallel sessions | All | One owner for `supabase/`; CLI timestamps |

### 9.4 Definition of done for the whole programme

Open the Control Room, press CREATE STORY, pick modules, write content, set
rules and scoring, choose a look, check it, test play it, publish it — and run
a night on it. Falling Star still plays exactly as it did, from a revision,
on the same engine.
