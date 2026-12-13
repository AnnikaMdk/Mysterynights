# Phases 0 and 1 — implementation plan

> **Done. Kept because code comments point here.** For what is true today, read [../STATUS.md](../STATUS.md).

Follows `01-engine-proposal.md` and the decisions taken on it.

**Phase 0** builds the safety net. **Phase 1** introduces the module registry
in code only. Neither changes anything a player sees, and neither changes the
production database schema.

Nothing in phases 2–6 starts until both are implemented, tested and reviewed.

---

## 0. What these two phases deliberately do not do

So the scope is not argued about later:

- No new tables in production. Phase 0 writes a baseline and a test harness;
  phase 1 is TypeScript only.
- No change to any player screen, URL, or piece of copy.
- No change to `case-02-seed.sql` or `build-case-02-seed.py`.
- No Story Builder, no rules engine, no score ledger, no revisions, no author
  roles. Those are phases 2 and later. Phase 1 only reserves the shape they
  will plug into.
- No new runtime dependencies. The harness uses Docker and `psql`, which are
  already on the machine; the app gains nothing.

---

## 1. Phase 0 — the safety net

### 1.1 Why it is first

Every later phase rewrites release, progression or scoring. The only way to
know a rewrite preserved behaviour is to have something that plays a whole
night and reports exactly what happened. That is the golden run.

Secondary, and nearly as important: the migration order stops being a thing
somebody has to remember. There are **72 hand-run `.sql` files** in
`supabase/`. In one afternoon this month a migration was written twice into a
number another session had already used. Numbering by hand does not survive
more than one person working.

### 1.2 Database changes

**In production: none.** Phase 0 only reads the live database once, to dump a
baseline.

**In the repository:**

| Path | What it is |
|---|---|
| `supabase/migrations/00000000000000_baseline.sql` | One schema-only dump of the live database, as it stands after schema-v72. The starting point for every fresh build. |
| `supabase/migrations/` | Timestamped migrations from here on, Supabase CLI naming. |
| `supabase/legacy/schema-v*.sql` | Every existing file, **copied, not moved**. They are the history and several are still referenced in commit messages and docs. |
| `supabase/seed/case-02-seed.sql` | Unchanged content; the CLI expects a seed path. A symlink or a copy, decided when the CLI is wired. |

The dump is schema-only — no rows, no auth users. It is read by you, on your
machine, because Supabase is not reachable from mine:

```bash
supabase db dump --db-url "$SUPABASE_DB_URL" --schema public -f supabase/migrations/00000000000000_baseline.sql
```

Before it is committed I read it once, in full, and check two things: that no
row data came with it, and that no secret or connection string is embedded.

### 1.3 The Docker harness

New folder, `scripts/db/`:

| File | What it does |
|---|---|
| `compose.yml` | One Postgres 15 service, matching the version Supabase runs, on a non-standard port so it cannot be confused with anything else. |
| `stubs.sql` | A test-only `auth` schema: `auth.users`, `auth.uid()` reading a session variable, and the `anon`/`authenticated` roles. **Never shipped.** Lives under `scripts/`, not `supabase/`, so it cannot be mistaken for a migration. |
| `reset.mjs` | Tears the database down, applies `stubs.sql`, then every file in `supabase/migrations/` in name order, then the seed. Exits non-zero on the first error. |
| `golden-run.mjs` | Plays a scripted night (below) and writes `golden/latest.json`. |
| `golden/expected.json` | The agreed result, committed. |
| `compare.mjs` | Diffs `latest.json` against `expected.json` and prints the first difference in plain words. |

Scripts added to `package.json`:

```
db:reset    — rebuild the test database from migrations + seed
db:golden   — reset, play the night, compare against expected
db:accept   — copy latest.json over expected.json (only on a deliberate change)
```

`auth.uid()` is faked by `set_config('request.jwt.claim.sub', …)`, which is how
the functions already resolve a player. Every call in the golden run runs as a
specific player, through `set role authenticated`, so RLS is exercised rather
than bypassed.

### 1.4 What the golden run plays

