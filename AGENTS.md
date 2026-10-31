<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Database changes

Before writing SQL, read `docs/architecture/03-database-workflow.md`. Every
change must pass `npm run db:golden` (Docker) before it is handed over. Check
the highest `supabase/schema-vNN.sql` number first; two numbers have already
been used twice. Once `supabase/migrations/` holds the baseline, use
`npx supabase migration new` and never number a file by hand. One session
works in `supabase/` at a time.
