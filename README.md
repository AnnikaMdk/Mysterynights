# Mystery Nights

A multiplayer investigation game. Players get handed dossiers by a game manager,
read them page by page, and work the connections out on a cork pinboard strung
with red thread.

Next.js (App Router) · Tailwind CSS v4 · Supabase (Postgres + Auth + Realtime) ·
deployable to Vercel.

---

## 1. Set up the database

Everything lives in one file. In the Supabase dashboard:

**SQL Editor → New query → paste [`supabase/schema.sql`](supabase/schema.sql) → Run.**

That creates the tables, the RLS policies, the Realtime publication, and a set of
dummy players, folders and pages so there's something to look at. It's idempotent —
re-running it is safe.

## 2. Create your manager account

**Authentication → Users → Add user** (email + password, "auto confirm" on).

That's the login for `/manager`. Players don't have accounts in v1.

## 3. Environment

`.env.local` is already filled in for the `ifrbvpedtdvzrdrvsbup` project. For a
different project, copy `.env.example` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
```

Both are safe in the browser. There is no service-role key anywhere in this app.

## 4. Run it

```bash
npm run dev
```

---

## The loop

| Route            | What it is                                                              |
| ---------------- | ----------------------------------------------------------------------- |
| `/`              | Start screen — Vanta fog, the stopped clock, Enter / Quit, settings menu |
| `/profile`       | Name intake → a row in `players`, kept in localStorage                   |
| `/table`         | The desk. Folders you've been granted, live over Realtime                |
| `/folder/[id]`   | The dossier, page by page, with a CSS 3D page turn                       |
| `/pinboard`      | Cork board — drag pins, tie red thread between them                      |
| `/manager`       | Admin grid: who sees what. Auth-gated                                    |
| `/manager/login` | Manager sign-in                                                          |

**To see the realtime bit:** open `/table` as a player in one window and
`/manager` in another. Flip a switch — the folder lands on the desk without a
refresh.

## Data model

```
players ──┬── player_access ──── folders ──── folder_pages
          │
          ├── pins ──── pin_connections
          └──────────────┘
```

- `player_access` is the only thing the manager toggles.
- `pins.x` / `pins.y` are pixels in a fixed 1800×1150 board space, written once
  per drag (on drop, not per frame).
- `pin_connections` is one red thread between two pins.

## Filling in real content

For v1 this is direct table editing — **Table Editor → `folder_pages`**:

- `heading` — the banner across the top of the page
- `content` — the body text. Newlines are preserved; use `█` for redactions
- `image_url` — any public URL. Empty falls back to the scratched-out placeholder

Add a folder in `folders` (set `sort_order` to place it on the desk), then its
pages in `folder_pages` with `page_order` starting at 0.

## Known v1 limitations

Deliberate, per "auth hardening comes after the loop works":

1. **Players have no auth.** Identity is a `players` row id in localStorage.
   Anyone who copies that id becomes that player.
2. **`folders` and `folder_pages` are readable by anyone with the publishable
   key.** `player_access` gates the *UI*, not the *data* — a determined player
   could query the REST API directly and read a dossier they haven't been given.
   Fixing this properly means giving players real Supabase Auth accounts and
   scoping the select policies to `auth.uid()`.
3. **`pins` / `pin_connections` are world-writable.** Same root cause.

None of these matter for a trusted group around a table. All three close the
moment players get real accounts.

## Deploying to Vercel

Import the repo, set `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY` in project settings, deploy. No other config —
there's no server-side secret to manage.
