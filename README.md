# Mystery Nights

A multiplayer investigation game. The game manager writes case files; players
read them page by page and work the connections out on a cork pinboard strung
with red thread.

Next.js 16 (App Router) · Tailwind CSS v4 · Supabase (Postgres + Auth + Realtime
+ Storage) · deployable to Vercel.

---

## Setup

### 1. Database

In the Supabase dashboard → **SQL Editor → New query**, run these in order:

1. [`supabase/schema.sql`](supabase/schema.sql) — tables and seed data
2. [`supabase/schema-v2.sql`](supabase/schema-v2.sql) — accounts, admins,
   evidence, Storage bucket, and the real RLS policies

Both are idempotent, so re-running them is safe.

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
| `/pinboard`      | Cork board — pin evidence and notes, tie red thread between them   |
| `/profile`       | Your operative record and case activity                            |
| `/manager`       | Admin only: build files, grant access, write evidence              |

## Running a game

1. **Control Room → Files** — make a file, give it pages. Each page is a heading,
   the information itself, and an optional photograph. That's what players read.
2. **Control Room → Evidence** — write clues and attach each to a file. Players
   who have that file will find them in their pinboard's evidence drawer.
3. **Control Room → Access** — flip a switch to release a file to a player. It
   lands on their desk immediately; no refresh, no reload.

Players pin evidence, add their own notes, drag things around, and tie threads
between them. Their board is private to them and persists across devices.

## Data model

```
auth.users ──── players ──┬── player_access ──── folders ──┬── folder_pages
                          │                                └── evidence
                          ├── pins ──── pin_connections         │
                          └────────────────┘                    │
                                    └── pins.evidence_id ───────┘
admins ──── auth.users
```

- `players.user_id` links a profile to a real account; a database trigger
  creates the row on signup, for email and Google alike.
- `is_admin()` reads the `admins` table and is what every admin-only policy
  checks. Adding yourself is a deliberate SQL step, not something the app can do.
- `pins.x` / `pins.y` are pixels in a fixed 1800×1150 board space, written once
  per drag (on drop, not per frame).

## Security

RLS enforces all of it, so the browser key can't be used to get around anything:

- Players only see folders, pages, and evidence for files granted to them.
- A player's pins and threads are visible only to that player.
- Only admins can write folders, pages, evidence, or access grants.
- Storage: anyone can read the `dossier` bucket (so images render), admins can
  write anywhere in it, and players can only write under `players/<their-uid>/`.

## Notes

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
