# Guide for an agent picking this up

How the code fits together, the rules that keep it working, and how Annika
likes to work. What works today is in [STATUS.md](STATUS.md). How to run
things step by step is in [MANUAL.md](MANUAL.md).

---

## 1. Working with Annika

Annika Madakatte writes the cases, decides everything players see, and runs
the nights. These are Annika's own standing instructions.

**Ask first**

- **Commit and push only when asked.** Pushing `master` puts it live.
- **The story is Annika's.** Slides, files, clues, locks and answers are drafted one
  piece at a time, shown, and approved. Nothing is final until then.
- **The words on the screens are Annika's too.** Don't restyle them. If new words are
  needed, write plain drafts and hand over a numbered list. Put back what is
  sent, word for word.
- Never type a password. Annika signs in.

**How to talk**

- Plain, short sentences. One idea per line. No clever phrasing.
- Say what changed, what it does, and what there is to decide.
- If something wasn't tested, say so.

**How the game is written**

| Where | Voice |
|---|---|
| Slides, files, interviews | Very simple English, as if for school children. Short lines, present tense. Never tell players what to notice. Players read it on a laptop under time pressure, often not in their first language. |
| Buttons, rule cards, the front door | Full, slightly formal sentences. Two clauses, then stop. |

- Write less than you want to.
- Never promise a step the game doesn't have.

**How it should look**

- Screens should look like real objects in that world, not boxes. "It looks
  very boxy and AI made" was the complaint that led to the December redraw.
- Reference sites and pictures are for general ideas only. Never copy a
  site's look. Say what you will borrow before you build.
- The landing pages are approved. Leave them.

**Decisions already made.** Don't raise these again.

- No story versions and no history of them. Players always play the live
  story.
- No author roles. `is_admin()` is the only check.
- *The Hour Hand Lies* (case 01) isn't being run.
- Falling Star: Carter is the killer, Hale is alive, and the Tier III weapon
  is a false lead to Reed.
- Platform 9: no thoughts for Raj, hard locks, people by request, and the
  clues to Rao and Menon come late.
- Stay on free plans. No money is spent on hosting.

**Later:** Indian, mythological, and fantasy stories where players have
powers. A power is a tool players use, so it will need its own module and
rules. It is not just a new look.

---

## 2. The shape of it

```
browser ── Next.js screens (src/) ── Supabase ── Postgres functions decide
                                         └────── Realtime tells every laptop
```

Four ideas explain most of the code:

1. **The database runs the game.** Screens ask; functions in `supabase/`
   check the rules and answer. `advance_session`, `emit_event`, `try_lock`,
   `submit_request`, `ask_interview`, `settle_case`.
2. **A story is data.** Slides, rules (WHEN an event, IF conditions, THEN
   actions), points and looks are rows. No case has code of its own in the
   engine.
3. **Each tool is a module** in `src/modules/`: files, evidence, interviews,
   scenes, locks, devices, map, requests, standings, bag, pinboard, slides,
   accusation, timeline.
4. **Each theme has its own components**, with the same props and the same
   logic behind them.

### Who can do what

- There is no server of ours and no secret key. The browser talks to
  Supabase with the public key, and row level security protects the data.
- `src/proxy.ts` sends signed-out visitors to `/login` and keeps players out
  of `/manager` and `/preview`. Its `matcher` is written by hand: a new
  screen must be added there, and the dev server stops if one is missing.
- The manager is whoever has a row in `public.admins`.

### No answer ever reaches a browser

Keep this rule for anything new.

| The answer | Players read | They ask through |
|---|---|---|
| `locks.solution` | `locks_public` | `try_lock()` |
| `devices.password` | `devices_public` | `unlock_device()` |
| `floor_plan_hotspots.is_correct` | the label and the area | `search_hotspot()` |
| A request's answer | the menu's labels, `request_menu()` | `submit_request()` |
| An interview answer | who can be seen, `interview_roster()` | `ask_interview()` |
| `storyline_solutions` | nothing | `settle_case()` |
| A timeline's true order | the shuffled moments | `submit_timeline()` |

Those functions are `SECURITY DEFINER`, so each one checks for itself that the
caller may ask. `npm run db:golden` has a leak test for this.

### The accusation has four stages

1. **Not asked.** Nothing on the desk.
2. **Ask the room.** Each player writes a name and a reason. Nobody sees
   anyone else's.
3. **Call it in.** All the answers show, and can't be changed. The app does
   **not** say who is right.
4. **Settle the case.** The app names the culprit and marks who had them.

A person can be named only if their file is ticked CAN BE ACCUSED.

### How a new slide reaches a screen

A player does something → a function records an event → the rules run → rows
land in `session_beats` and `session_item_access` → Realtime tells both
laptops → each one reads again. `StoryBeats.tsx` also asks every few seconds,
in case a message was missed.

---

## 3. Where things are

