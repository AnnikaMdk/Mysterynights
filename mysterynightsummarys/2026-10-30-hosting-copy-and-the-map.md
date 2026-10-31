# Session summary — 30 October 2026

Hosting and capacity, one real bug fixed, the landing copy rewritten, the story
bible corrected, and the start of the in-game map.

---

## 1. Can the app hold 64 players?

**Decision: stay on the Supabase free tier. Do not migrate, do not pay.**

The free tier was measured against what the app actually uses:

| Free tier limit | What this app needs |
| --- | --- |
| 500 MB database | ~3 MB — the whole case-02 seed is a 120 KB file |
| 1 GB file storage | Near zero — images are served from `public/` by Vercel |
| 5 GB egress / month | ~1.2 GB for the event |
| 50,000 monthly users | 64 |
| 200 concurrent realtime connections | ~64 |

### A correction that changed the answer

At first the realtime figure looked like ~180 of 200, which was alarming. That
was wrong. It counted **channels**, and Supabase counts **connections** —
`supabase-js` multiplexes every channel over one socket per browser, which
`src/lib/supabase/client.ts` says in its own comment. The real number is one
connection per player, so about 64 of 200.

The scoreboard also polls on a timer rather than subscribing, so the one screen
with 64-way fan-out never touches realtime at all.

### Options considered and rejected

- **Supabase Pro, $25/month.** Would raise realtime to 500 and remove idle
  pausing. Not needed once the connection count was correct.
- **MongoDB.** No. The entire security model is Postgres RLS, and Mongo has no
  equivalent. The browser holds the anon key and queries tables directly, so
  without RLS every player could read the answers. Atlas free is 512 MB, so it
  is not more space either.
- **Self-hosting on Oracle Cloud Always Free.** 24 GB RAM and 200 GB free
  forever, same Postgres and same RLS, only two env vars change. Rejected for
  *this* event because it means owning backups, TLS, uptime and a domain, and
  because free ARM capacity is frequently exhausted.
- **LocalStack.** Not a hosting platform. Irrelevant here.
- **DigitalOcean.** I claimed it was in the GitHub Student Pack. It is not.

### What is in the Student Pack and worth claiming

- **Azure, $100, no credit card** — the best self-host target if she does it
  later, after the event.
- **Sentry** — error tracking during the event.
- **A free domain** — Name.com, Namecheap `.me`, or `.tech`. Cosmetic only;
  hosted Supabase already serves HTTPS.

Nothing in the pack covers Supabase Pro.

### Two things that still cost nothing

1. Free projects pause after 7 days idle. Keep it awake before the event.
2. There are no backups on the free tier. Run `pg_dump` the night before.

---

## 2. Load test

Written: **`scripts/loadtest.mjs`**. Syntax-checked, reads the existing
`.env.local`, writes nothing to case data.

```bash
node scripts/loadtest.mjs --users 10          # start here
node scripts/loadtest.mjs --users 60 --duration 180
```

It measures the three things that would actually break: whether N clients can
hold the desk's four channels at once, how `leaderboard()` behaves when many
clients poll a shared-CPU Postgres, and whether ordinary reads degrade
alongside it. It signs in before signing up so re-runs reuse accounts, and ramps
at 4/second to avoid measuring the rate limiter.

Watch **p95, not the average.** The average hides the one player whose screen
hangs. Afterwards, delete the `loadtest-` users from the dashboard.

**Not yet run.**

---

## 3. The one real bug, fixed

`advance_session()` returns 0 immediately if `auto_run` is false, and
`auto_run` **defaults to false**.

The team leader chose it with two buttons on `src/app/storylines/page.tsx`:

- **TAKE THE CASE** → `auto_run = true` → slides, files and locks flow
- **A MANAGER WILL RUN IT** → `auto_run = false` → **nothing ever arrives**

A leader reads the second label, sees the game manager standing at the front of
the hall, and clicks it. That room then sits at an empty desk while every other
room gets its briefing, and nothing on screen says why. There is no bulk
recovery — only a per-room toggle in the Control Room.

**Fixed.** The second button is gone; every room now opens self-running. The
capability still exists for the manager in the Control Room. Build, typecheck
and lint all pass.

---

## 4. Landing page and card copy

The register was changed on her instruction. Her model line:

> THE CASE DOES ITSELF — THE FILES COME TO YOU AS YOU PROCEED, AND NONE OF IT
> IS SCHEDULED.

She rewrote items 1–12 herself; they are applied verbatim in
`src/components/landing/CyberBriefing.tsx`. Two mechanical fixes: a missing full
stop added to item 4, and the accent colour in the sixth cell moved from
"wrong" to "completely wrong".

Recorded as a memory (`ui-copy-voice`) so the register is not guessed again:
full formal sentences for interface copy, and **hand her the numbered list
rather than restyling**.

### Still in my words, awaiting her versions