One room, two players, Falling Star, start to settled. In order:

1. Register two players, open a case, join by code, both READY.
2. Walk the whole slide deck; record every slide that lands and when.
3. Solve lock 1 correctly on the first try; record the slides it fires.
4. Fail lock 2 to exhaustion on both players, then open it with the analyst
   (`lock_salvage` / `submit_salvage`), confirming it marks `passed`.
5. Open the phone, fail twice, read the late hint, open it.
6. Request a file. Request an interview. Ask three questions, one typed loosely
   so the matcher is exercised, one that nobody wrote an answer for.
7. Request a second interview in the same arc and confirm the refusal is not
   logged.
8. Turn the arc, confirm the first person is closed and shows their summary.
9. Find one scene hotspot, wrong first, right second.
10. File the accusation, settle it.
11. Read the standings.

**What is recorded:** every item released and in what order, every slide fired,
every lock's tries and final state, every interview pick and round, every
request and its answer, the accusation outcome, and the final score broken
down per line. Timestamps are recorded as *order*, never as clock values, or
the comparison will fail on speed.

### 1.5 The leak test

Runs as part of `db:golden`, as a plain `authenticated` player with no admin
row:

- `select` every column of `locks`, `devices`, `floor_plan_hotspots`,
  `storyline_requests`, `interview_questions`, `storyline_solutions` and assert
  that no solution, password, correct-answer or culprit column comes back.
- Assert the same through every view that exists.
- Assert `request_menu()` returns no `response` text for anything unasked.

This is written now, before anything is refactored, because phase 2 turns
several of these tables into views and a view runs with its owner's rights
unless it is declared `security_invoker = true`.

### 1.6 Files affected in phase 0

| File | Change |
|---|---|
| `package.json` | Three scripts. No dependencies. |
| `scripts/db/*` | New. |
| `supabase/migrations/00000000000000_baseline.sql` | New, from the dump. |
| `supabase/legacy/*` | Copy of the 72 existing files. |
| `.gitignore` | Ignore `scripts/db/golden/latest.json` and any dump written by hand. |
| `docs/architecture/03-database-workflow.md` | New: how to write a migration, how to run it in Docker, how to apply it to production, and the rule below. |
| `AGENTS.md` | One paragraph: migrations are CLI-timestamped; never hand-number; one session owns `supabase/` at a time. |

### 1.7 Test cases — phase 0

| # | Test | Passes when |
|---|---|---|
| 0.1 | `npm run db:reset` on an empty Docker volume | Exits 0. Every migration applies in order. |
| 0.2 | `npm run db:reset` twice in a row | Second run identical to the first. |
| 0.3 | `npm run db:golden` | Exits 0, writes `latest.json`, matches `expected.json`. |
| 0.4 | Golden run twice without a reset between | Same result both times, or the run is not deterministic and is fixed before phase 1. |
| 0.5 | Deliberately break a rule — e.g. change a lock's points by hand — and run | `compare.mjs` fails and names the line that changed. |
| 0.6 | Leak test | No answer column reachable as a player. |
| 0.7 | Baseline + migrations vs production | `supabase db diff` against production reports no difference. |
| 0.8 | Timing | Full `db:golden` under two minutes on this machine. |

### 1.8 Acceptance criteria — phase 0

- `npm run db:golden` passes from a cold start, twice, and fails loudly when a
  behaviour changes (0.5 proves it can fail).
- The baseline plus the migrations folder reproduces production exactly (0.7).
- The production database has not been touched.
- No application file has changed.
- The workflow document explains, in plain steps, how to add a migration.

### 1.9 Rollback — phase 0

Nothing to roll back in production, because nothing was applied there. In the
repository, `git revert` the phase-0 commits; the old `supabase/schema-v*.sql`
files were copied rather than moved, so they are still exactly where every
existing instruction expects them.

---

## 2. Phase 1 — the module registry, code only

### 2.1 What it is

Every tool becomes a folder under `src/modules/`, and one typed registry lists
them. Today the same knowledge is spread across `src/lib/features.ts`, the
`TABS` array in `ManagerShell.tsx`, the `PROTECTED` and `NEEDS_CASE` arrays in
`proxy.ts`, and the desk components. Phase 1 makes the manifest the single
place, and the four lists read from it.

