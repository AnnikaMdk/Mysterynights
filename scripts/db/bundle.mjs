// npm run db:bundle
//
// For a NEW, empty Supabase project only. Joins every schema file, in the
// right order, then the stories, into a few files small enough to paste into
// the Supabase SQL editor. Writes them to supabase/new-database/, which is
// not committed: run this again whenever the SQL changes.
//
//   --test   also run the files on the throwaway test database, each one in a
//            single transaction, the way the SQL editor runs them.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import {
  DB, HERE, PG_BIN, SUPABASE, legacyFiles, migrationFiles, psql, psqlFile, startLocal, stopLocal,
  startDocker, waitForPostgres,
} from "./lib.mjs";

const OUT = join(SUPABASE, "new-database");
const MOST = 300_000; // characters in one file

const migrations = migrationFiles();
const schema = migrations.length ? migrations : legacyFiles();
// Each on its own, so a story that is not wanted can be left out.
const stories = [
  ["falling-star", ["case-02-seed.sql", "case-02-map.sql"]],
  ["platform-9", ["case-03-seed.sql"]],
  ["story-b-draft", ["story-b-draft.sql"]],
];

const read = (f) => `-- >>> ${basename(f)}\n${readFileSync(f, "utf8").replace(/\r\n/g, "\n").trim()}\n\n`;

// Older Supabase projects hand new tables to the API roles by themselves and
// leave the refusing to RLS, and these files count on that. Newer projects
// may not, so say it.
const GRANTS = `grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

`;

const parts = [];
let text = GRANTS;
for (const f of schema) {
  const next = read(f);
  if (text && text.length + next.length > MOST) {
    parts.push(["schema", text]);
    text = "";
  }
  text += next;
}
parts.push(["schema", text]);
for (const [name, files] of stories) {
  parts.push([name, files.map((f) => read(join(SUPABASE, f))).join("")]);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const written = parts.map(([name, body], i) => {
  const path = join(OUT, `${String(i + 1).padStart(2, "0")}-${name}.sql`);
  writeFileSync(path, `-- For a NEW, empty Supabase project only. Made by npm run db:bundle.\n\n${body}`);
  console.log(`${basename(path)}  ${(body.length / 1000).toFixed(0)} KB`);
  return path;
});

if (process.argv.includes("--test")) {
  if (PG_BIN) startLocal();
  else startDocker();
  waitForPostgres();
  psql(`drop database if exists ${DB} with (force);`, { db: "postgres" });
  psql(`create database ${DB};`, { db: "postgres" });
  psqlFile(join(HERE, "stubs.sql"));
  for (const path of written) {
    psqlFile(path, { single: true });
    console.log(`ran ${basename(path)}`);
  }
  // As the manager: a problem marked 'stop' means a story cannot be played.
  const me = "00000000-0000-4000-8000-0000000000aa";
  console.log(psql(`
    insert into auth.users (id, email) values ('${me}', 'manager@example.test');
    insert into public.admins (user_id, note) values ('${me}', 'test');
    select set_config('request.jwt.claim.sub', '${me}', false) is null;
    select s.title || ': ' || count(c.level) filter (where c.level = 'stop') || ' to fix, '
      || count(c.level) filter (where c.level = 'note') || ' to look at'
    from public.storylines s left join lateral public.check_story(s.id) c on true
    group by s.id, s.title order by 1;`, { label: "check_story" }).trim());
  if (PG_BIN) stopLocal();
}
