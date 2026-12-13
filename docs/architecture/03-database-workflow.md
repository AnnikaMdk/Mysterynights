# The database workflow

How to change the database without breaking a live night. Written with
phase 0, 31 October 2026. Updated 13 December 2026.

---

## 1. The test database

A throwaway Postgres. It never touches Supabase.

| Command | What it does | Time |
|---|---|---|
| `npm run db:reset` | Builds the test database from nothing: Supabase stubs, every migration, the Falling Star seed. | ~25 s |
| `npm run db:golden` | Reset, play the scripted night on the old engine and on the rules engine, run the leak test, the parity check and the rules test, compare each night with the expected result. | ~3 min |
| `npm run db:bundle` | Writes `supabase/new-database/`: the whole database and the stories in a few files, for a **new** Supabase project. With `node scripts/db/bundle.mjs --test` it also runs them on the test database and checks every story. | ~30 s |
| `npm run db:accept` | Makes the last run the new expected result. Only after a change **on purpose**. | instant |

**With Docker:** Docker Desktop must be running. It uses Postgres 15.

**Without Docker:** set `MN_PG_BIN` to the `bin` folder of a PostgreSQL on
this computer. The scripts start their own server in the temp folder, on port
54329, and leave the installed one alone. On Annika's computer (no Docker
since December 2026) that is:

```powershell
$env:MN_PG_BIN = "D:/Program Files/Postgresql/bin"
```

That one is PostgreSQL 18, so it is newer than Supabase's. The results match,
but check that new SQL doesn't use anything newer than Postgres 15.

### The files

| File | What it is |
|---|---|
| `scripts/db/compose.yml` | The container, `mn-testdb`, on port 54329. |
| `scripts/db/stubs.sql` | Test-only copies of the Supabase parts the SQL needs: `auth.users`, `auth.uid()`, storage, the realtime publication, the `anon` / `authenticated` roles. |
| `scripts/db/lib.mjs` | Starts the test database, with or without Docker, and runs SQL on it. |
| `scripts/db/bundle.mjs` | Makes the files for a new Supabase project. |
| `scripts/db/golden-run.mjs` | The scripted night. |
| `scripts/db/leak-test.mjs` | Checks a player cannot read any answer. |
| `scripts/db/parity.mjs` | Checks the item tables from schema-v65 say exactly what the old access tables say. |
| `scripts/db/rules-test.mjs` | The rules engine where the night cannot reach: a loop, code in a rule, a player's own flag, the log. |
| `scripts/db/points-test.mjs` | The points ledger: it agrees with the old sum for every room, pays nothing twice, and follows a story's own numbers. |
| `scripts/db/accusation-test.mjs` | Characters match their files; a case with several right answers, or none, settles as it should. |
| `scripts/db/themes-test.mjs` | Looks as data: a look reaches the players of its case, and a look that tries to carry code or a strange font is refused. |
| `scripts/db/builder-test.mjs` | The story checker finds each kind of problem in a broken story; test rooms stay out of the standings. |
| `scripts/db/timeline-test.mjs` | The timeline module played through: handed out by a rule, wrong and right orders, its points, its events, a restart. |
| `scripts/db/interviews-test.mjs` | Interview answers that wait, win, and hand things over (schema-v76). |
| `scripts/db/compare.mjs` | Says where this run differs from the expected one. |
| `scripts/db/golden/expected.json` | The agreed result. Committed. |
| `scripts/db/golden/latest.json` | The last run. Not committed. |

### What the scripted night plays

One room, a manager and two players (Alice, Ben). Everything runs as a
signed-in user, so the policies are tested and not skipped.

1. The manager opens the room. Both players join and press READY.
2. The trace, right on the first try.
3. The door: both players spend all 10 tries. The analyst is checked three
   times: with one player out, with both out while the manager is seated, and
   after the manager opens the next room.
4. The phone at the second try. The laptop: three wrong, the late hint
   appears, then the right password.
5. Requests: Cole's file, his suspension, then the console logs. The logs are
   asked for too early first, and refused.
6. Interview with Cole: one exact question, one loose, one nobody wrote.
7. More interviews until the arc runs out. The refusal is not logged.
8. The cabin, then the cuttings (one wrong guess). The arc turns.
9. Everyone interviewed is now closed, with their summary.
10. Accusations: Alice names Carter, Ben names Reed. Revealed, settled.
11. The standings.
12. A third room, played by Dan. The manager turns the bag on, makes one file
    carryable, puts the door in "The house" on the map, and adds a test scene
    there (Falling Star has none of its own). Dan reads the map, puts the
    file in the bag, fails to put the door in it, and searches the scene:
    wrong spot, then right.
13. The manager restarts Dan's room. A player trying it first is refused.

Steps 12 and 13 use their own room, so the golden room stays as the night
left it, for the leak test.

It records what arrived after each step, every lock's tries, the devices,
interview picks, requests, verdicts and the score. It records order, never
clock times, so two runs give the same file.

