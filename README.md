# Mystery Nights

A multiplayer investigation game. The game manager writes case files; players
read them page by page and work the connections out on a pinboard strung
with red thread.

Next.js 16 (App Router) · Tailwind CSS v4 · Supabase (Postgres + Auth + Realtime
+ Storage) · deployable to Vercel.

---

## Setup

### 1. Database

In the Supabase dashboard → **SQL Editor → New query**, run these **in order**.
Each one builds on the last, and every one is idempotent, so re-running them is
safe.

| # | File | What it adds |
| --- | --- | --- |
| 1 | [`schema.sql`](supabase/schema.sql) | Tables and seed data |
| 2 | [`schema-v2.sql`](supabase/schema-v2.sql) | Accounts, admins, evidence, Storage bucket, the real RLS |
| 3 | [`schema-v3.sql`](supabase/schema-v3.sql) | Storylines and sessions — the board moves from the player to the case |
| 4 | [`schema-v3b.sql`](supabase/schema-v3b.sql) · [`v3c`](supabase/schema-v3c.sql) · [`v3d`](supabase/schema-v3d.sql) | Policy repairs on top of v3 |
| 5 | [`schema-v4.sql`](supabase/schema-v4.sql) | Badges, minted at signup |
| 6 | [`schema-v4b.sql`](supabase/schema-v4b.sql) | Rebuilds the `players` policies (fixes "can't read your profile") |
| 7 | [`schema-v5.sql`](supabase/schema-v5.sql) | Floor plans and searchable hotspots |
| 8 | [`schema-v6.sql`](supabase/schema-v6.sql) | Locks — ciphers, keypads, combination cases |
| 9 | [`schema-v7.sql`](supabase/schema-v7.sql) | The accusation, and the answer it's scored against |

Then, optionally, [`case-01-seed.sql`](supabase/case-01-seed.sql) for the worked
example case — *The Hour Hand Lies*, whose game manager's pack is in
[`docs/case-01/`](docs/case-01/).

### 2. Auth providers

**Authentication → Providers**: enable **Email** and **Google**.

Under **Authentication → URL Configuration**, add these redirect URLs:

```
http://localhost:3000/auth/callback
https://your-app.vercel.app/auth/callback
```

### 3. Make yourself the admin

