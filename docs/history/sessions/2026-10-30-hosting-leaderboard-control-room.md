# Session summary — hosting, the leaderboard, and the Control Room

Covers one working session ending 30 October 2026. Other sessions were editing
the same repo at the same time, so this only covers what was done here.

---

## 1. The hosting question

The session opened with: is there a free alternative to Supabase with more
storage and RAM?

**Answer: no, and it was the wrong question.** Measured against the real app:

| | Free limit | Actual need |
|---|---|---|
| Realtime connections | 200 | ~60 |
| Database | 500 MB | ~3 MB |
| File storage | 1 GB | ~0 — images are served by Vercel |
| Egress | 5 GB/mo | ~1.2 GB |
| Realtime messages | 2M/mo | tens of thousands |

The 453 MB sitting in `public/` is screen recordings and video zips, already
gitignored. Only 19 MB actually deploys.

### Two corrections made during this discussion

1. **The realtime number was wrong at first.** Channels were counted instead of
   connections. `supabase-js` multiplexes every channel over one WebSocket —
   the code says so at `src/lib/supabase/client.ts:23`. So it is 60
   connections, not 240, and Supabase Pro was never needed.
2. **DigitalOcean is not in the GitHub Student Pack.** Azure ($100, no credit
   card) is the cloud credit that is actually there.

### Options assessed and rejected

- **MongoDB** — no row-level security. Every policy would move into TypeScript,
  the one layer that cannot be trusted here, since the browser holds the anon
  key and queries tables directly. Atlas free is 512 MB, so it is not even more
  space. The $50 credit is worth claiming for the certification, not for this.
- **LocalStack** — an AWS emulator for a laptop. Nothing in this stack is AWS,
  and it cannot serve 60 students.
- **Self-hosting Supabase** — genuinely viable. Supabase is Postgres plus
  PostgREST, GoTrue, Realtime, Storage, Kong and Studio, all open source, all
  runnable with `docker compose`. Only two env vars would change. But it means
  owning backups, TLS, uptime and the OS, and Oracle's free ARM capacity is
  usually exhausted. Worth doing **after** the event, on the Azure credit.
- **Supabase Pro, $25/mo** — would work, unnecessary given the numbers above.

### Worth claiming from the student pack

**Sentry** (catch errors live during the event), **LambdaTest** (test the
browsers students will actually bring), and a free domain from Name.com,
`.tech` or Namecheap if a nicer URL than `mysterynights.vercel.app` is wanted.
A domain is only strictly required if self-hosting, because a page served over
HTTPS cannot talk to a plain-HTTP backend.

### What was promised and not delivered

A load-test script — 60 clients hammering `leaderboard()` and the realtime
channels at event intensity, reporting p50/p95 latency. The scope changed
before it was written.

**No guarantee was given that the app holds 60 players**, and none should be
assumed. Capacity is demonstrably fine; what is unknown is whether
`leaderboard()` degrades under sustained load (see below).

---

## 2. A performance risk worth knowing about

`leaderboard()` at `supabase/schema-v18.sql:123` is an expensive query — a CTE
chain doing `count(distinct ...)` across progress tables for every room. Every
open scoreboard runs it **every 12 seconds** (`src/app/scoreboard/page.tsx`).

With 30 rooms and 30 scoreboards open, that is a heavy aggregate firing about
2.5 times a second, continuously, for three hours, on the smallest Postgres
instance Supabase sells (0.5 GB RAM, shared CPU).

Whether that is fine or browns out at hour two is **not known**. It is
measurable, and it was not measured.

Mitigations if it turns out slow: cache the result, or restrict the scoreboard
poll to the manager's screen.

Worth noting the scoreboard already **polls rather than subscribes**, which is
good — it was a deliberate choice documented in its own file header, and it
keeps the one 60-way fan-out off realtime entirely.

---

## 3. Leaderboard fix — `supabase/schema-v31.sql`

**The bug:** every room on the standings showed the case name. All 30 rows read
"OPERATION: FALLING STAR".

**The cause:** `src/app/storylines/page.tsx:57` creates every session with
`p_name: storyline.title`.

**Why no existing field worked:** `players.station` looks like a room number on
the badge, but `mint_station()` at `supabase/schema-v4.sql:32` generates
`'PRECINCT ' || random 02–24` — per player, at signup. Two students at the same
desk get different values. `badge_no` is the same.