| # | Current |
| --- | --- |
| 13 | `TWO PEOPLE · ONE BOARD · THREE HOURS` |
| 14 | `BEFORE YOU BEGIN` / **THE RULES** |
| 15 | `THREE HOURS` / **WHAT YOU ACTUALLY DO** |
| 16 | `SOMEBODY IS ALWAYS COMPROMISED.` |
| 17 | `INITIALISE UPLINK` |
| 18 | The confirm-card paragraph — the last thing a leader reads before committing |
| 20–22 | Three alt texts, screen readers only |

### Open question

Item 11 advertises the pinboard on the landing page, while the plan is to tell
players not to open it. Either the cell goes, or the instruction gets harder to
give.

---

## 5. Story bible corrected — Hale is alive

`00-story-bible.md` and `13-the-story.md` contradicted each other. The bible
said Hale was shot dead in the house. The fuller document says the chair was
empty, Hale is at his cabin at Lone Pine, and he says *"You found me. That was
the point. You pass."*

The bible was stale. Six passages fixed:

1. Opening paragraph — empty chair, Hale alive at Lone Pine, the three-day test
2. Reed's section — the weapon fired into the chair, not the thing that killed him
3. Act two — empty house, no body, no blood
4. The sensor — now reports nothing since 3 a.m. rather than a motionless figure
5. Carter's timeline — "the day of the shot"
6. The interview section — left as an **OPEN** block, not decided

### The one decision still outstanding

The cover story existed so one head could give himself away by knowing Hale was
dead. With Hale alive it has nothing to cover — but the tell gets *better*:
**Carter is the only person in the building who thinks the shot landed**, and he
has to talk for an hour without showing it. Decide whether the Agency announces
anything at all now, or whether silence does the same work.

---

## 6. A correction worth recording

I twice called "no beat opens the accusation" a showstopper and offered to patch
beat 13. **That was wrong.** It came from a regex written against an older
single-line seed format, which silently matched only 13 of 20 beats.

The seed is complete and correct:

| Slide | Does |
| --- | --- |
| 11 "One of four" | turns the interview round, grants 4 |
| 18 "Not an Address" | turns the round, grants 2 |
| 19 "Forty Hours" | turns the round, grants 2 |
| 20 "A Name" | **opens the accusation** |

All 20 beats are seeded. Slides 1–12 are `draft`, 13–20 are `approved`.

Related: the repo is at **schema-v59**. Several of my earlier readings came from
v17–v24 and should not be trusted without rechecking.

---

## 7. The map

The MAP feature is `floor_plans` (title, description, `image_url`) plus
`floor_plan_hotspots` positioned as **percentages**, where `x,y` is the
**centre** of the box, with `is_correct` and `response_text`.

The world has three places:

| Place | What it is |
| --- | --- |
| The Agency building | Where they start and interview; the armory and Console C-06 |
| 11 Halloran Ridge Road, Hollywood Hills | The glass house. The decoy. One shot into an empty chair |
| 2 Blackpine Road, Lone Pine, Inyo County | Hale's cabin, 200 miles north. Where he actually is |

Lone Pine is a real town in the Owens Valley, genuinely about 200 miles north of
Los Angeles. The geography checks out.

I first drew a schematic SVG of the Halloran Ridge scene — saved at
`docs/case-02/props/halloran-ridge-map.svg` — but she wanted a proper
illustrated map, so the work moved to Gemini prompts. The second generation
worked: three large, clearly separated sites.

### Measurements off that image, as percentages, `x,y` = centre

| Site | x | y | w | h |
| --- | --- | --- | --- | --- |
| The cabin, Lone Pine | 49.3 | 21.8 | 16.6 | 22.7 |
| 11 Halloran Ridge Road | 71.4 | 47.5 | 11.5 | 14.0 |
| The Agency | 21.7 | 72.8 | 23.9 | 25.3 |

### Next steps for the map

1. Remove the generator watermark.
2. Save it — `public/floorplan/falling-star-map.webp` matches how interview
   figures are served.
3. Check whether `src/components/admin/FloorPlanEditor.tsx` lets hotspots be
   placed visually. That beats hand-written SQL.
4. Decide what clicking does: **orientation** (all three correct, each returns a
   line) or **search** (one correct, others say "Nothing here"). Recommended:
   orientation, released at slide 13 "Two Hundred Miles", because the point is
   the distance, not a guess.

---

## What is still untested

The biggest risk is not capacity. It is that the core loop has never been run
end to end by two people.

1. **Two partners staying in step.** One solves a lock, does the other's screen
   move? Never tested with two clients. If this is broken the game does not
   work, and no instruction from the front of the room fixes it.
2. **START / HOLD / CARRY ON across 30+ rooms** at once.
3. **The load test**, written but not run.

The two-browser test: both sign up, both join the same room code, both mark
READY, START from the Control Room, advance a beat, solve a lock, HOLD, CARRY
ON — confirming at each step that both screens move together.

Note for the day: the `ready` beats require **every** player in a room to be
marked ready. One partner who wanders off stalls that room until they return.
