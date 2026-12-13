<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Start here

All documents are in `docs/`. Read `docs/README.md`, then `docs/STATUS.md`
(what works today) and `docs/AGENT-GUIDE.md` (how the code fits together, and
how Annika works). Keep new documents in `docs/`. When you finish a piece of
work, update `docs/STATUS.md`.

Two rules that matter most: ask before you commit or push, and never change
the game's words or story without Annika's approval.

# Database changes

Before writing SQL, read `docs/architecture/03-database-workflow.md`. Every
change must pass `npm run db:golden` (Docker, or a local PostgreSQL through
`MN_PG_BIN`) before it is handed over. Check
the highest `supabase/schema-vNN.sql` number first; two numbers have already
been used twice. Once `supabase/migrations/` holds the baseline, use
`npx supabase migration new` and never number a file by hand. One session
works in `supabase/` at a time.