No database change. No new tables, no new columns, no migration.

### 2.2 The manifest

`src/modules/types.ts`:

```ts
export type ModuleManifest = {
  id: ModuleId;                 // 'locks', 'interviews', …
  version: string;              // semver; a published revision will pin this
  name: string;                 // what the Control Room shows
  help: string;                 // one sentence, the manager's language
  defaultOn: boolean;           // today's value from features.ts

  routes: { path: string; needsCase: boolean }[];
  managerTab?: { label: string; hint: string };
  dependsOn?: ModuleId[];

  /** Declared now, inert until phase 3. */
  emits?: EventType[];
  accepts?: ActionType[];
  /** Declared now, inert until phase 4. */
  scoring?: { key: string; label: string }[];
  /** Declared now, inert until the Story Builder. */
  settings?: SettingsSchema;
};
```

`version` is in from the start because a published revision has to pin the
module versions it was authored against. Adding it later means re-publishing
every story.

`emits`, `accepts`, `scoring` and `settings` are declared and **not read by
anything** in phase 1. They exist so that phase 3 and phase 4 are additive
rather than another sweep through every module.

### 2.3 Folder shape

```
src/modules/
  types.ts        the manifest type, the module-id union, the registry type
  registry.ts     the list, plus checks that run on import
  locks/
    module.ts     the manifest — data only, no React import
    manager.tsx   re-exports LockEditor for now
    player.tsx    re-exports LockCase for now
    index.ts
  interviews/ …
  requests/ …
  files/ …
  evidence/ …
  devices/ …
  scenes/ …
  map/ …
  bag/ …
  pinboard/ …
  slides/ …
  accusation/ …
  standings/ …
```

**Phase 1 moves no component code.** Each `manager.tsx` and `player.tsx` is a
re-export of the file that exists today. The files move in later phases, one
module per commit, so a mistake is one `git revert` of one module.

`module.ts` holds data only and imports nothing from React, because `proxy.ts`
runs in the edge runtime and will import the registry.

### 2.4 What starts reading the registry

| File | Before | After |
|---|---|---|
| `src/lib/features.ts` | The list of tools and their defaults | Derives `FEATURES` from the registry. Keeps the same exported names and types, so `caseSettings.ts` and every caller are untouched. |
| `src/components/admin/ManagerShell.tsx` | `TABS` written by hand | Built from manifests that declare a `managerTab`. |
| `src/proxy.ts` | `PROTECTED`, `NEEDS_CASE` by hand | Built from manifest `routes`. **The `matcher` export stays a literal** — Next requires it to be statically analysable — with a test that it covers every registered route. |
| `src/components/desk/CyberDesk.tsx` and the desk tiles | Buttons gated by `on("map")` and similar | Same gate, key taken from the registry. |

### 2.5 Risks specific to phase 1

| Risk | Mitigation |
|---|---|
| `proxy.ts` runs on the edge; importing the registry pulls in React or Node code | `module.ts` is data only. A test asserts the registry's import graph is clean. |
| Next 16 may require `matcher` to be a literal | It stays a literal. A test compares it against the registry and fails if a route is missing. |
| A module id typed wrong somewhere | `ModuleId` is a union derived from the registry, so a wrong id is a compile error. |
| Two modules claiming the same route or tab | `registry.ts` throws on import if ids, routes or tabs collide. |
| Divergence from `features.ts` defaults | The defaults are copied across verbatim, and a test asserts every current `FeatureKey` still exists with the same default. |

### 2.6 Test cases — phase 1

There is no JavaScript test runner in this project today. I would add
`node --test`, which ships with Node 22 and needs no dependency, running
against the build output. If you would rather not have a test runner at all,
the same checks can live as assertions inside `registry.ts` plus the manual
list below — say which you prefer.

