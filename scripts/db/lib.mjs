// Shared by the test-database scripts. Talks to Postgres through `docker exec`
// and the psql inside the container, so nothing needs installing here.
//
// With no Docker, it uses a PostgreSQL installed on this computer instead: a
// throwaway server of its own, in the temp folder, on the same test port.
// Never the server or the databases that installation already runs. Set
// MN_PG_BIN to its bin folder, for example D:/Program Files/Postgresql/bin.

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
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

/** The bin folder of a PostgreSQL on this computer, or null to use Docker. */
export const PG_BIN = process.env.MN_PG_BIN || null;
const PG_DATA = join(tmpdir(), "mn-testdb");
const PG_PORT = "54329";

const exe = (name) => join(PG_BIN, process.platform === "win32" ? `${name}.exe` : name);

/** Start the throwaway local server, made fresh each time. */
export function startLocal() {
  const run = (name, args, opts) => {
    const r = sh(exe(name), args, opts);
    if (r.status !== 0) throw new Error(`${name} failed:\n${r.stderr || r.stdout}`);
  };
  stopLocal();
  rmSync(PG_DATA, { recursive: true, force: true });
  run("initdb", ["-D", PG_DATA, "-U", "postgres", "-A", "trust", "-E", "UTF8", "--locale=C"]);
  // stdio ignored: the server would otherwise hold our pipes open for ever.
  run("pg_ctl", [
    "-D", PG_DATA, "-w", "-l", join(PG_DATA, "server.log"),
    "-o", `-p ${PG_PORT} -c listen_addresses=127.0.0.1`, "start",
  ], { stdio: "ignore" });
}

export function startDocker() {
  const up = sh("docker", ["compose", "-f", join(HERE, "compose.yml"), "up", "-d", "--wait"]);
  if (up.status !== 0) throw new Error(up.stderr || up.stdout);
}

export function stopLocal() {
  if (!existsSync(join(PG_DATA, "postmaster.pid"))) return;
  sh(exe("pg_ctl"), ["-D", PG_DATA, "-m", "immediate", "-w", "stop"], { stdio: "ignore" });
}

/** Run psql, in the container or against the local server. */
function runPsql(args, opts) {
  if (!PG_BIN) return sh("docker", ["exec", "-i", CONTAINER, "psql", ...args], opts);
  return sh(exe("psql"), ["-h", "127.0.0.1", "-p", PG_PORT, ...args], {
    ...opts,
    env: { ...process.env, PGCLIENTENCODING: "UTF8" },
  });
}

/** Run SQL text. Throws with psql's own message on the first error. */
export function psql(sql, { db = DB, label = "sql", single = false } = {}) {
  const r = runPsql(
    ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-At", "-U", "postgres", "-d", db, ...(single ? ["-1"] : [])],
    { input: sql },
  );
  if (r.status !== 0) {
    const err = new Error(`${label} failed:\n${(r.stderr || r.stdout).trim()}`);
    err.psql = r.stderr.replace(/\r\n/g, "\n");
    throw err;
  }
  // psql on Windows ends its lines with \r\n; in the container it does not.
  return r.stdout.replace(/\r\n/g, "\n");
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
  if (PG_BIN) return; // pg_ctl -w has already waited.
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
