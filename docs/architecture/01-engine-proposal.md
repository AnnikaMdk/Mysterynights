# Mystery Nights as a story engine — proposal

Status: **built.** Phases 0 to 8 were finished in November 2026, without
story versions or author roles, which Annika decided against. The text below
is the proposal as it was written.

Written 30 Oct 2026, from the repo at commit `a36a625` plus the uncommitted
map / bag / switches work (schema up to v62).

---

## 1. What is there today

### 1.1 The shape of the app

| Layer | What it is |
|---|---|
| Database | 56 tables, ~60 functions, built by 75 hand-run SQL files (`schema.sql` … `schema-v62.sql`). Many functions are redefined in 4–6 files (`advance_session`, `ask_interview`, `submit_request`, `restart_session`). |
| Story content | `docs/case-02/*.md` → `build-case-02-seed.py` → `case-02-seed.sql` (6,700 lines). Also editable in the Control Room. |
| Player screens | One route per tool: `/table`, `/folder/[id]`, `/lock/[id]`, `/device/[id]`, `/floorplan/[id]`, `/interviews`, `/requests`, `/map`, `/place/[id]`, `/accusation`, `/scoreboard`, `/pinboard`, `/cuttings`. |
| Desk | `DeskScreen` loads everything and hands it to **one of two whole desks**: `NoirDesk` or `CyberDesk`. |
| Control Room | `ManagerShell` with 10 fixed tabs, one hand-written editor per content type. |
| Switches | `src/lib/features.ts`: 7 on/off flags, stored in `storylines.features`. |
| Themes | `noir` and `cyber_cia`. Colours are CSS tokens under `[data-theme]` (good). But ~20 places in code branch on the theme, and there are separate `Cyber*` components. |

### 1.2 What is already good and should be kept

- **Secrets stay on the server.** Lock answers, device passwords, the culprit
  and request outcomes are never sent to a player. Players go through
  `security definer` functions (`try_lock`, `open_device`, `ask_interview`,
  `submit_request`, `search_hotspot`). This pattern carries straight over.
- **Colours are tokens.** Components read `var(--th-accent)` and friends.
- **The desk does not query.** `DeskProps` is one shape, loaded in one place.
- **Release is server-side.** What a team can see is a row in an access table,
  checked by RLS.

### 1.3 Where it is tied to one kind of story

These are the real blockers. Most are structural, not hardcoded names.

**A. Every content type has its own plumbing.** Each of folders, locks,
scenes and devices has:

- its own "released to the case" table (`session_access`,
  `session_lock_access`, `session_floor_plan_access`, `session_device_access`),
- its own "given to one player" table (`player_access`, `player_lock_access`, …),
- its own "a slide releases this" table (`beat_folder_releases`,
  `beat_lock_releases`, `beat_plan_releases`, `beat_device_releases`),
- its own "a request releases this" table (`request_folder_releases`, …),
- its own branch in `advance_session`, `submit_request`, `restart_session`,
  `DeskScreen.loadDesk`, the `DeskItem` union, places and the bag.

So **adding one new kind of thing means about 6 new tables and edits to 6+
functions and screens.** This is the main reason a Story B with new tools
would need a redesign.

**B. Progression is a fixed list.** A slide fires on one of five triggers,
written as a `case` inside `advance_session`: `start`, `elapsed`, `ready`,
`lock_solved`, `accusation_revealed`. There is no way to say "when they ask
Reed about the gun" or "when they open the laptop" or "when they pick option
B". Interview rounds are extra columns on `sessions` and `storyline_beats`
(`interview_round`, `advances_interview_round`, `interview_picks_per_round`).
Places close with their own column (`closes_after_beat_id`).

**C. Scoring is one formula.** `leaderboard()` computes
`lock points + scenes × 5 + named right × 25 + adjustment`. The columns
(`locks_opened`, `scenes_found`, `named_right`) are in the return type and in
`LeaderboardRow`. A story without locks, or with points for something else,
cannot be scored.

**D. Switches are on/off only.** `features.ts` is a good start, but a tool
has no settings of its own. Its settings end up as columns on `storylines`
(`map_image_url`, `bag_size`). Adding a tool still means editing the desk,
the route list in `proxy.ts`, and the Control Room by hand.