| # | Test | Passes when |
|---|---|---|
| 1.1 | `npx tsc --noEmit` | Clean. |
| 1.2 | `npm run build` | Clean, and the route list printed by the build is unchanged from before phase 1. |
| 1.3 | Registry self-check | Duplicate id, duplicate route or duplicate tab throws on import. |
| 1.4 | Defaults unchanged | Every key in today's `FEATURES` exists with the same `default`. |
| 1.5 | Matcher coverage | Every registered route is matched by `proxy.ts`'s literal matcher. |
| 1.6 | Import cleanliness | The registry and every `module.ts` import nothing from React or `next/*`. |
| 1.7 | `npm run db:golden` | Still passes. The database did not change, so any failure means phase 1 touched something it should not have. |
| 1.8 | Manual click-through | Every player route and every Control Room tab opens, signed in as manager and as a player. Checklist committed with the phase. |

### 2.7 Acceptance criteria — phase 1

- Adding a tool means adding one folder and one line in `registry.ts`. Nothing
  in `proxy.ts`, `ManagerShell.tsx` or `features.ts` is edited by hand.
- The build output and every route behave exactly as before.
- The golden run still matches.
- `ModuleId` is a real union: a typo is a compile error, not a runtime one.
- No component has moved yet, so every existing import still resolves.

### 2.8 Rollback — phase 1

Code only, so `git revert` is the whole story. Three things keep that cheap:

- One commit per module folder, plus one commit per consumer switched over
  (`features.ts`, `ManagerShell.tsx`, `proxy.ts`, the desk).
- Components are re-exported, not moved, so reverting the registry cannot
  orphan a screen.
- The branch is merged only after 1.1–1.8 pass together.

If something is found after deployment, the previous deployment on Vercel is
promoted back — phase 1 has no database side, so there is nothing to undo
underneath it.

---

## 3. Sequencing and ownership

1. Phase 0 is written and run here, except the production dump, which you run.
2. I show you `expected.json` and the scripted night before it is committed, so
   you can say whether what it checks is what matters.
3. Phase 1 goes up as one branch, reviewed, then merged.
4. Neither phase is deployed in the week before an event.

**One rule while this runs:** one session owns `supabase/` at a time. Two of
the 72 files were overwritten this month because two sessions picked the same
number. CLI timestamps make collisions unlikely rather than impossible.

---

## 4. What I need from you before starting

1. The schema dump (§1.2), or production credentials being reachable from this
   machine — they are not today.
2. A yes or no on `node --test` for phase 1 (§2.6).
3. Confirmation that the scripted night in §1.4 covers what you would check by
   hand. Anything missing from that list is behaviour the later phases could
   break silently.

---

## 5. Stories already named for later

Recorded 31 October 2026, so the engine is not built against detective fiction
alone: **Indian**, **Indian mythological**, and **pure fantasy where players
may have powers**. Earlier in the same conversation: murder mystery,
historical, cybercrime, supernatural.

Two of these push on the design, and both are cheap to allow for now and
expensive to retrofit.

**Powers are gameplay, not a skin.** A power is held, spent, and sometimes
recharged, and having it changes what other modules permit — a lock that only
opens for somebody who can read minds, a scene only enterable once. That
needs three things the plan already has, and one it does not:

- the rules engine (`when / if / then`) — phase 3;
- flags, to hold "has the sight" — phase 3;
- the score ledger, if using a power costs or earns — phase 4;
- **per-player state.** Everything in the engine today is per room. A power
  belongs to one player. `session_flags` should therefore take an optional
  `player_id` from the start, rather than being widened later.

**An Indian or mythological story needs the theme layer to carry fonts and
words.** A theme preset in phase 6 is not only colours:

- a typeface per story, loaded on demand, including Devanagari or Kannada,
  which the current two themes never required;
- the vocabulary list replacing "The Agency", "Director", "Operative" rather
  than restyling them — already planned, and now it has a second reason;
- room for right-to-left or vertical layouts to be *refused* cleanly rather
  than half-supported.

Neither changes phases 0 or 1. They are written here so phase 3 adds
`player_id` to flags on the first pass, and phase 6 treats fonts as part of a
theme rather than something in `layout.tsx`.
