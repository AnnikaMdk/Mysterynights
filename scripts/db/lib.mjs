// Shared by the test-database scripts. Talks to Postgres through `docker exec`
// and the psql inside the container, so nothing needs installing here.

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(HERE, "..", "..");
export const SUPABASE = join(ROOT, "supabase");
export const CONTAINER = "mn-testdb";
export const DB = "mn";

export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, ...opts });
  if (r.error) throw r.error;
  return r;
}

/** Run SQL text. Throws with psql's own message on the first error. */
export function psql(sql, { db = DB, label = "sql" } = {}) {
  const r = sh(
    "docker",
    ["exec", "-i", CONTAINER, "psql", "-X", "-q", "-v", "ON_ERROR_STOP=1",
     "-At", "-U", "postgres", "-d", db],
    { input: sql },
  );
  if (r.status !== 0) {
    const err = new Error(`${label} failed:\n${(r.stderr || r.stdout).trim()}`);
    err.psql = r.stderr;
    throw err;
  }
  return r.stdout;
}

export function psqlFile(path, opts = {}) {
  return psql(readFileSync(path, "utf8"), { label: path.replace(ROOT, "").slice(1), ...opts });
}

/**
 * The hand-numbered files, in the order they were meant to run:
 * schema.sql, then v2, v3, v3b, v3c, v3d, v4, v4b, v5 … by number.
 *
 * Two numbers were used twice (v32 and v53). The file written first was
 * restored from git as schema-vNN-<name>.sql, and runs before the plain one.
 */
export function legacyFiles() {
  const rank = (f) => {
    if (f === "schema.sql") return [1, "", 0];
    const m = /^schema-v(\d+)([a-z]?)(-[a-z0-9-]+)?\.sql$/.exec(f);
    if (!m) return null;
    return [Number(m[1]), m[2], m[3] ? 0 : 1];
  };
  return readdirSync(SUPABASE)
    .map((f) => ({ f, r: rank(f) }))
    .filter((x) => x.r)
    .sort((a, b) => a.r[0] - b.r[0] || a.r[1].localeCompare(b.r[1]) || a.r[2] - b.r[2])
    .map((x) => join(SUPABASE, x.f));
}

/** The CLI-style migrations, once the baseline exists. */
export function migrationFiles() {
  const dir = join(SUPABASE, "migrations");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^\d{14}_.+\.sql$/.test(f))
    .sort()
    .map((f) => join(dir, f));
}

export const SEEDS = [
  join(SUPABASE, "case-02-seed.sql"),
  join(SUPABASE, "case-02-map.sql"),
];

export function waitForPostgres(tries = 60) {
  for (let i = 0; i < tries; i++) {
    const r = sh("docker", ["exec", CONTAINER, "pg_isready", "-U", "postgres", "-q"]);
    if (r.status === 0) {
      // pg_isready says yes a moment before the init script has finished.
      const q = sh("docker", ["exec", CONTAINER, "psql", "-U", "postgres", "-Atc", "select 1"]);
      if (q.status === 0 && q.stdout.trim() === "1") return;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
  }
  throw new Error("The test database did not come up.");
}