**E. Interviews live inside folders.** `folders` carries
`interview_room_url`, `interview_figure_url`, `interview_intro`,
`interview_summary`, `is_suspect`. A character cannot exist without a
personnel file, and a file cannot exist without interview columns.

**F. The accusation assumes one culprit.** `storyline_solutions.culprit_folder_id`
— one name, one reason. No "how", no "why", no two culprits, no "no crime".

**G. Themes need code.** `Theme` is a TypeScript union of two strings. A new
look needs a CSS block, a type change, and probably a third desk. Words like
"The Agency" are written into `RequestDesk.tsx`, `requests/page.tsx` and
`features.ts`. Player cards carry `badge_no`, `station`, `rank` — Agency
flavour in the core player table.

**H. One manager role for everything.** `is_admin()` is global. There is no
draft vs published content: editing a story while a room plays it changes
their game at once. There is no "play as a test team" mode built in (the
`/preview/*` pages are hand-written fixtures with Falling Star text in them).

**I. Migrations are fragile.** 75 files, run by hand, order matters, the same
function defined in many files. A refactor of this size makes that much
riskier.

---

## 2. Target architecture

Three layers, as you asked.

```
┌───────────────────────────────────────────────────────────────┐
│  STORY  (data only — built in the Story Builder)              │
│  title, narrative, theme, which modules, their settings,      │
│  their content, rules, scoring                                │
└───────────────────────────────┬───────────────────────────────┘
                                │ uses
┌───────────────────────────────▼───────────────────────────────┐
│  MODULES  (code — one folder each, registered in one list)    │
│  slides · files · evidence · locks · interviews · requests ·  │
│  scenes · devices · map · bag · pinboard · accusation · ...   │
│  each: settings form, content editor, player screen,          │
│        events it sends, actions it accepts, scoring           │
└───────────────────────────────┬───────────────────────────────┘
                                │ built on
┌───────────────────────────────▼───────────────────────────────┐
│  CORE ENGINE                                                  │
│  auth · players · teams/sessions · story registry · items ·   │
│  access (release) · events · rules · flags · score ledger ·   │
│  themes · Control Room shell · realtime                       │
└───────────────────────────────────────────────────────────────┘
```

### 2.1 Core engine: five shared ideas

Everything a module needs from the engine comes down to five things.

**1. Items — one registry for "things in a story".**

```
story_items
  id           uuid  (same id as the module's own row)
  story_id     uuid
  module_id    text  ('locks', 'devices', 'files', ...)
  kind         text  ('lock', 'phone', 'person_file', ...)
  title        text
  place_id     uuid null
  carryable    boolean
  sort_order   int
```

Every lock, device, file, scene, character and future thing has one row here.
The module still owns its detailed table (`locks`, `devices`, …). Placement,
the bag, release, rules and scoring all point at `story_items.id`, so they are
written **once** instead of once per type.

**2. Access — one pair of release tables.**

```
session_item_access (session_id, item_id, granted_at, granted_by_rule)
player_item_access  (player_id,  item_id, granted_at)
```

These replace the 4 + 4 access tables. RLS on every module table becomes the
same check: `can_see_item(id)`.

**3. Events — what happened.**

Modules report events through one function:

```sql
emit_event(session_id, 'lock.solved', '{"item": "<lock id>"}')
```

They are logged in `session_events (session_id, type, payload, player_id, at)`.
Examples: `session.started`, `team.ready`, `time.elapsed`, `slide.shown`,
`item.opened`, `lock.solved`, `lock.failed`, `interview.asked`,
`request.answered`, `decision.made`, `accusation.filed`, `accusation.revealed`.
A new module can send new event types without touching the core.

**4. Rules — when this happens, if this is true, do that.**

```
story_rules
  id, story_id, name, sort_order
  on_event     text     'lock.solved'
  match        jsonb    {"item": "<lock id>"}
  conditions   jsonb    {"all": [{"flag": "found_gun", "is": true},
                                 {"minutes_since_start": {">=": 20}}]}
  actions      jsonb    [{"release": "<file id>"},
                         {"show_slide": "<slide id>"},
                         {"add_points": 10, "reason": "Opened the safe"}]
  once         boolean  true
```

