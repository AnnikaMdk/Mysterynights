# Session summary — 19 to 30 October 2026

What we did, in order, and what is still open.

---

## 1. Making the screens easier on the eyes

**The problem.** Most text was tiny (7–10px), in capitals, with very wide letter spacing. The CIA look used a harsh neon green, a second colour (cyan) and a lot of red.

**Text size and spacing** — done, committed (inside commit `7bab4c5`).
- Landing page first, then every player page.
- 7px → 10, 8 → 11, 9–10 → 12, 11 → 13, 12 → 14, 13 → 15.
- Wide letter spacing cut to medium or light.
- Phone and laptop screens 2px bigger. Buttons and card text a little bigger.
- No wording changed. The Control Room was left as it was.

**Colours** — done, committed (`a8e0830`).
- One accent colour: a softer green. Cyan replaced by a pale mint of the same family.
- Red kept only for real warnings and errors. A new `--th-mark` colour does hover, focus and decoration. It is the same dark red in 1947, so that case did not change.
- The fog between pages follows the theme (navy in CIA, not brown).
- The 1947 typewriter font no longer shows in the CIA case.
- Evidence cards are no longer strips of 1947 paper in the CIA case.

---

## 2. Making the interviews make sense

I checked all eight Case 02 interviews against the files, the phone, the console log and the armory. You applied the fixes yourself. They are in the case files and the seed:
- Menon's badge times now fit the console log (visitor out at 10:21, Cole in at 7:55).
- Menon counts six top-level badges, with Blake as the sixth.
- Cole "around eight", and "all night" (not "two nights").
- Reed no longer knows about the rifle, and his hospital line is fixed.
- Carter: "a week of mail".
- Ruiz's years match his file.
- Ward's stray quote mark removed.

**Still open, your call:**
- Ruiz still says "There's a case with that number on it" about T3-0417, but his own Friday check says T3-0417 came back. Fine as a red herring; otherwise change it.
- Cole's "And I liked him" is past tense, the same kind of slip as Carter's "would have". It may read as a clue against Cole. Suggested: "And I like him."

---

## 3. The map (new feature, for any case)

- Each case can have a **map picture** with **places** pinned on it.
- In the Control Room **MAP** tab you can:
  - upload the map picture
  - add places
  - put each pin by clicking the map
- **WHERE EVERYTHING IS** has a dropdown for every file, scene, lock and device: *Your desk* or a place.
- A place can hold **the interview rooms** and **the request desk**.
- The desk is still home. It has a **MAP** button.
- Every place is on the map from the start, **LOCKED** until something inside is released.
- A locked place hides its subtitle, so "Lone Pine" (a lock answer) is not given away.
- A place can **close after a slide** (CLOSES AFTER, on each place card). It then shows CLOSED, and nobody can go back in.
- **Back buttons** now return to the place you were in, for example "‹ BACK TO THE HOUSE", not always to the desk.

Case 02 map: `public/case-02/map.webp`, set up by `supabase/case-02-map.sql` (The Agency, The house, The cabin).

---

## 4. The bag and the pinboard (optional tools)

**The bag**
- One per team, shared live.
- You pick things up only in the place where they are. It is a copy: the thing stays in its place.
- Anything in the bag opens from anywhere, even after its place has closed.
- You tick what can go in the bag and set its size, in the MAP tab.

**The pinboard** is back, but only for a case you switch it on for. It was turned off before because it was heavy on the live connection, so try it with a full room first.

We agreed the bag only makes sense together with places that close. That's why it is **off by default**.

---

## 5. Switches for everything

- New Control Room tab **SWITCHES**. Pick a case, then tick each tool on or off:

| Tool | Starts |
|---|---|
| The map | on |
| The evidence drawer | on |
| The interview rooms | on |
| The request desk | on |
| The standings | on |
| The bag | off |
| The pinboard | off |

- A tool that is off disappears from the screens, and its page sends players back to the desk.
- You can flip a switch during a game. Players see it the next time they come back to their screen.
- To add a new tool later: one line in `src/lib/features.ts`. No database change.

---

## 6. Scaling to 150–200 players (not built yet)

Found, most serious first:
1. **Supabase plan.** Free allows about 200 live connections at once. 200 players plus you needs **Pro** (about 500).
2. **Live updates.** Each desk watches 10 tables. This should become one live message per team.
3. **Everyone reloads at once.** When a slide lands for every team, about 1,800 database calls hit in one second. Each screen should make one call, with a small random delay.
4. **The map and bag screens** make about 10 and 5 calls each, so they need the same fix.
5. **The load test** (`scripts/loadtest.mjs`) was written for 60 players. It needs a run at 200.
6. **Flexible cases.** Some things are still written only for Case 02: the cuttings button found by its title, "LANGLEY-STATION-4", "DEFCON", and only two looks. They should become case settings when you write case 3.

Points 2–5 are proposed as a separate task: **"Make the desk hold up at 200 players"**.

---

## What to run in Supabase

1. `supabase/schema-v62.sql`. This one file holds the map, the bag and the switches. It is safe to run more than once, and safe on a database that ran the old v59–v61.
2. `supabase/case-02-map.sql`. The Case 02 map and its three places. Safe to run again.

`schema-v59.sql`, `v60` and `v61` are now empty on purpose. They do nothing.

Supabase may warn about "destructive operations". That's only old rules and views being replaced. No data is deleted.

---

## State of the code

- **Committed:** text sizes (inside `7bab4c5`) and colours (`a8e0830`).
- **Not committed yet:** the map, bag, back buttons, switches, Case 02 map picture, and `schema-v62.sql` / `case-02-map.sql`.
- **Checked:** the code builds and lint is clean on the files changed. Every database file was tested on a real Postgres in Docker, in several run orders.
- **Not checked:** the new screens with a signed-in player. The browser here was signed out.

## New screen text (all mine, yours to reword)

| Where | Text |
|---|---|
| Desk | `MAP ›`, `‹ YOUR DESK`, `BAG 0/3`, `PINBOARD ›` (1947: `THE MAP`, `THE BOARD`) |
| Map | "Select a place to go there. A place opens once something in it has been released to you." · `OPEN` / `LOCKED` / `CLOSED` · "Nothing here has been released to you yet." · "This place is closed. You cannot go back there." |
| Inside a place | `LOCATION` · `‹ BACK TO [PLACE]` |
| Bag | `THE BAG` · "SHARED WITH YOUR TEAM · 0 OF 3" · `IN THE BAG` · `THINGS HERE YOU CAN CARRY` · `PUT IN BAG` · `TAKE OUT` · "The bag is full. Take something out first." · "That cannot go in the bag." · "This case has no bag." |
| Switches | Tool names and their one-line descriptions, in `src/lib/features.ts` |
