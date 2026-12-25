# Mystery Nights

Mystery Nights is a live, team-based detective game for halls, classrooms,
festivals and other shared events. Players sign in on their own laptops, work
in pairs, and examine a case through slides, files, evidence, interviews,
locks and devices. One or more managers run the night and control the pace
from the Control Room.

The app is built for an event, not just a browser puzzle. It keeps every team
in the same story, gives the manager ways to track progress, and releases case
items only when the database rules allow them.

**Stack:** Next.js 16, React 19, Tailwind CSS 4, Supabase Postgres, Supabase
Realtime and Vercel.

## How a night works

1. A manager creates or starts a case night.
2. Players sign in in teams of two.
3. The team opens its desk and follows story slides.
4. Players read case files, inspect evidence and move through the scene.
5. They open combination locks, unlock devices and search places.
6. They request records and interview people to find more clues.
7. The team makes and calls in an accusation.
8. The manager settles the case and marks the night as complete.

A team may see different tools for each case or theme. The database decides
which slides, files, locks, interviews and other items are available in that
room.

## What players can do

- Read story slides and case files
- Inspect evidence and build a timeline
- Open locks and unlock in-world devices
- Move through themed scenes and locations
- Interview suspects and sources
- Search places and submit requests
- Keep a map of discoveries
- Use the team bag and pinboard
- Make an accusation without seeing another team's answer
- View standings and the result of the settled case

## What the manager can do

The Control Room is at `/manager`. A manager can:

- Start, pause or advance a room
- Send slides and items to players
- Watch player and team progress
- Manage interviews, requests and evidence
- Edit a story with the case builder
- Change theme, entrance and house settings
- Check answers and settle cases
- Preview a theme or interface without changing the live house setting

Database rules protect answers and solutions. Players receive public views
and must pass through database functions such as `try_lock`,
`unlock_device`, `ask_interview`, `submit_request` and `settle_case`.

## Looks and cases

The same engine supports several looks and stories.

| Theme | Experience | State |
|---|---|---|
| `noir` | 1947 noir | Engine look; case 01 is complete but not being run |
| `cyber_cia` | CIA terminal | The theme used by *Falling Star* |
| `pichwai` | Old India / Temple | *The Temple Bell* draft |
| `bazaar` | Modern India / Station | The Modern India look; *Platform 9* is a draft |

| Case | Title | Status |
|---|---|---|
| Case 01 | *The Hour Hand Lies* | Complete, not being run |
| Case 02 | *Falling Star* | Complete and played on 24 October 2026 |
| Case 03 | *Platform 9* | Written as a draft; not ready for a hall |
| Story B | *The Temple Bell* | Short draft for proving the builder |

Story and answer documents are kept in `docs/case-*` and `docs/story-b`.
They contain spoilers and are not intended for players.

## How the app is built

The database runs the game. Next.js renders the experience and calls Supabase
functions, but it does not hold the game's secret answers.

- `src/app/` — player, manager and preview screens
- `src/components/` — shared screens and theme-specific interfaces
- `src/modules/` — files, evidence, interviews, locks, devices, maps,
  timelines, requests and other game tools
- `src/lib/` — theme, words, settings and Supabase helpers
- `supabase/` — schemas, database functions, case seeds and story builders
- `scripts/db/` — database reset and golden tests
- `docs/` — manuals, status, case packs and architecture notes
- `public/` — approved pictures, sounds and media
- `assets-src/` — source 3D files; licensed models that must not be copied
  into `public/`

## Run locally

Requirements:

- Node.js
- Git
- Python 3 for rebuilding case seeds
- PostgreSQL or Docker for database golden tests

Install and start:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Add the Supabase URL and publishable key to `.env.local` using
`.env.example` as the format. Do not commit secrets or credentials.

Open http://localhost:3000.

Two sample screens can be viewed without a signed-in player:

- http://localhost:3000/sample/temple
- http://localhost:3000/sample/station

Local use currently connects to the real Supabase project. Treat `/manager`
and manager actions as live changes.

## Useful routes

| Route | Purpose |
|---|---|
| `/` | Theme entrance |
| `/login` | Sign-in |
| `/table` | Team desk |
| `/folder/:id` | Case file |
| `/lock/:id` | Combination lock |
| `/device/:id` | In-world device |
| `/interviews` | Interview lobby |
| `/interviews/:id` | An interview |
| `/requests` | Request desk |
| `/map` | Map |
| `/timeline/:id` | Timeline |
| `/accusation` | Team accusation |
| `/manager` | Control Room |

## Checks

Run the normal application checks:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

When SQL or case seeds change, also run the database golden suite:

```bash
npm run db:golden
```

The database workflow and test setup are in
[docs/architecture/03-database-workflow.md](docs/architecture/03-database-workflow.md).

## Project documents

| Document | Purpose |
|---|---|
| [docs/README.md](docs/README.md) | Document index |
| [docs/STATUS.md](docs/STATUS.md) | What works, what is blocked and what is next |
| [docs/AGENT-GUIDE.md](docs/AGENT-GUIDE.md) | Code map and project rules |
| [docs/MANUAL.md](docs/MANUAL.md) | Setup, database, story and event instructions |

Check [docs/STATUS.md](docs/STATUS.md) before relying on a feature or
running an event. The project currently depends on the live Supabase project,
and the database has been offline.
