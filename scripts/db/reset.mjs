// npm run db:reset
//
// Rebuild the test database from nothing: the Supabase stubs, every
// migration in order, then the Falling Star seed. Stops at the first error.
//
// Until supabase/migrations/ holds the baseline dump, the schema is built by
// replaying the hand-numbered legacy files instead. Pass --legacy to force
// that even after the baseline exists (useful to compare the two).

import { join } from "node:path";
import {
  HERE, DB, psql, psqlFile, legacyFiles, migrationFiles, SEEDS, waitForPostgres,
  PG_BIN, startDocker, startLocal,
} from "./lib.mjs";

const started = Date.now();
const forceLegacy = process.argv.includes("--legacy");

try {
  if (PG_BIN) startLocal();
  else startDocker();
} catch (e) {
  console.error(e.message);
  console.error(
    "Could not start the test database. Is Docker Desktop running? With no " +
      "Docker, set MN_PG_BIN to the bin folder of an installed PostgreSQL.",
  );
  process.exit(1);
}
waitForPostgres();

psql(`drop database if exists ${DB} with (force);`, { db: "postgres" });
psql(`create database ${DB};`, { db: "postgres" });

const migrations = migrationFiles();
const useLegacy = forceLegacy || migrations.length === 0;
const files = useLegacy ? legacyFiles() : migrations;

try {
  psqlFile(join(HERE, "stubs.sql"));
  for (const f of files) psqlFile(f);
  for (const f of SEEDS) psqlFile(f);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

const secs = ((Date.now() - started) / 1000).toFixed(1);
console.log(
  `Test database ready: ${files.length} ${useLegacy ? "legacy files" : "migrations"}` +
    ` and ${SEEDS.length} seed files, in ${secs}s.`,
);
