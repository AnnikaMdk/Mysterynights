# Mystery Nights — the manual

Everything you need to run, change and add to Mystery Nights on your own.
Written 4 November 2026, updated 13 December 2026. What works today is in
[STATUS.md](STATUS.md). Every other document is listed in
[README.md](README.md).

1. [What the app is made of](#1-what-the-app-is-made-of)
2. [Run it on your computer](#2-run-it-on-your-computer)
3. [Save your work to GitHub, and put it live](#3-save-your-work-to-github-and-put-it-live)
4. [Write a story](#4-write-a-story)
5. [Write a case seed (seed.sql)](#5-write-a-case-seed-seedsql)
6. [Change the database](#6-change-the-database)
7. [Run a night](#7-run-a-night)
8. [Themes and the filmed front doors](#8-themes-and-the-filmed-front-doors)
9. [The database, table by table](#9-the-database-table-by-table)
10. [When something goes wrong](#10-when-something-goes-wrong)
11. [Where everything is](#11-where-everything-is)

---

## 1. What the app is made of

There are three parts:

- **The website.** It's a Next.js app. The code is in `src/`. Vercel builds
  it and puts it online.
- **The database.** It's Supabase: Postgres, sign-in, file storage, and the
  live updates that keep two laptops in step. All the stories and every
  night's play live here.
- **GitHub.** It holds the code and the story files. When you push `master`,
  Vercel puts that version live.

```mermaid
flowchart LR
  subgraph You["Your computer"]
    Docs["docs/case-NN/<br/>story in markdown"]
    Builder["supabase/build-case-NN-seed.py"]
    Seed["supabase/case-NN-seed.sql"]
    Code["src/ — the app"]
    Test["Docker test database<br/>npm run db:golden"]
  end

  subgraph GitHub["GitHub · AnnikaMdk/Mysterynights"]
    Master["master branch"]
  end

  subgraph Vercel["Vercel"]
    Site["The website<br/>Next.js 16"]
  end

  subgraph Supabase["Supabase"]
    Auth["Sign-in<br/>(email accounts)"]
    DB[("Postgres<br/>stories + play")]
    Rules["Database functions<br/>advance_session · emit_event<br/>submit_request · locks"]
    Storage["Storage bucket<br/>'dossier' (pictures)"]
    Realtime["Realtime<br/>(both laptops in step)"]
  end

  Players["Players' laptops"]
  Manager["You, on /manager"]

  Docs --> Builder --> Seed
  Seed -. "paste into the SQL editor" .-> DB
  Seed --> Test
  Code --> Master
  Docs --> Master
  Seed --> Master
  Master -- "push = deploy" --> Site

  Players --> Site
  Manager --> Site
  Site --> Auth
  Site --> DB
  Site --> Storage
  DB --> Rules
  Realtime --> Site
  DB --> Realtime
```

### How a night moves

The website never decides what happens next. The database does. A player
does something (opens a lock, makes a request, presses READY). The website
tells the database. The database checks its rules and puts the next slides,
files, locks or devices into that room. Realtime then shows them on every
laptop in the room.

This is why players can't cheat from the browser: answers and passwords sit
in tables they can't read. They only see things through "public" views that
show what their room has been given.

### The code, in short

| Folder | What is in it |
|---|---|
| `src/app/` | One folder per screen: `table` (the desk), `lock`, `device`, `folder`, `interviews`, `requests`, `map`, `timeline`, `accusation`, `scoreboard`, `manager`, `login`… |
| `src/modules/` | One folder per tool (files, locks, devices, interviews, map, scenes, timeline, evidence, bag, pinboard, requests, slides, standings, accusation). `registry.ts` lists them. A tool's manager tab comes from its `module.ts`. |
| `src/components/` | The pieces screens are built from. `admin/` is the manager area. `desk/` is the desk for each theme. |
| `src/lib/` | Shared helpers: `theme.ts`, `words.ts` (each theme's words), `supabase/` (the database connection). |
| `supabase/` | The database: `schema-vNN.sql` changes, `case-NN-seed.sql` stories, and the Python builders. |
| `scripts/db/` | The Docker test database and its tests. |
| `docs/` | Every document: case packs, the volunteer rule book, plans, and this manual. |
| `public/` | Pictures, sounds and the filmed front-door frames. |
| `assets-src/` | Raw 3D models. Not on GitHub (they are too big, and their licences forbid sharing them as files). |

---

## 2. Run it on your computer

You need: Node.js, Git and Python 3. For the test database you also need
Docker Desktop, or PostgreSQL installed on this computer (§6).

1. Open a terminal in `E:\Mysterynights`.
2. The first time only, install the parts:

   ```bash
   npm install
   ```

3. Make sure `.env.local` exists. It has two lines, from Supabase →
   Project Settings → API:

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```

   `.env.example` shows the shape. Never put these in a chat or commit them.

4. Start it:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000.

To see the two Indian looks without signing in, open
http://localhost:3000/sample/temple or http://localhost:3000/sample/station.
They use made-up text, and only work on your computer.

Your computer talks to the **real** Supabase database. Anything you change
on `/manager` locally changes the live stories too.

**"Another next dev server is already running."** One is already open. Use
http://localhost:3000, or stop the old one with the PID it prints:

```bash
taskkill /PID <the number> /F
```

If a page looks old after you changed the code, stop the server and start
it again.

---

## 3. Save your work to GitHub, and put it live

`master` is the live branch. Whatever is on `master` on GitHub is what the
website shows, a few minutes after you push.

### Every time

```bash
git status
```

Look at the list. It's everything you changed. Then:

```bash
git add docs/case-03 supabase/case-03-seed.sql
```

Name the files or folders you mean to save. (`git add .` saves everything
that changed, so check `git status` first.)

```bash
git commit -m "Write the first three slides of case 03"
```

The message says what changed, in a sentence.

```bash
git push origin master
```

That puts it on GitHub, and Vercel starts building the new version. Watch
it at vercel.com → the mysterynights project → Deployments. When it says
Ready, the site has it.

### Good habits

- Run `git status` before you start and after you finish.
- Commit small and often. A commit is a save point you can go back to.
- Push when a piece works. An unpushed commit is only on this computer.
- Never commit `.env.local`, passwords, or anything in `assets-src/`.
- Big files (over 50 MB) can't go on GitHub. 3D models go in
  `assets-src/`, which Git ignores.
- If a page still looks old after a deploy, press Ctrl+Shift+R. That
  reloads it without the browser's saved copy.

### Work you're not sure about

Make a branch, so `master` stays safe:

```bash
git switch -c try-new-ending
```

Commit there as usual. Push it with `git push -u origin try-new-ending`. It
won't go live. When it's good:

```bash
git switch master
git merge try-new-ending
git push origin master
```

### Going back

- See the history: `git log --oneline -20`
- Throw away changes to one file you haven't committed:
  `git restore path/to/file`
- Undo a commit that's already pushed, safely (it adds a new commit that
  reverses it): `git revert <commit id>`

---

## 4. Write a story

There are two ways. Use both: write in markdown, build the seed, then check
and polish it in the manager.

| | Markdown + seed | The manager (`/manager`) |
|---|---|---|
| Where | `docs/case-NN/` files | The website, signed in as admin |
| Goes live | When you run the seed in Supabase | At once |
| On GitHub | Yes, so it's backed up and has history | No. Only in the database. |
| Best for | Writing: the prose, the slides, the interviews | Trying it, fixing a word on the night, pictures, positions on a map |

**Watch out:** if you fix something in the manager and then run the seed
again, the seed puts the old text back. Make the same fix in the markdown.

### A story's parts

| Part | What it is | Manager tab |
|---|---|---|
| Storyline | The case: title, blurb, theme, published or not | STORYLINES |
| Folders and pages | The files on the desk: people, places, records | FILES |
| Evidence | Clues inside files that players can pin | EVIDENCE |
| Interviews | A suspect's questions, answers and follow-ups | INTERVIEWS |
| Scenes | Floor plans with hidden spots to search | SCENES |
| Locks | Codes and words to crack | LOCKS |
| Devices | Phones and laptops: messages, mail, calls, notes, files | DEVICES |
| Map | Places, and what is in each | MAP |
| Timelines | Moments a team puts in order | TIMELINES |
| Slides | The story itself, told in beats. Each says what arrives with it. | BUILDER → slides |
| Requests | The request desk menu: what a team can ask for, and the answer | BUILDER → requests |
| Rules | When X happens, if Y, do Z | BUILDER → rules |
| Look, points, ending | The theme and its words, the scoring, who did it | BUILDER |
| Switches | Which tools a case uses | SWITCHES |

### Write it in markdown

Copy the shape of `docs/case-03/`. The builder reads these files:

| File | What goes in it |
|---|---|
| `files/NN-name.md` | One folder each, with its pages and its interview |
| `07-requests.md` | The request desk |
| `08-slide-story.md` | The slides |
| `locks.py` | The locks. `03-locks.md` is the same list for you to read. |
| `04-evidence.md` | The clues in the evidence drawer |
| `05-devices.md` | Phones and laptops |
| `06-map-and-timeline.md` | For you to read: the map, the places and the timelines. Make these in the manager. |
| `answer-key.md` | The answers. The builder takes the ending from here. |

The rest (`00-story-bible.md`, `10-run-book.md` and so on) are for you and
the volunteers. The builder doesn't read them.

Falling Star (`docs/case-02/`) is older. Its locks, clues and devices are
lists inside `supabase/build-case-02-seed.py`, and its `09-answer-key.md` is
written by that builder, so don't edit it.

#### A folder (`files/10-name.md`)

```markdown
# Folder — Morgan, Victoria

- **Title:** Morgan, Victoria
- **Subject:** Head of Operations
- **Kind:** person
- **Cover label:** PERSONNEL · OPS-01
- **Suspect:** yes
- **Interview group:** heads
- **Figure image:** /interview/morgan-figure.png

A note to yourself about this person. The builder skips it.

---

## Page 1 — Service record

The words on the first page.

## Page 2 — Personnel summary

The words on the second page.

## Interview

Intro: She's already sitting down when you walk in.

### Q — When did you last talk to the President?
"Tuesday night. I called him."
- R: What was the call about? → "I wanted him to hear it from me."
- R: How did he sound? → "He never lets anything show."

### Q (held) — Where was Director Carter traveling?
"Ask Daniel. It was his trip."
```

- `Kind` is `person` or anything else (a place, a record).
- `### Q —` is a question on the list. `### Q (held) —` stays off the list.
  Only a team who already knows enough to type it can ask it.
- `- R: what they say → what comes back` is a follow-up. The arrow is
  `→` with a space each side.

Under a question you can also write these lines. The builder for Platform 9
reads them:

| Line | What it does |
|---|---|
| `- Needs: The briefcase · flag act3` | The answer waits until the team has all of these |
| `- Priority: 2` | This answer wins over a lower one when both match |
| `- Shows: Slide 15` | Asking it shows this slide |
| `- Gives: The waybill` | Asking it hands this over |
| `- Keywords: limp, knee` | Extra words that lead to this question |

The manager's INTERVIEWS tab can't edit these yet. Change them in the
markdown.

#### A slide (`08-slide-story.md`)

```markdown
## Slide 7 — The address

- **Fires:** lock: The trace
- **Releases:** The house · The door
- **Turns the round:** yes
- **Interviews:** 2
- **Status:** draft

---

The words the players read, exactly as they will see them.
```

- **Fires:** `start`, `ready`, or `lock: <the lock's exact title>`.
- **Releases:** folders, locks and devices by their exact titles, with
  ` · ` between them. Leave the line out when nothing arrives.
- **Turns the round:** `yes` starts a new arc. Interviews are counted per arc.
- **Interviews:** how many interviews that arc gives. Leave it out for one.
- **Opens the accusation:** `yes` on the slide that asks for a name.
- **Status:** `draft` or `approved`.
- Slides with the same trigger play one after another.

#### A request (`07-requests.md`)

```markdown
## Request — Ask what Director Cole was suspended for

- **Answer:** granted
- **Available from:** Slide 12
- **After:** Request the personnel file on Ethan Cole
- **Releases:** Console C-06
- **Status:** draft

---

What the desk says back.
```

- The heading after `Request —` is the menu wording.
- **Answer:** `granted` or `denied`. A refusal is a real answer. Write it
  like one.
- **Available from:** keeps it hidden until that slide has played.
- **After:** keeps it hidden until another request has been made.
- **Interview:** a person's folder title, when the request is an interview.
- **Counts as:** `file`, for things rationed one per arc.

#### Unfinished bits

Write `⟨OPEN: what is missing⟩` anywhere. The builder keeps it, lists every
one when it finishes, and a lock whose answer is open can't be opened.

### Pictures

- **In the manager:** drop a picture on an image field. It goes to the
  Supabase storage bucket `dossier`.
- **In markdown:** put the file in `public/` (for example
  `public/interview/morgan-figure.png`) and write the path without
  `public`: `/interview/morgan-figure.png`. Push it, so the live site has it.

### Before a room plays it

1. In `/manager` → BUILDER → **CHECK AND TEST**. The checker lists anything
   broken: a slide releasing something that doesn't exist, a lock nothing
   gives out, a request that can never appear.
2. Open a test room and play it through. Test rooms stay out of the
   standings.
3. Publish the storyline only when it's ready. Unpublished, only you can
   open it.

---

## 5. Write a case seed (seed.sql)

The seed is the SQL that puts a whole story into the database. **Don't write
it by hand.** A Python builder writes it from your markdown.

### A new case

1. Copy the folder `docs/case-03/` to `docs/case-04/`. Empty the files and
   write your own.
2. Copy the builder `supabase/build-case-03-seed.py` to
   `supabase/build-case-04-seed.py`.
3. At the top of the new builder, change:
   - `DOCS` and `OUT`, to say `case-04`.
   - `STORYLINE_ID`, and the start of the id in `uid()`: change `0c3a` to
     `0c4a` in both. Every row in the case gets its id from this. **Two
     cases must never share a start**, or one overwrites the other.
   - `TITLE`, `BLURB`, `THEME` (`noir`, `cyber_cia`, `pichwai` or `bazaar`),
     `MAP_IMAGE` and `SORT_ORDER`.
   - `CULPRIT`: the exact title of that person's file.
   - `ACT_SLIDES`: which slide opens each act.
   - `LOCK_IMAGES`: a picture for a lock, or leave it as `{}`.
4. Search the rest of the builder for "Platform 9", "Rao" and "Menon", and
   change or remove those lines.
5. Write your locks in `docs/case-04/locks.py`:

   ```python
   LOCKS = [
       {
           "title": "The door",          # exact title, used in Releases
           "solution": "190372",          # the answer
           "max_attempts": 10,            # tries before it stays shut
           "prompt": "Six digits on the keypad beside the door.",
           "success_text": "The door opens.",
       },
   ]
   ```

6. Write the devices in `05-devices.md`. Platform 9's show the shape.

### Build it

```bash
python supabase/build-case-04-seed.py
```

It writes `supabase/case-04-seed.sql`. It prints every `⟨OPEN⟩` gap and
anything it couldn't match, like a slide releasing a title that doesn't
exist. Fix those in the markdown and build again.

### Test it

Two tests (§6 says how to start the test database):

```bash
npm run db:golden
```

It must end with **matches**. This plays Falling Star's night, to show
nothing old broke.

```bash
node scripts/db/bundle.mjs --test
```

This loads every story and runs the story checker on each. Add your seed to
the `stories` list in `scripts/db/bundle.mjs` first. It must say
**0 to fix**.

### Put it in the live database

1. Open Supabase → your project → **SQL Editor** → New query.
2. Open `supabase/case-04-seed.sql`, copy all of it, paste it in, and press
   **Run**.
3. It should say "Success". Every row has a fixed id, so running it again
   updates the case. It never makes a copy.
4. Open `/manager` → STORYLINES. The case is there, unpublished.

Then commit and push the markdown, the builder and the seed (see §3).

**Rules for a seed:**

- Edit the markdown and rebuild. Never edit `case-NN-seed.sql` itself: the
  next build overwrites it.
- Only run seeds in the Supabase SQL editor. Players can't.
- A new database must have every `schema-vNN.sql` before a seed will run.

---

## 6. Change the database

Read `docs/architecture/03-database-workflow.md` first. In short:

1. Find the highest `supabase/schema-vNN.sql` number. Use the next one.
   (v32 and v53 were used twice, so check.)
2. Write it so it can run twice: `create table if not exists`,
   `create or replace function`, `add column if not exists`.
3. `npm run db:golden`. It must say **matches**, or the
   only difference must be the one you meant. If you meant it:
   `npm run db:accept`, and commit `scripts/db/golden/expected.json`.
4. Only then run it in the Supabase SQL editor.
5. Commit and push it.

One person (or one Claude session) works in `supabase/` at a time.

### The test database

It is a throwaway copy on your computer. It never touches Supabase.

- **With Docker:** start Docker Desktop. That's all.
- **Without Docker:** use the PostgreSQL that is installed here. In
  PowerShell, once per window:

  ```powershell
  $env:MN_PG_BIN = "D:/Program Files/Postgresql/bin"
  ```

  It starts a small server of its own in the temp folder. Your own
  PostgreSQL databases are not touched.

### If the Supabase project is paused or gone

Supabase pauses a free project that nobody uses for a week. Nobody can sign
in until it's restored, here or on the live site.

1. Open supabase.com → your project → **Restore project**. Wait a few
   minutes. Everything comes back: accounts, stories, pictures.
2. If there is no Restore button, see whether the page offers a **backup to
   download**. Take it and keep it safe, before anything else.
3. Only if it can't be restored, start again in a new project:
   1. Make the project in Supabase.
   2. On your computer:

      ```bash
      npm run db:bundle
      ```

      It writes a few numbered files in `supabase/new-database/`: the whole
      database first, then each story.
   3. In the SQL editor, paste and run them **in number order**. Leave out a
      story you don't want.
      An old sample called *The Long Hour* comes with them. Unpublish it or
      delete it in STORYLINES before players sign in.
   4. Authentication → Providers: turn on Email and Google. Authentication →
      URL Configuration: add `http://localhost:3000/auth/callback` and your
      live site's `/auth/callback`.
   5. Put the new address and key in `.env.local`, and in Vercel → Settings →
      Environment Variables. Then redeploy.
   6. Sign in to the app once, then make yourself the manager. Use your own
      email:

      ```sql
      insert into public.admins (user_id, note)
      select id, 'game manager' from auth.users where email = 'you@example.com'
      on conflict (user_id) do nothing;
      ```

   What is lost this way: accounts, past nights, pictures added in the
   manager, and any words changed only in the manager.

**Never run the `new-database` files on a project that already has the
game.** They replay old steps.

Switching the story engine back to the old one, if the rules engine
misbehaves on a night:

```sql
update public.app_settings set progression_engine = 'v1';
```

`'rules'` turns it back on.

Do the same for the standings, if the points look wrong. `'ledger'` turns it
back on:

```sql
update public.app_settings set scoring_engine = 'v1';
```

---

## 7. Run a night

- **Volunteers:** give each one `docs/event/rule-book.md`. It's every step,
  from sign-up to the accusation.
- **You, on `/manager`:**
  - **STORYLINES:** publish the case (or leave it unpublished and open rooms
    yourself).
  - **CASES IN PLAY:** every room, who is in it, what it has been given, and
    starting the hall.
  - **SWITCHES:** turn tools on or off for a case.
- **The front door:** STORYLINES also says which world the landing page
  shows. It's stored as `app_settings.landing_theme`.
- **The scoreboard:** `/scoreboard`, for the projector.

Each case has its own run book and answer key: `docs/case-02/10-run-book.md`
and `09-answer-key.md`, or `docs/case-03/10-run-book.md` and
`answer-key.md`. Volunteers can read the run book. Only you read the answers.

**A few days before:** open the live site and sign in, so you know Supabase
hasn't paused.

---

## 8. Themes and the filmed front doors

There are four themes: `noir` (1947 · paper and fog), `cyber_cia` (CIA ·
terminal), `pichwai` (Old India) and `bazaar` (Modern India).

- **Colours and fonts:** `src/app/globals.css` and `src/app/themes/*.css`.
- **Each theme's words** (what a lock or a file is called):
  `src/lib/words.ts`.
- **Desks:** `src/components/desk/` (`NoirDesk`, `CyberDesk`, `StationDesk`,
  `TempleDesk`). `DeskScreen.tsx` picks one per theme.
- **Interviews and the request desk:** Old India and Modern India have their
  own, in `src/components/interview/` and `src/components/requests/`.
- **Preview any theme:** `/preview/theme` (admins).
- **A case's own look:** BUILDER → the look. It's stored as data in
  `themes`.

### The Indian front doors

They're 3D scenes, filmed frame by frame and played as you scroll.

- The frames are in `public/themes/bazaar/rahasya/opening/` and
  `public/themes/pichwai/opening/`.
- The scene scripts are in `docs/themes/indian/film/`. Its `README.md` has
  the steps to film them again.
- The raw models go in `assets-src/bazaar/` and `assets-src/pichwai/`. They
  are never on GitHub and never in `public/`.
- **Licences:** most models are CC-BY. Each one's credit is in
  `docs/themes/indian/README.md`. CC-BY means the credit must be shown to
  players somewhere, for example on a credits screen. That screen doesn't
  exist yet.

---

## 9. The database, table by table

About 70 tables. They fall into four groups:

- **Story content:** what you write. Every night reads it.
- **Devices, scenes and the map:** story content for those tools.
- **Play:** what one room did on one night.
- **People and settings:** accounts, admins, the house settings.

Table names are as in Postgres. The lines show which table points at which.

### Story content

A case, and the pieces it is made of:

```mermaid
erDiagram
  themes ||--o{ storylines : "styles"
  storylines ||--o{ folders : has
  storylines ||--o{ locks : has
  storylines ||--o{ devices : has
  storylines ||--o{ floor_plans : has
  storylines ||--o{ timelines : has
  storylines ||--o{ places : has
  storylines ||--o{ characters : has
  storylines ||--o{ story_items : "every item"
  storylines ||--o{ story_rules : "when-if-then"
  storylines ||--o{ storyline_interview_groups : has
  storylines ||--o{ storyline_solutions : "who did it"
  storylines ||--|| accusation_config : has
  storyline_solutions }o--|| folders : "culprit"
```

What is inside a folder:

```mermaid
erDiagram
  folders ||--o{ folder_pages : pages
  folders ||--o{ evidence : clues
  folders ||--o{ interview_questions : "interview"
  interview_questions ||--o{ interview_replies : "follow-ups"
```

The slides, and what each one releases:

```mermaid
erDiagram
  storylines ||--o{ storyline_beats : "slides"
  storyline_beats }o--o| locks : "fires on"
  storyline_beats ||--o{ beat_folder_releases : releases
  storyline_beats ||--o{ beat_lock_releases : releases
  storyline_beats ||--o{ beat_device_releases : releases
  storyline_beats ||--o{ beat_plan_releases : releases
  beat_folder_releases }o--|| folders : ""
  beat_lock_releases }o--|| locks : ""
  beat_device_releases }o--|| devices : ""
  beat_plan_releases }o--|| floor_plans : ""
```

The request desk, and what a granted request releases:

```mermaid
erDiagram
  storylines ||--o{ storyline_requests : "request menu"
  storyline_requests }o--o| storyline_beats : "available from"
  storyline_requests }o--o| storyline_requests : "after"
  storyline_requests }o--o| folders : "interview with"
  storyline_requests ||--o{ request_folder_releases : releases
  storyline_requests ||--o{ request_lock_releases : releases
  storyline_requests ||--o{ request_device_releases : releases
  request_folder_releases }o--|| folders : ""
  request_lock_releases }o--|| locks : ""
  request_device_releases }o--|| devices : ""
```

- **storylines:** one row per case.
- **storyline_beats:** the slides.
- **story_items:** one row for every folder, lock, device, scene and
  timeline. Newer code releases things through this one table. The `beat_*`
  and `request_*` release tables are the older way. They're kept in step.
- **story_rules:** WHEN something happens, IF conditions, THEN actions. A
  rule is data, never code.
- **match_synonyms:** other words that count as the same word, when an
  interview question or an answer is matched.

### Devices, scenes and the map

```mermaid
erDiagram
  places ||--o{ folders : "in"
  places ||--o{ locks : "in"
  places ||--o{ devices : "in"
  places ||--o{ floor_plans : "in"
  places ||--o{ timelines : "in"
  places ||--o{ story_items : "in"
  places }o--o| storyline_beats : "closes after"

  devices ||--o{ device_threads : chats
  device_threads ||--o{ device_messages : messages
  devices ||--o{ device_emails : mail
  devices ||--o{ device_calls : calls
  devices ||--o{ device_notes : notes
  devices ||--o{ device_files : files

  floor_plans ||--o{ floor_plan_hotspots : "hidden spots"
  timelines ||--o{ timeline_events : moments
```

### A night of play

A room, its team, and what they name and pin:

```mermaid
erDiagram
  storylines ||--o{ sessions : "played as"
  players ||--o{ sessions : "opened"
  sessions ||--o{ session_members : team
  players ||--o{ session_members : ""
  players }o--o| sessions : "current room"
  sessions ||--o{ accusations : "names"
  accusations }o--|| folders : "named"
  sessions ||--o{ pins : "pinboard"
  pins }o--o| evidence : ""
  sessions ||--o{ pin_connections : "strings"
  pin_connections }o--|| pins : "a and b"
```

What a room has been given:

```mermaid
erDiagram
  sessions ||--o{ session_beats : "slides landed"
  session_beats }o--|| storyline_beats : ""
  sessions ||--o{ session_access : "folders"
  sessions ||--o{ session_lock_access : "locks"
  sessions ||--o{ session_device_access : "devices"
  sessions ||--o{ session_floor_plan_access : "scenes"
  sessions ||--o{ session_item_access : "items"
  sessions ||--o{ session_requests : "asked"
  session_requests }o--|| storyline_requests : ""
  sessions ||--o{ session_interview_picks : "interviews"
  session_interview_picks }o--|| folders : ""
  sessions ||--o{ session_bag : "the bag"
```

What a room did, and its score:

```mermaid
erDiagram
  sessions ||--o{ session_ready : "READY presses"
  sessions ||--o{ session_events : "what happened"
  sessions ||--o{ session_flags : flags
  sessions ||--o{ session_rules_fired : "rules fired"
  session_rules_fired }o--|| story_rules : ""
  sessions ||--o{ player_lock_attempts : "lock tries"
  sessions ||--o{ player_hotspot_attempts : "searches"
  sessions ||--o{ session_timeline_attempts : "timeline tries"
  sessions ||--o{ session_points : "points ledger"
  sessions ||--o| session_scores : "score"
```

One player's own progress:

```mermaid
erDiagram
  players ||--o{ interview_asked : "questions asked"
  interview_asked }o--|| interview_questions : ""
  players ||--o{ interview_replies_seen : ""
  interview_replies_seen }o--|| interview_replies : ""
  players ||--o{ player_lock_progress : "locks"
  players ||--o{ player_device_progress : "devices"
  players ||--o{ player_note_progress : "notes"
```

- **sessions:** one row per room (a team playing a case).
- **session_\*:** what that room has: what arrived, what was asked, its
  points.
- **player_\*:** one player's own progress. A few `player_*_access` tables
  are from before rooms were shared. They're old, and kept for now.

### People and settings

```mermaid
erDiagram
  auth_users ||--|| players : "is"
  auth_users ||--o| admins : "may be"
  auth_users ||--o{ app_settings : "last changed"
  auth_users ||--o{ session_scores : "adjusted"
```

- **auth.users:** Supabase's own sign-in table. It's drawn as `auth_users`.
- **players:** made by a trigger when someone signs up.
- **admins:** who can open `/manager`. Add yourself or a helper here (in
  the SQL editor) to give manager access.
- **app_settings:** one row: the front door's theme, which story engine
  runs, and the other house switches.

### Views players read

Players never read the answer tables directly. They read views like
`locks_public` and `devices_public`, which show only what their room has
been given, with no answers in them. `npm run db:golden` runs a leak test
that fails if a player can read any answer.

---

## 10. When something goes wrong

| What you see | What to do |
|---|---|
| Nobody can sign in, or "Failed to fetch" | Supabase is paused. See §6, "If the Supabase project is paused or gone". |
| A page looks old after a push | Wait for Vercel to say Ready. Then Ctrl+Shift+R. |
| "Hydration failed" on your computer | Usually an old dev server. Stop it and start `npm run dev` again. |
| A slide doesn't fire | Supabase → Table Editor → `session_events`, filtered by the room's id. It lists what happened in that room, in order. (The manager doesn't show this yet.) |
| A case has a broken look | `update public.storylines set theme_id = null where title = 'The case title';` |
| The live site broke after a push | Vercel → Deployments → the one before → Promote. |
| A seed fails in the SQL editor | Read the error line. Often a migration hasn't been run yet, or a title in `Releases` doesn't match. |
| `db:golden` says something differs | Read `scripts/db/golden/latest.json` next to `expected.json`. Only accept it if you meant the change. |
| The rules engine misbehaves on a night | `update public.app_settings set progression_engine = 'v1';` |
| The front door shows the wrong world | `/manager` → STORYLINES: check the front door setting. |
| `git push` is refused | Someone pushed first. `git pull`, then push again. |

---

## 11. Where everything is

| Thing | Where |
|---|---|
| Live site | Vercel → mysterynights |
| Code and history | github.com/AnnikaMdk/Mysterynights |
| Database, sign-ins, pictures | Supabase → the project → Table Editor, SQL Editor, Storage |
| Keys for your computer | Supabase → Project Settings → API, into `.env.local` |
| Volunteer steps | `docs/event/rule-book.md` |
| Database workflow | `docs/architecture/03-database-workflow.md` |
| How the engine was planned | `docs/architecture/01` to `05` |
| A case's pack | `docs/case-01/`, `docs/case-02/`, `docs/case-03/`, `docs/story-b/` |
| What works today | `docs/STATUS.md` |
| How the code fits together | `docs/AGENT-GUIDE.md` |
| Theme credits and filming | `docs/themes/indian/` |