Since schema-v68 the night is played twice, once on each engine
(`--engine=v1` and `--engine=rules`). Both must give the same file.

**Not covered:**
- The pinboard.
- Supabase's own rule that a `DELETE` needs a `WHERE` (see schema-v75).
- Slides that fire after a set time (`elapsed`). The run does not wait, so
  it cannot reach them. That is a blind spot, not a bug.

### The leak test

Runs as two players: Alice (whose room has everything and is settled) and
Cara (who joins a fresh room). For every column holding an answer, password,
reward or culprit, it counts what each of them can read. Any count above
zero fails, unless the leak is on the known list (§4, problem 3).

---

## 2. Changing the database

**Until the baseline exists** (see §3), the old way still applies: add the
next `supabase/schema-vNN.sql`. Before writing one:

1. Check the highest number in `supabase/`. Two numbers were used twice
   already.
2. Make it self-contained (`if not exists`, `create or replace`).
3. Run `npm run db:golden`. It must say **matches**, or the difference must
   be the change you meant.
4. If it was meant: read `latest.json`, then `npm run db:accept`, and commit
   `expected.json` with the migration.
5. Only then run it in the Supabase SQL editor.

**After the baseline exists:**

1. `npx supabase migration new <what-it-does>` makes
   `supabase/migrations/<timestamp>_<what-it-does>.sql`. No hand numbers.
2. Same steps 2–5 as above. `db:reset` picks up the new file by itself.

**One session works in `supabase/` at a time.**

---

## 3. Still to do: the baseline (needs you)

The test database is built today by replaying the 82 old files in order.
That passes, but it is not proof that it matches production. Production may
have had a file run twice, out of order, or not at all.

**What you run, on your machine** (needs Docker running):

```bash
npx supabase db dump --db-url "<your Supabase connection string>" --schema public -f supabase/migrations/00000000000000_baseline.sql
```

The connection string is in Supabase → Project Settings → Database →
Connection string (URI). Do not paste it into chat or a file.

Then I:

1. Read the dump in full. I check it has no rows and no secrets.
2. Copy the old `schema-v*.sql` files to `supabase/legacy/`, as the plan says.
   I have not done this yet. Until the baseline lands, the old files are
   still the live way to change the database, and two copies could drift.
3. Run `db:golden` on the baseline, and compare it with the legacy build
   (`node scripts/db/reset.mjs --legacy`). Any difference is a place where
   production and the repo disagree. That is test 0.7.

---

## 4. Problems phase 0 found

Problems 2, 3 and 5 are fixed. Problem 1 waits for the baseline, and 4 is
Annika's call.

**1. Two migrations were overwritten.**
`schema-v53.sql` (the analyst: `lock_salvage`, `submit_salvage`) was
replaced by a different v53 in commit `69c483b`. Your uncommitted
`schema-v32.sql` replaces the committed v32 (closing `pick_interview`). The
app still calls the analyst functions. I restored both lost files from git as
`supabase/schema-v53-analyst.sql` and `supabase/schema-v32-original.sql`, so
the test build has them. The baseline dump will show whether production has
them.

**2. The seed could not load into an empty database. Fixed 13 December
2026:** the builder now writes each request after the one it needs, and the
test database has no workaround any more. What was wrong:
`case-02-seed.sql` inserts request 4 before request 11, and request 5 before
request 12, but each needs the other to exist first. Your live database never
notices, because the rows are already there from earlier runs. A new Supabase
project, or a restore, would fail.

**3. A player could read device passwords. Fixed in `schema-v63.sql`.**
The `devices_read` policy gave a player the whole `devices` row once a
device landed on the desk: `password`, `failure_text` and `late_hint`. One
line in the browser console returned the phone code and the laptop password.
Now only the manager can read `devices`. Players see devices only through
`devices_public`, which carries the release rule itself, the way
`locks_public` does. Rerunning v62 puts the leak back, so rerun v63 after it.

**4. The manager sits in the last room they open.**
`start_session()` seats whoever opens the room. On the night only the
manager can open Falling Star rooms (it is unpublished), so the manager is
counted as a player in the last room they opened. In that room:
- the analyst never appears, because the manager has not spent their tries;
- "everyone pressed READY" also waits for the manager.

The golden run shows the first. The second comes from the same player count
in `advance_session()`. Opening the next room moves the manager out, so
only the last room each night is affected. Possible fixes: do not seat a
manager when they open a room, or leave admins out of these counts.

**5. Restarting a room leaves its bag full. Fixed in `schema-v65.sql`.**
Found 2 November 2026 by step 13. `restart_session()` clears every other
thing a room has, but the bag came later (v62) and was never added to it.
After a restart, the team still has what they carried, before any of it has
been released to them again. The fix is one line in `restart_session()`:
`delete from public.session_bag where session_id = p_session_id;`, now in
v65.
