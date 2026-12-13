# Mystery Nights: summary of the Case 02 work and the first event

Covers the long working session up to 30 October 2026. Case 02 is
*Falling Star*. The first event was played on Saturday 24 October 2026.

---

## 1. Getting Case 02 ready for the event

### The interview room
- Rewrote the matching function that decides which answer a typed question
  gets. It went through `schema-v55` (new matcher), `v57` (forgives typos) and
  `v58` (greetings, and new names and days).
- Fixed many interview lines that didn't match the rest of the case: times,
  dates, who knew what, and tenses.
- Added Cole's follow-up for "Friday was strange".
- Gave every person answers to the questions players actually ask:
  - hello / hi / hey / good morning
  - "What do you do?" / "What is your job?"
  - "What do you know about ...?" for each of the other seven people
  - where they were on Monday, Tuesday, Wednesday and Thursday night, and at
    3am on Friday when the shot was fired
  - "Did you do it?", "Did you shoot at the President?", "Do you want the
    chair?" and "When did you last speak to the President?"
- Filled out the three staff (Ward, Menon, Ruiz) with follow-up questions,
  like the other five.
- Final count: **309 interview questions and 90 follow-ups**.

### Game fixes
- Slides no longer pop up on their own. The SLIDES button shows "N NEW".
- A player's progress stays in the room it was made in (`schema-v56`).
- Hale's locked phone note now has real content, and it points at Carter.
- The cuttings lock is harder: "Three digits. They belong to one of the
  papers." The other papers have their own three-digit numbers to mislead.
- Author notes were leaking into three request-desk replies. Fixed in the
  seed builder.
- The two Cole requests moved to the middle of the request desk menu. A new
  "Listed after" field in `07-requests.md` does this.
- Answer key (`docs/case-02/09-answer-key.md`) and the story write-up
  (`docs/case-02/13-the-story.md`) brought up to date.

### Seed problems
- The Supabase editor could not read the `$t$` quoting, so the seed now uses
  plain `'...'` quoting.
- A stale copy of the seed kept reappearing from an old VS Code or Supabase
  tab. Fix: always open a new query and paste the fresh copy.
- Everything was tested on a local Postgres in Docker before it went live.

## 2. How the case flows (for running it)

| Step | What opens it | Answer |
|---|---|---|
| Slides 1 to 6 | Start | |
| The trace | Slide 6 | `203.0.113.47` |
| The door | Slide 8 | `190372` |
| Phone / laptop | Slide 9 | `0361` / `131184` |
| Interviews | Slide 11 | 4 interviews |
| Personnel files | Slide 12 | |
| Console C-06 | Ask the desk "what Director Cole was suspended for" | `w11` |
| The cabin | Ask the desk for "the console logs" (appears after the Cole request) | `Lone Pine` → slides 13 to 17 |
| The cuttings | Slide 17 | `162` → slide 18 (+2 interviews) |
| Slides 19 and 20 | Both players press READY | Slide 20 opens the accusation |

- Answer: **Daniel Carter**.
- **Scoring:** locks up to 10 points each (5 on the last try, 0 if let past),
  scenes 5 points each, **25 points per player who names the culprit**.
  Points only count after **Settle** in admin.
- **Admin tools:** **+3** gives a player more tries, and **LET THEM PAST**
  moves a room past a lock. The accusation is opened, revealed and settled
  per room. SQL was also given to open or close it for every room at once.

## 3. The event, Saturday 24 October 2026

- **32 players were present and 6 were absent.** The absentees were
  Sinchana, Shreyashree, Sahil, Fahdil, Vedhanth and Shriram.
- Everyone liked it.
- **Results, from the saved summary:**
  - **12 of 32 players named Carter**, including 5 who typed the name
    instead of picking it.
  - **Cole was the most common wrong answer**, with 9 players.
  - **Most teams stopped at slide 12.** Only 3 teams got further:
    Hallucinogen and Nancy Drew reached slide 20, and Spy-gens reached slide
    17.
  - The hard step is slide 12 → the cabin: asking the desk about Cole's
    suspension, then the console logs.

### After the event
- A summary of every player was saved in the database table
  **`event_archive`**: team, email, locks, points, last slide, interviews,
  accusation and reason. Typed Carter answers were corrected to count.
- Saturday's game data was then **deleted** from the app. Accounts and the
  case itself were kept.
- To read the summary:
  `select * from public.event_archive order by team, player;`

## 4. Next: scaling to 150 people (planned, not started)

The draft plan is in `C:\Users\anikr\.claude\plans\cached-plotting-waterfall.md`.
**Constraint: no money, free plans only.**

Problems found:
1. **The admin panel will show wrong numbers.** It loads every room ever
   made, and Supabase only returns 1,000 rows per query. Fix: load only the
   current event's rooms, page through results, add an "archive old rooms"
   button, and poll instead of using live updates.
2. **Live connections.** The free Supabase plan allows 200 live connections
   and 100 messages a second. Ideas:
   - one tab per player
   - filter the interviews page's live updates
   - bulk buttons that work 10 rooms at a time
   - **preferred:** replace live updates with a check every 4 seconds
     ("has my room changed?"). Normal requests have no 200 limit, so this
     keeps one free project, one admin panel and one scoreboard.
3. **Images are too heavy** for one Wi-Fi network. They are 1.5 to 2 MB
   PNGs: convert them to WebP. Remove the ~400 MB of recordings and zip
   files from `public/`.
4. **One game manager can't click through 75 rooms.** Add bulk buttons for
   the accusation, a search box, and a "stuck rooms" filter. Helpers can be
   added to the `admins` table.

Other options looked at:
- **Two free Supabase projects**: half the teams on each, but two admin
  panels.
- **Supabase on a free Oracle Cloud server**: needs a card check and server
  upkeep, and Oracle can reclaim an idle server.
- **Firebase and PocketBase**: rejected. They mean a full rewrite, or worse
  limits.

Sign-up stays without email confirmation.

**First thing to do before the next event:** make the slide 12 → cabin step
easier, since that is where most teams got stuck.
