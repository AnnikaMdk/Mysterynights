# Status

What works, what doesn't, and what is next. Checked on **13 December 2026**.
Change this file whenever a piece of work is finished.

---

## In short

- The code is healthy. It builds, and every automatic check passes.
- **The database is offline, so nobody can sign in**, here or on the live
  site. This comes first.
- *Falling Star* is ready to play once the database is back.
- *Platform 9* is written but still a draft. It isn't ready for a hall.

---

## Blocking everything: Supabase is offline

The project's address (`ifrbvpedtdvzrdrvsbup.supabase.co`) doesn't exist on
the internet right now. The most likely reason is that Supabase paused the
project because nobody used it. Only Annika can restore it.

The steps are in [MANUAL.md](MANUAL.md#6-change-the-database), under "If the
Supabase project is paused or gone". **Do it soon.** Supabase only lets a
paused project be restored for a limited time.

Three things are only in that database and not in this repository:

- accounts and past nights;
- pictures added through the Control Room;
- words changed only in the Control Room.

If it can't be restored, the game can still be rebuilt from the repository.
That was tested on 13 December: the database and all the stories load into an
empty PostgreSQL 18, with nothing for the story checker to fix in Falling
Star, Platform 9 or The Temple Bell. It has not been tried on a real new
Supabase project.

**When it is back,** run these in the SQL editor, in this order. All are safe
to run again.

1. `schema-v75.sql` and `schema-v76.sql`. It isn't known whether these were
   run on the live database. The first lets a slide be added in the builder.
   The second is needed by Platform 9.
2. `case-03-seed.sql`, for the newest Platform 9.
3. `case-02-seed.sql` does **not** need running again. Its content hasn't
   changed, only the order of its lines.

---

## Checked on 13 December 2026

- The root README now explains the game experience, player and manager roles,
  themes, cases, architecture, setup and project status.

| Check | Result |
|---|---|
| Types (`npx tsc --noEmit`) | Clean |
| `npm run lint` | Clean |
| `npm run build` | Passes |
| `npm run db:golden` | Passes, all 162 checks. Falling Star plays as before on both engines, and no answer leaks. |
| A new database from nothing (`node scripts/db/bundle.mjs --test`) | Every story loads. 0 to fix in Falling Star, Platform 9 and The Temple Bell. |
| The story builders | Each seed is rebuilt exactly from its markdown |
| Old India and Modern India's desk, interviews and request desk | Seen on a computer and at phone width, with **stand-in text** |

**Not checked:**

- Signing in, or any screen with a real case. The database is offline.
- A full night in Old India or Modern India.
- More than 70 players.
- The pinboard, and slides set to arrive after a number of minutes.

This computer no longer has Docker. The database tests now also run on the
PostgreSQL that is installed: see
[03-database-workflow.md](architecture/03-database-workflow.md).

---

## The stories

| Story | State |
|---|---|
| **Falling Star** (02) | Finished. Played on 24 October 2026. Most teams got stuck between slide 12 and the cabin. Make that step easier before the next event. |
| **Platform 9** (03) | 23 slides, 15 locks, 13 people. **Every slide and request is still marked draft** and waits for Annika. Never played. |
| **The Temple Bell** (story B) | A short draft, made to prove the builder |
| **The Hour Hand Lies** (01) | Finished, not being run |

---

## What is next

### Annika

1. Restore Supabase.
2. Read Platform 9 and change what you like. Then play it in a test room.
3. Three pictures: Arun, Babu and Ramulu
   ([prompts](case-03/11-image-prompts.md)).
4. Platform 9's map pins, its two timelines and the coupe scene. They are
   made by hand in the Control Room:
   [the list](case-03/06-map-and-timeline.md).
5. Words waiting for your version:
   [08](architecture/08-words-for-approval.md) and
   [09](architecture/09-theme-words.md).
6. Decide, for Platform 9: two names or six questions at the end; whether
   Ending B is on screen or read aloud; whether Selvi gives hints.
7. Check you have the right to use the train coach photograph.

### The code, most important first

| # | What | Why |
|---|---|---|
| 1 | **Two names in the accusation** (Rao and Menon), with Ending A or B | Platform 9 can't end properly with one name |
| 2 | **A How to play card for each story** | Every story shows Falling Star's today (`HouseRules.tsx`) |
| 3 | **A credits screen** | Most 3D models are CC-BY: the credit must be shown to players. The list is in the [themes page](themes/indian/README.md). |
| 4 | "I don't know" lines for Platform 9's people | They have none. The words need Annika. |
| 5 | Needs, Priority, Shows, Gives and Keywords in the INTERVIEWS tab | They can only be changed in the markdown today |
| 6 | Redraw the open file page for the Indian themes | It is still a plain box |
| 7 | The manager is seated in the last room they open | That room's READY and analyst wait for the manager ([problem 4](architecture/03-database-workflow.md)) |
| 8 | Ready for 150 players | Bulk buttons, fewer live connections, smaller pictures. Plans are in `history/sessions/`. |
| 9 | One baseline file for the database | Replaces the 82 numbered files ([§3](architecture/03-database-workflow.md)). Needs the live database back. |

Optional: sound for Platform 9's voice note, and the badge words for the
Indian looks.

---

## Where the code is

`master` is the live branch: a push puts it on Vercel. The older branches
(`phase-*`, `indian-themes`, `landing-corridor-film`) are all merged into it.
A second copy of the project in `.claude/worktrees/phase-2` is old too, and
nothing needs it.

Run `git status` first. Work that is committed but not pushed is only on
Annika's computer.