Sign in to the app once so your account exists, then run the last block of
`schema-v2.sql` (edit the email first if it isn't `anikruthim@gmail.com`):

```sql
insert into public.admins (user_id, note)
select id, 'game manager' from auth.users where email = 'you@example.com'
on conflict (user_id) do nothing;
```

Sign out and back in, and the **Control Room** appears in the menu.

### 4. Environment variables

`.env.local` is already filled in for the `ifrbvpedtdvzrdrvsbup` project. It is
gitignored, so **Vercel needs these set in the dashboard** (Project → Settings →
Environment Variables):

| Variable                        | Value                                      |
| ------------------------------- | ------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`      | `https://ifrbvpedtdvzrdrvsbup.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your `sb_publishable_…` key                |

Both are safe to expose in the browser — RLS is what protects the data. There is
no service-role key anywhere in this app, so there is nothing else to configure.

### 5. Run it

```bash
npm run dev
```

---

## The screens

| Route            | What it is                                                        |
| ---------------- | ----------------------------------------------------------------- |
| `/`              | Start screen — Vanta fog, the clock stopped at 3:14, Enter / Quit  |
| `/login`         | Email or Google, sign in and register                              |
| `/table`         | The desk. Files you've been granted, arriving live over Realtime   |
| `/folder/[id]`   | The dossier, page by page, with a CSS 3D page turn                 |
| `/pinboard`      | The board — pin evidence and notes, tie red thread between them    |
| `/accusation`    | One name and one reason. Private until it's called in               |
| `/profile`       | Your operative record and case activity                            |
| `/manager`       | Admin only: build files, grant access, write evidence              |

## Running a game

1. **Control Room → Files** — make a file, give it pages. Each page is a heading,
   the information itself, and an optional photograph. That's what players read.
2. **Control Room → Evidence** — write clues and attach each to a file. Players
   who have that file will find them in their pinboard's evidence drawer.
3. **Control Room → Cases in play** — flip a switch to release a file, a scene
   or a lock. It lands on every desk in that case immediately; no refresh, no
   reload. The same panel shows who is stuck on which lock, and hands out extra
   attempts one player at a time.
4. **Control Room → Cases in play → The accusation** — the ending. See below.

Everyone on a case shares one board. They pin evidence, add notes, drag things
around and tie threads between them, and each other's changes arrive live.

### The accusation

The ending runs in four stages, and you move between them by hand:

| Stage | What happens |
| --- | --- |
| **Not asked** | Where every case starts. Nothing on the desk. |
| **Ask the room** | The call appears on every desk. Each player writes one name and one reason. Nobody can see anyone else's, and they can keep amending. |
| **Call it in** | Everybody's answer, at once, on every screen. Nobody can change theirs now. **The app says nothing about who is right.** |
| **Settle the case** | Press this *after* the last lock is open. Only now does the app name the culprit and mark who had them. |

That third stage matters. The accusation comes before the last lock, and a tick
in the margin at that point throws the ending away — so nothing on a player's
screen scores anything until you settle.

To make it work for a case you've written yourself, two things:

- Tick **CAN BE ACCUSED** on each suspect's file. Second interviews are person
  files too, and you don't want both halves of one suspect on the list.
- Set **WHO DID IT** on the storyline. Leave it blank and the reveal still
  works — the app simply scores nothing and stays quiet, which is also what
  happens when somebody types a name instead of picking one.

## Data model

```
storylines ──┬── folders ──┬── folder_pages        storyline_solutions
             │             └── evidence            (the answer, admin-only)
             ├── floor_plans ──── floor_plan_hotspots
             ├── locks
             └── sessions ──┬── session_members ──── players ──── auth.users
                            ├── session_access / _floor_plan_ / _lock_
                            ├── pins ──── pin_connections
                            └── accusations
admins ──── auth.users
```

- A **session is the case and the board at once.** Everything a group shares —
  pins, threads, what's been released, the accusation — hangs off it.
- `players.user_id` links a profile to a real account; a database trigger
  creates the row on signup, for email and Google alike.
- `players.current_session_id` is which case someone is on *now*.
  `session_members` keeps a row behind when they're moved off, so read the
  first for "who's here" and the second for "who has ever been here".
- `is_admin()` reads the `admins` table and is what every admin-only policy
  checks. Adding yourself is a deliberate SQL step, not something the app can do.
- `pins.x` / `pins.y` are pixels on an unbounded board, written once per drag
  (on drop, not per frame).

## Security

RLS enforces all of it, so the browser key can't be used to get around anything:

- Players only see folders, pages, and evidence released to their case.
- Pins and threads are visible to everyone on that case, and nobody else.
- Only admins can write folders, pages, evidence, or access grants.
- Storage: anyone can read the `dossier` bucket (so images render), admins can
  write anywhere in it, and players can only write under `players/<their-uid>/`.

**No answer ever reaches a browser.** Three separate puzzles follow the same
rule, and it's worth keeping for anything new:

| The answer lives in | Players read | They ask via |
| --- | --- | --- |
| `locks.solution` | `locks_public` | `try_lock()` |
| `floor_plan_hotspots.is_correct` | label and region only | `search_hotspot()` |
| `storyline_solutions.culprit_folder_id` | *nothing* | `settle_case()` |

Each of those tables has no player `SELECT` policy at all. The functions are
`SECURITY DEFINER`, so they re-check access themselves — bypassing RLS is the
whole point of them, which means they can't lean on it.

`accusations` adds one more rule: you can always read your own, and everyone
else's only once the manager has called it in. `was_correct` is written by
`settle_case()` and by nothing else — the update policy explicitly refuses a
row where a player has set it.

## Notes

- **Planned event mode:** make the shared pinboard read-only for players by
  default. The game manager retains full control and may nominate one or more
  team scribes to add, move, edit, and remove pins. This keeps hosted events
  orderly and reduces Realtime traffic.
- **The page turn is hand-rolled**, not `react-pageflip`. That package targets
  React 17; under React 19 it duplicates its children and never unhides the
  first page. `FileBook.tsx` does it with CSS 3D instead — no dependency, and
  the paper curl is ours to art-direct.
- **Custom CSS lives in `@layer components`.** Tailwind v4 puts utilities in a
  cascade layer, and unlayered CSS beats layered CSS regardless of specificity —
  an unlayered `.paper { position: relative }` will silently override a `fixed`
  utility on the same element.
- Motion respects `prefers-reduced-motion` throughout, and fog / grain /
  page-turn / transitions can each be switched off in the field-kit menu.
