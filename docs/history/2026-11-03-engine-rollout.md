# Mystery Nights — the instruction book

How to put the new engine live, use it, check it, and undo it, without
help. Written 3 November 2026, at the end of phases 0 to 8.

The steps are in order. Do them top to bottom the first time.

> **Old. Kept for the record.** These were the one-time steps for putting the
> new engine live. The code was merged into `master` in November 2026. For
> today's steps read [../MANUAL.md](../MANUAL.md) and
> [../STATUS.md](../STATUS.md).

---

## 1. Where everything is

All the work is on one branch: **`phase-6-themes`**. It has phases 3 to 8
and your Indian themes (including the station and temple desks). Phases
0 to 2 are already on `master`.

It lives in a second copy of the project:
`E:\Mysterynights\.claude\worktrees\phase-2`

Your main folder, `E:\Mysterynights`, is on the `indian-themes` branch.

### Bring it into master

In a terminal, in your main folder:

```bash
cd E:\Mysterynights
```

```bash
git switch master
```

```bash
git merge phase-6-themes
```

Your main folder now has everything. Nothing is on GitHub or Vercel yet.

---

## 2. Run the schemas in Supabase

**Do this before you push.** The new screens need the new functions. If
the code goes live first, the desk shows an error until the schemas are run.

Open Supabase → SQL editor. Open each file from `E:\Mysterynights\supabase\`,
paste it in, press Run. **In this order:**

| # | File | What it does |
|---|---|---|
| 1 | `schema-v62.sql` | The map, the bag, the tool switches |
| 2 | `case-02-map.sql` | Falling Star's map and places |
| 3 | `schema-v63.sql` | Hides device passwords from players |
| 4 | `schema-v64.sql` | Lets a case use the two Indian looks |
| 5 | `schema-v65.sql` | One list of every thing in a case |
| 6 | `schema-v66.sql` | Read rules use that list |
| 7 | `schema-v67.sql` | What the desk, map and bag read |
| 8 | `schema-v68.sql` | The rules engine |
| 9 | `schema-v69.sql` | Points as rows |
| 10 | `schema-v70.sql` | Characters, and the accusation's settings |
| 11 | `schema-v71.sql` | A look of a case's own |
| 12 | `schema-v72.sql` | Test rooms, and the case checker |
| 13 | `schema-v73.sql` | The engine takes any new tool |
| 14 | `schema-v74.sql` | The timeline |
| 15 | `story-b-draft.sql` | *Optional.* Loads Story B, unpublished |

- Every file is safe to run again. If you are not sure whether you ran one,
  run it.
- **Always keep the order.** If you ever run an earlier file again, run
  every file after it again too. (v62 brought back the password leak until
  v63 ran after it. Later files work the same way.)
- `schema-v59`, `v60` and `v61` are empty. Skip them.
- If a file stops with an error, stop there. Copy the error and keep it
  for later. Don't run the next file.

---

## 3. Put it live

After all the schemas have run without errors:

```bash
git push origin master
```

Vercel builds it. Wait for the build to finish.

**Not in the week of an event.** Do this with time to try it first.

---

## 4. Try it (the click-through)

Two browsers: one signed in as you (the manager), one as a test player.

**Falling Star, as before**

- [ ] Open a room, the player joins, both press READY. The first slides land.
- [ ] Open the trace. The next slides land.
- [ ] The desk shows the same things as before, in the same order.
- [ ] Switch a file on in CASES IN PLAY. It lands on the player's desk
      without a reload.
- [ ] Ask for a request. It is granted and its file arrives.
- [ ] The standings show the same score as before for the same play.
- [ ] Restart the room. The desk, the bag and the slides empty, then the
      start slides land again.

**The new things**

- [ ] Control Room → BUILDER. Pick Falling Star. Every slide is there,
      with what it hands out ticked.
- [ ] BUILDER → CHECK AND TEST → CHECK THE CASE. Falling Star has no
      MUST FIX lines.
- [ ] Load Story B (`story-b-draft.sql`). In BUILDER, pick it,
      CHECK THE CASE, then PLAY IT IN A TEST ROOM. Play it through:
      READY → the timeline appears at the bottom of the desk → put it in
      order → the store room lock → 1898 → the accusation.
- [ ] Story B looks like Old India, with its own heading font.
- [ ] The test room is not in the standings.

---

## 5. Making a new case

1. **STORYLINES** — make the case: title, blurb, preset. Leave it
   unpublished.
2. **FILES, LOCKS, DEVICES, SCENES, MAP, TIMELINES** — make its things.
   People are files of the kind "person".
3. **SWITCHES** — turn off the tools it does not use.
4. **BUILDER → SLIDES** — the slides in order, when each shows, and what
   each hands out.
5. **BUILDER → REQUESTS** — what a team can ask for, if it uses the desk.
6. **BUILDER → RULES** — anything the slides cannot say. For example,
   "When a slide is shown, hand out the timeline", or "When a timeline is
   put in the right order, show a slide".
   - A timeline is handed out by a rule, not by ticking it on a slide.
   - A slide that only a rule shows: set it to "When a lock is opened"
     and leave the lock empty.
7. **BUILDER → LOOK** — colours, fonts and words over the preset, if you
   want them.
8. **BUILDER → POINTS** and **ENDING**.
9. **BUILDER → CHECK AND TEST** — fix every MUST FIX line, then play it
   in a test room.
10. **STORYLINES** — publish it.

There are no versions. A change you make is the case, at once, even for
a room that is playing it.

---

## 6. The test database (optional, on your machine)

A copy of the database in Docker that plays a whole Falling Star night by
itself and checks nothing has changed. Use it before you change any SQL.

Docker Desktop must be running. In the folder with the code:

```bash
npm run db:golden
```

It takes about 4 minutes. Every line should say **passed** or **matches**.

- **"does NOT match"** — something plays differently. It says where.
  If you changed it on purpose, read `scripts/db/golden/latest.json`, then:

```bash
npm run db:accept
```

- **"LEAK"** — a player can read an answer. Don't put that live.

Full details: `docs/architecture/03-database-workflow.md`.

---

## 7. If something goes wrong on the night

Each of these is one line in the Supabase SQL editor. They take effect at
once, for every room.

**Slides land wrongly, or not at all** — go back to the old engine:

```sql
update public.app_settings set progression_engine = 'v1';
```

**The standings look wrong** — go back to the old sum:

```sql
update public.app_settings set scoring_engine = 'v1';
```

To return to the new ones later, run the same line with `'rules'` and
`'ledger'`.

**A case's look is broken** — take the look off. Falling Star has none.

```sql
update public.storylines set theme_id = null where title = 'The case title';
```

**Why did a slide not land?** As the manager, see what happened in a room:

```sql
select at, type, payload from public.session_events
where session_id = (select id from public.sessions where name = 'Room name')
order by id;
```

**Going back on the code** — in Vercel, open Deployments and promote the
one before. The database changes stay; they work with the old code too,
except that the old desk reads the old tables, which are still kept in step.

---

## 8. Still open, and yours to decide

- **The words.** Every new sentence is in
  `docs/architecture/08-words-for-approval.md`, numbered. Reply with a
  number and your version.
- **Story B.** All of it is a draft: `docs/story-b/00-draft.md`.
- **Words in looks.** A look can carry its own words ("The temple" for
  "The Agency"). The screens can ask for them, but none does yet. Swapping
  the words on each screen is copy work, so it waits for you.
- **Points move with a player.** Before, a player moved to another room
  took their points with them. Now the points stay with the room that
  earned them.
- **Older problems**, from `03-database-workflow.md` §4:
  - The seed file can't load into an empty database (an ordering bug in
    `build-case-02-seed.py`).
  - The manager is seated in the last room they open, so that room's
    analyst and READY wait for the manager too.
- **Not tested:** speed with 100 rooms; slides set to "after a number of
  minutes"; the pinboard.