| You want to change | Look in |
|---|---|
| A screen's address | `src/app/<name>/page.tsx`: loads data, then hands it to a component |
| The desk | `components/desk/DeskScreen.tsx` loads; `NoirDesk`, `CyberDesk`, `StationDesk`, `TempleDesk` draw |
| Things you can drag | `components/desk/DeskSpread.tsx` |
| Interviews | `components/interview/InterviewGrid.tsx`, `InterviewRoom.tsx`, shared logic in `hooks.ts`, and `station/`, `temple/` |
| The request desk | `components/requests/RequestDesk.tsx`, `StationCounter.tsx`, `TempleCounter.tsx` |
| Slides | `components/StoryBeats.tsx`, `components/beats/` |
| Phone and laptop | `components/devices/` |
| The Control Room | `components/admin/ManagerShell.tsx`, one editor per tab, and `admin/builder/` |
| Words that change by theme | `src/lib/words.ts` |
| Colours and theme CSS | `src/app/globals.css`, then `src/app/themes/*.css` |
| Tool switches | the `switch` line in a module's `module.ts` |

### The four themes

| Id | Called | Desk | Style files |
|---|---|---|---|
| `noir` | 1947 | `NoirDesk` | `globals.css` |
| `cyber_cia` | CIA terminal | `CyberDesk` | `globals.css` |
| `pichwai` | Old India | `TempleDesk` | `indian.css`, `temple.css` (`tr-`), `temple-rooms.css` (`tn-`) |
| `bazaar` | Modern India | `StationDesk` | `bazaar.css`, `rahasya.css`, `station.css` (`sm-`), `station-rooms.css` (`sr-`) |

A shared component switches like this: `bazaar` draws the Station one,
`pichwai` draws the Temple one, and the others draw the original. Keep the
props, the words and the hooks the same in all of them.

To see the Indian screens without signing in, run the dev server and open
`/sample/temple` or `/sample/station`. They use stand-in text and give a 404
on the live site.

---

## 4. Recipes

### Add a tool (a module)

`timeline` is the one to copy. It was added without changing the engine.

1. `src/modules/<id>/`: `module.ts` (data only, no React), `player.tsx`,
   `manager.tsx`, `index.ts`.
2. Add it to `MODULES` in `src/modules/registry.ts`. If it has a Control Room
   tab, add its editor to `src/modules/editors.ts`.
3. Add its screen to the `matcher` in `src/proxy.ts`.
4. In SQL, give each of its things a row in `story_items`, and send events
   with `emit_event()`. Then slides, requests and rules can hand it out.
   `schema-v74.sql` shows how.
5. Add a test like `scripts/db/timeline-test.mjs` and put it in `db:golden`.

### Change the database

Read [03-database-workflow.md](architecture/03-database-workflow.md). Next
number after the highest, safe to run twice, `npm run db:golden` passes,
then Annika runs it in Supabase **before** the code that needs it is pushed.

### Change a story

Edit `docs/case-NN/`, run `python supabase/build-case-NN-seed.py`, and
commit the markdown and the seed together. Never edit a seed file by hand.

### Add a theme

`src/lib/theme.ts`, a CSS file imported in `src/app/layout.tsx` after
`globals.css`, its desk, rooms and words, and a schema file so the database
accepts the name (`schema-v64.sql` did this for the Indian two). First ask
whether a **look** will do: that is only data, in BUILDER → LOOK.

---

## 5. Before you say it's finished

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run db:golden
```

The last one is only for SQL or seed changes. There are no unit tests.

Then look at the screen, on a computer and at phone width (375 px), with no
sideways scroll. Check the other themes if you touched a shared component.

---

## 6. Traps

**The code**

- This is Next.js 16. Read `node_modules/next/dist/docs/` before using an
  API from memory. The middleware file is `src/proxy.ts`.
- Theme CSS goes inside `@layer`. Tailwind 4 puts its classes in a layer, and
  CSS outside a layer beats them all.
- Don't use `react-pageflip`. It breaks on React 19. `FileBook.tsx` turns the
  pages itself.
- Never ask Supabase for more than 1,000 rows and expect them all. It stops
  at 1,000 without saying so.
- Don't play the Modern India train between screens. It is switched off on
  purpose: `PLAY_TRAIN` in `FogTransition.tsx`.
- Motion must respect "reduced motion" and the player's own settings.
- Locally, the app talks to the **live** database. A change in `/manager` is
  a change to the real game.

**The database**

- Supabase refuses a `DELETE` with no `WHERE`. The test database doesn't, so
  the tests won't catch it.
- In a function that returns a table, start with
  `#variable_conflict use_column`, or its column names clash.
- If you run an old schema file again, run every later one again too.
- If the live game disagrees with the files, suspect an old seed first.
- Running a seed puts back the text in the markdown. Anything fixed only in
  the Control Room is lost.

**Files**

- `assets-src/` holds the raw 3D models. It isn't on GitHub and must never go
  in `public/`: the licences forbid sharing them.
- Don't use "Chest with padlock (Animated)". Its licence is non-commercial.
- `public/` has about 400 MB of old recordings and zips on Annika's computer.
  Git ignores them.
- Python builders must read and write UTF-8, and Git Bash can eat
  backslashes. Write scripts to a file.