Core actions: `release`, `revoke`, `show_slide`, `set_flag`, `add_points`,
`open_place`, `close_place`, `grant_attempts`, `emit` (send another event).
Modules may add their own actions (for example `interviews.next_round`).
State that is not an item goes in `session_flags (session_id, key, value)`.

All of this runs inside Postgres, in the same `security definer` style as now.
Players never see rules, so a rule can't give away what comes next.

This replaces: the `trigger_kind` case in `advance_session`, all
`beat_*_releases` and `request_*_releases` tables, `advances_interview_round`,
`closes_after_beat_id`, and the `advance_on_lock_solved` /
`advance_on_accusation_filed` hooks.

**5. Score ledger — points are rows, not a formula.**

```
session_points (session_id, points, category, reason, source_event, at)
```

`add_points` actions and module scoring write rows. `leaderboard()` sums them.
A story chooses which **categories** the standings show
(`"Locks"`, `"Scenes"`, `"Named right"`, or anything else). The manager's
manual adjustment becomes a row too.

The current lock formula (`lock_points`: 10 down to 5 by tries) becomes the
locks module's scoring setting, so Falling Star scores exactly as it does now.

### 2.2 Modules

A module is a folder in `src/modules/<id>/` that exports one definition:

```ts
export default defineModule({
  id: "locks",
  name: "Locks",
  description: "Keypads, dials and passwords the team has to crack.",
  dependsOn: [],

  // The module's settings for one story. Also draws the settings form.
  settings: {
    pointsFirstTry: field.number({ label: "Points on the first try", default: 10 }),
    pointsFloor:    field.number({ label: "Least points for an open lock", default: 5 }),
  },

  // The kinds of item it adds to a story.
  items: [{ kind: "lock", label: "Lock" }],

  // For the rules editor: what it reports, and what it can be told to do.
  events:  { "lock.solved": { item: "lock" }, "lock.failed": { item: "lock" } },
  actions: { grant_attempts: { item: "lock", count: "number" } },

  // Screens.
  manager: { Content: LockEditor },            // the editor tab in the Story Builder
  player:  { Tile: LockTile, Screen: LockScreen },   // desk tile and full page

  // Where a player reaches it.
  route: "lock",                                // → /play/lock/[id]
});
```

`src/modules/registry.ts` is the one list:

```ts
export const MODULES = [slides, files, evidence, locks, interviews,
                        requests, scenes, devices, map, bag, pinboard,
                        accusation, standings];
```

From that list the app works out, with no other edits:

- which modules the Story Builder offers,
- each module's settings form (drawn from `settings`, no hand-written form),
- each module's content tab,
- which buttons and tiles a player's desk shows,
- which routes need a case (replaces the list in `proxy.ts`),
- what the rules editor can pick from.

**No new dependency.** The `field.*` helpers are a small in-house schema
(text, long text, number, yes/no, choice, picture, item picker). It both
checks the settings and draws the form. Zod would also work, but it isn't
needed.

**Where a module keeps its content.** Two choices, per module:

| | Typed tables (as now) | Shared content store |
|---|---|---|
| What | The module has its own SQL tables and functions | Rows in `module_content (item_id, public jsonb)` + `module_secrets (item_id, secret jsonb)` |
| Good for | Big or searchable content, or answers that need special server logic: interviews (309 questions + matcher), devices, locks | Simple new modules: a timeline card, a decision, a cipher, a hidden clue, an audio clip |
| New module needs SQL? | Yes, one file in `supabase/modules/<id>.sql` | No |

I recommend **both**. Existing modules keep their tables. New simple
modules use the shared store, so most future modules need no SQL at all.
`module_secrets` has no player policy at all, the same rule as `locks.solution`
today.

**Player routes.** One dynamic route `/play/[module]/[id]` draws the
module's `Screen`. The current URLs (`/lock/[id]`, `/device/[id]` …) stay
and forward to it, so nothing bookmarked or linked breaks.