**The fix:** the room is identified by its **join code** (e.g. `PEEXYK`), which
is unique by construction, generated before anyone sits down, printed on the
leader's screen, and already typed by the partner to get in.

`leaderboard()` now returns `join_code` as `room`. No TypeScript changed —
`LeaderboardRow.room` was already `string`. `sessions.name` was left alone,
because the Control Room uses it as the case label beside the code it already
prints at `SessionsPanel.tsx:904`.

### Open security issue this introduces

The standings are visible to everyone on the case, so **every player can now
read every room's join code**. `join_session()` in `schema-v17.sql` admits
anyone holding a code into any session that is not `closed`, and there is no cap
on members.

A student could leave their own room, read a code off the standings, and join
another team — landing on that team's board with their pins and progress. It
costs them their own case to do it, in a supervised hall, so it is not free, but
it is open and it was not open before.

**The fix is a member cap in `join_session()`.** Offered, not yet built.

---

## 4. Control Room changes

Three gaps raised, three addressed.

### Points in ones

Was ±5 only. `adjust_score` already accepted any integer, so this was UI only.
Now `−2 −1 +1 +2`, each still asking what it is for — the reason is the only
record of why a total moved.

### Extra tries

`grant_lock_attempts` already existed but was hardcoded to 3. It now asks how
many, defaulting to 3, and rejects anything that is not a whole number of at
least one. Found by expanding a room, then under each player, beside the lock.

### The accusation, in bulk — `supabase/schema-v32.sql`

Status already moved in bulk; the accusation did not, so ending the morning
meant 30 presses of ASK THE ROOM, 30 of CALL IT IN and 30 of SETTLE.

Two new functions mirroring `set_all_case_status`:

- `set_all_accusation_stage('open' | 'revealed')` → integer
- `settle_all_cases()` → integer

Both are forward-only and one step at a time; going backwards stays a per-room
decision, because doing it across the hall would un-score every room at once.
Rooms with status `closed` are skipped. `settle_all_cases()` marks each room
against **its own** storyline solution, so a hall running two cases settles each
correctly, and an answer typed rather than picked stays unmarked.

A second dashed strip in the Control Room shows
`12 not asked · 8 writing · 4 on the table · 6 settled` with **ASK EVERY ROOM**,
**CALL IN EVERY ROOM** and **SETTLE EVERY ROOM**. Each button only moves rooms
at the stage before it, so the count in the confirmation note is what actually
moved.

`tsc`, `eslint` and `next build` all pass.

---

## 5. Two process notes

**A file was overwritten by accident.** `schema-v27.sql` ("Give the phone a
notes app") was clobbered by writing a new migration at that number, because a
directory listing from the start of the session had gone stale — v27 to v30 had
been added since. It was restored with `git checkout` and the new work became
v31. **Check the current state of the tree before writing a numbered file**,
especially when other sessions are editing the same repo.

**Heredocs in this environment mangle backslash escapes.** A `"\n\n"` in a
quoted heredoc arrived as two real newlines and broke the build. Build escapes
with `chr(92)` in Python, or use the file-writing tool.

---

## 6. Still open

- [ ] **Run `schema-v31.sql` and `schema-v32.sql`** in the Supabase SQL editor.
- [ ] **Test v32 against real Postgres.** Docker Desktop was not running, so
      this never happened. The harness is written and sitting in the session
      scratchpad.
- [ ] **The end-to-end rehearsal.** Nobody has run the game start to finish:
      sign up → badge → waiting room → READY → START → slides → lock → evidence
      → standings → HOLD → CARRY ON. This is the largest untested risk.
- [ ] **Member cap in `join_session()`** — closes the join-code issue in §3.
- [ ] **Decide the mini-game.** "Give them extra tries or a mini game" is still
      undefined. Three candidates were offered: a manager-triggered alternative
      that opens the same door, a hint that costs points automatically, or
      simply skipping the lock for that room.
- [ ] **Measure `leaderboard()` under load** — see §2.
- [ ] **Convert `public/interview/` to WebP.** About 20 MB of PNGs. The
      approach plates went 48 MB to 0.4 MB the same way.
- [ ] **Back up before the event.** `pg_dump` the night before — the free tier
      takes no backups, and an idle project pauses after 7 days.