### 2.3 Story configuration

```
storylines            (kept, = stories)  + status: draft | testing | published
story_modules         story_id, module_id, enabled, settings jsonb
story_theme           story_id, preset, tokens jsonb, fonts, images, words jsonb, shell
story_characters      story_id, name, role, portrait, figure, bio
story_rules           (above)
story_scoring         story_id, categories jsonb, show_live boolean
```

- `story_modules` replaces `storylines.features`, `bag_size`, `map_image_url`
  (each moves into its module's settings).
- **Characters become core.** A personnel file, an interview, a suspect on the
  accusation form and a phone owner all point at one character. This undoes
  problem E.
- **The accusation becomes a module** with settings: which questions to ask
  (who / how / why / free text), the answer for each, points for each. Problem F.

### 2.4 Themes

A theme is data, built from a **preset** plus overrides:

| Part | Where | Example |
|---|---|---|
| Colours | `tokens` → set as CSS variables on `<html>` | `--th-accent: #7cf3c4` |
| Fonts | choice from a fixed list loaded by the app | "Courier Prime", "IBM Plex Mono", "Playfair" |
| Pictures | background, landing image, texture | uploaded to storage |
| Words | a word list | `org: "The Agency"`, `desk: "Terminal"`, `file: "Personnel file"`, `request_desk: "Request Desk"` |
| Shell | which desk layout | `paper-desk` (now `NoirDesk`), `terminal` (now `CyberDesk`) |

- `noir` and `cyber_cia` become the first two presets. Falling Star picks
  `cyber_cia` and looks the same as now.
- A new story can pick a preset and change colours, fonts, pictures and words
  in the Story Builder with no code.
- A truly new **layout** (say, a newspaper archive desk) is a new shell: code,
  registered like a module. Shells all take the same `DeskProps`, so they
  don't each load data. This is how the app avoids a copy per story.
- The ~20 `theme === "cyber_cia"` branches become either tokens or a shell
  choice.
- `badge_no`, `station`, `rank` stay on players for now, but the player card
  becomes a theme setting ("show a badge", the label words).

### 2.5 The Story Builder (Control Room)

The Control Room gets a story list with **CREATE STORY**. Inside a story:

| Step | Screen |
|---|---|
| 1 | **Overview** — title, blurb, cover, narrative |
| 2 | **Look** — preset, colours, fonts, pictures, words, shell, with a live sample |
| 3 | **Modules** — a card per registered module; switch on, open its settings |
| 4 | **Content** — one tab per switched-on module (today's editors move here) |
| 5 | **Characters** |
| 6 | **Rules** — "When … if … then …" rows, built from drop-downs fed by the modules' `events` and `actions` |
| 7 | **Scoring** — categories, module point settings |
| 8 | **Check** — warnings: a lock nothing releases, a slide that can never fire, a module switched on with no content |
| 9 | **Test play** — starts a private test team on this story, opens it as a player |
| 10 | **Publish** |

**CASES IN PLAY** (running rooms) stays as its own area, since it is about
live games, not authoring.

**Safety for live games.** Today an edit reaches a playing room at once.
Proposed: when a story has a running room, the builder shows a warning bar,
and rules and module settings are copied onto the session when it starts
(`sessions.rules_snapshot`), so a half-edited rule can't break a room mid-game.
Content edits (fixing a typo) still go live, which is what you want on the night.

### 2.6 Permissions

- `is_admin()` stays as the super-manager.
- Optional: `story_editors (story_id, user_id, role)` so a co-writer can edit
  one story and nothing else. Only worth it if someone else will write stories.
- Every story table gets the same RLS: players can read only what
  `can_see_item()` allows in their own session; editors can write only their
  stories.

### 2.7 Realtime

Today a desk listens on several per-type tables. After the change it listens
on three: `session_item_access`, `session_events`, `session_flags`. Fewer
channels per player, which helps a full hall. `scripts/loadtest.mjs` should
be rerun before an event.

---

## 3. Moving Falling Star across

The rule for every step: **Falling Star keeps working after each one.** Each
step is its own release and can wait between events.

| Phase | What happens | Player sees |
|---|---|---|
| **0. Safety net** | One clean baseline schema dumped from the live DB. A Docker script that builds it, loads `case-02-seed.sql`, plays a scripted night (slides, locks, interviews, requests, accusation) and saves what got released and the final standings. This "golden run" is compared after every later phase. Move to timestamped Supabase CLI migrations (`supabase/migrations/`) so order stops being a manual job. | Nothing |
| **1. Module registry, code only** | `src/modules/*` wrap today's screens and editors. `features.ts`, the Control Room tabs, desk buttons and `proxy.ts` read from the registry. No database change. | Nothing |
| **2. Items + unified access** | Create `story_items` and the two access tables. Backfill from every current table. Triggers keep them in step. Old release functions write both. Desk switches to the new tables. Old tables become views, then are removed later. | Nothing |
| **3. Events + rules** | Add `emit_event`, `session_events`, `session_flags`, `story_rules`. A script turns every slide trigger, `beat_*_releases`, `request_*_releases`, interview round and place closing into rules. `advance_session` calls the rule runner. Golden run must match. | Nothing |
| **4. Score ledger** | `session_points`. Locks module writes the same numbers `lock_points` gives. `leaderboard()` sums the ledger. Golden run standings must match to the point. | Nothing |
| **5. Characters + accusation module** | Backfill characters from person folders. Interview columns move off `folders` (kept as a view for old code). | Nothing |
| **6. Themes as data** | Presets for `noir` and `cyber_cia`. Words list replaces "The Agency" in code. Shells registered. | Nothing |
| **7. Story Builder** | Create story, look, modules, content, rules, scoring, check, test play, publish. | Managers see the new Control Room |
| **8. Prove it** | One new module on the shared content store (suggest **Decisions** or **Timeline**) and a short Story B that uses a different set of modules and a different look, built only in the builder. | A new story |

The seed script (`build-case-02-seed.py`) keeps working through phase 6,
because the old tables stay readable as views. After that it either writes
the new tables or is replaced by **export / import story** (a story as one
JSON file), which also gives you backups and copying a story.

---

## 4. Risks

| Risk | What could go wrong | What to do |
|---|---|---|
| Breaking a live night | A half-done migration on event day | Phase-by-phase; never migrate in the week of an event; golden run must match first |
| Hand-run SQL | Wrong order, old copies (has happened four times) | Phase 0 moves to CLI migrations, each tested in Docker |
| Rule loops | Rule A fires an event that fires rule A | `once` by default, a depth limit of ~5, log every run |
| Rules too clever to author | A manager can't work out why a slide didn't fire | Rules editor in plain words; the Check screen; a per-room "why" log from `session_events` |
| Secrets leak through the shared store | A secret put in `public` by mistake | Separate `module_secrets` table with no player policy; module settings mark secret fields |
| Weaker typing in jsonb | Bad data saved | The same `field.*` schema checks on save, plus Postgres check functions for core shapes |
| Speed | Rule runner on every event, ledger, polymorphic joins | Index rules by `(story_id, on_event)`; rules per story are in the low hundreds; ledger is faster than today's leaderboard subqueries; `story_items` indexed by `(story_id, module_id)` |
| Realtime load | New tables, new channels | Fewer channels than now; rerun load test |
| Scope | This is large | Phases 1–4 change nothing for players and can stop at any point; each is useful alone |
| Next.js 16 changes | Dynamic module routes, `proxy.ts` | Read `node_modules/next/dist/docs` before phase 1, as `AGENTS.md` says |

---

## 5. Decisions for you

1. **Module content:** keep typed tables for existing modules and use the
   shared store for new ones (recommended), or move everything to the shared
   store?
2. **Live editing:** snapshot rules and settings when a room starts
   (recommended), or keep everything live as now?
3. **Other editors:** will anyone else write stories? If not, skip
   `story_editors`.
4. **Migrations:** move to Supabase CLI migrations in phase 0 (recommended)?
5. **Proof story:** which new module first — Decisions, Timeline, Cipher, or
   another?
6. **Start:** phase 0 and 1 first? They change nothing for players.
