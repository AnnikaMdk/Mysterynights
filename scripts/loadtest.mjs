#!/usr/bin/env node
/**
 * Does this survive 60 players?
 *
 * Nothing in this app has ever run above one player. The arithmetic says it
 * is fine — 60 sockets against a limit of 200, a 3 MB database — but the
 * event is 60 students in a hall and arithmetic is not evidence. This script
 * turns the guess into a number.
 *
 * It measures the three things that would actually break:
 *
 *   1. SOCKETS   Can N clients hold a Realtime connection at once, with the
 *                same four channels the desk subscribes to?
 *   2. RPC       Can a 0.5 GB shared-CPU Postgres serve N clients polling
 *                leaderboard() the way the scoreboard does? This is the most
 *                likely failure, and the least obvious one.
 *   3. READS     Do ordinary table reads stay fast while all that is going on?
 *
 * It deliberately does NOT write anything to your case data. It signs in,
 * subscribes, reads, and reports. The only lasting trace is the test accounts
 * it creates, which you delete afterwards (see CLEANING UP below).
 *
 * ---------------------------------------------------------------------------
 * RUNNING IT
 *
 *   node scripts/loadtest.mjs                  # 10 users, 60s — start here
 *   node scripts/loadtest.mjs --users 60       # the real thing
 *   node scripts/loadtest.mjs --users 60 --duration 180
 *
 * Run the small one first. If 10 users shows p95 latency climbing, 60 will be
 * worse and you have your answer without creating 60 accounts.
 *
 * ---------------------------------------------------------------------------
 * CLEANING UP
 *
 * The anon key cannot delete auth users, by design — that is the same RLS
 * boundary that stops a player deleting another player. So afterwards:
 *
 *   Supabase dashboard -> Authentication -> Users
 *   -> filter "loadtest-" -> select all -> Delete
 *
 * Their rows in public.players cascade away with them.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE NUMBERS MEAN
 *
 * The report prints p50 / p95 / max. Watch p95, not the average — the average
 * hides the player whose screen hangs.
 *
 *   p95 under  300ms   comfortable
 *   p95  300ms-1s      usable, but you are on the edge of the instance
 *   p95 over   1s      players will see the scoreboard stutter
 *   any errors         read them; a 500 here is a 500 on event day
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
}

const USERS = Number(arg("users", 10));
const DURATION = Number(arg("duration", 60));
const PASSWORD = arg("password", "loadtest-not-a-real-secret-0192");

if (!Number.isInteger(USERS) || USERS < 1 || USERS > 200) {
  console.error("--users must be between 1 and 200.");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Credentials, read the same way the app reads them
// ---------------------------------------------------------------------------

function readEnv() {
  for (const file of [".env.local", ".env"]) {
    let text;
    try {
      text = readFileSync(join(ROOT, file), "utf8");
    } catch {
      continue;
    }
    const out = {};
    for (const line of text.split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
    if (out.NEXT_PUBLIC_SUPABASE_URL) return out;
  }
  return {};
}

const env = readEnv();
const URL = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!URL || !ANON) {
  console.error("No NEXT_PUBLIC_SUPABASE_URL / ANON_KEY in .env.local.");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Measurement
// ---------------------------------------------------------------------------

/** Latency samples for one named operation. */
class Samples {
  constructor(label) {
    this.label = label;
    this.ms = [];
    this.errors = [];
  }

  async time(fn) {
    const t0 = performance.now();
    try {
      const { error } = await fn();
      const dt = performance.now() - t0;
      if (error) this.errors.push(error.message ?? String(error));
      else this.ms.push(dt);
    } catch (e) {
      this.errors.push(e?.message ?? String(e));
    }
  }

  /** The nth percentile, nearest-rank. Nothing clever; n is small. */
  pct(n) {
    if (!this.ms.length) return null;
    const sorted = [...this.ms].sort((a, b) => a - b);
    const i = Math.min(sorted.length - 1, Math.ceil((n / 100) * sorted.length) - 1);
    return sorted[i];
  }

  report() {
    const ok = this.ms.length;
    const bad = this.errors.length;
    const ms = (v) => (v === null ? "   —  " : `${Math.round(v)}ms`.padStart(6));

    console.log(
      `  ${this.label.padEnd(22)} ` +
        `n=${String(ok).padStart(5)}  ` +
        `p50 ${ms(this.pct(50))}  ` +
        `p95 ${ms(this.pct(95))}  ` +
        `max ${ms(this.pct(100))}  ` +
        (bad ? `FAILED ${bad}` : "ok"),
    );

    if (bad) {
      const counts = new Map();
      for (const e of this.errors) counts.set(e, (counts.get(e) ?? 0) + 1);
      for (const [msg, n] of [...counts].sort((a, b) => b[1] - a[1]).slice(0, 4)) {
        console.log(`      ${n}x  ${msg}`);
      }
    }
  }
}

const rpc = new Samples("leaderboard() rpc");
const read = new Samples("storylines read");
const signin = new Samples("sign in");

// ---------------------------------------------------------------------------
// One simulated player
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Sign in, or sign up the first time. Signing in first means a second run
 * reuses the accounts rather than creating another sixty.
 */
async function authenticate(client, email) {
  const t0 = performance.now();

  let { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });

  if (error) {
    const up = await client.auth.signUp({ email, password: PASSWORD });
    if (up.error) {
      signin.errors.push(up.error.message);
      return false;
    }
    if (!up.data.session) {
      signin.errors.push("signed up but no session — email confirmation is still on");
      return false;
    }
  }

  signin.ms.push(performance.now() - t0);
  return true;
}

/**
 * The four channels a player holds at the desk. They multiplex over one
 * socket, which is the whole point of the shared client in src/lib/supabase —
 * this mirrors that so the connection count is realistic.
 */
function subscribeLikeTheDesk(client, id) {
  const names = [`session:${id}`, `desk:${id}`, `beats:${id}`, `ready:${id}`];
  return names.map((name) => {
    const ch = client.channel(name);
    ch.on("broadcast", { event: "noop" }, () => {}).subscribe();
    return ch;
  });
}

async function runPlayer(n, stopAt, state) {
  const email = `loadtest-${String(n).padStart(3, "0")}@example.com`;
  const client = createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (!(await authenticate(client, email))) return;
  state.authed += 1;

  const channels = subscribeLikeTheDesk(client, `loadtest-${n}`);
  state.sockets += 1;

  // Stagger, so sixty clients do not land on the same millisecond. Real
  // players never synchronise this precisely, and pretending they do would
  // measure a thundering herd rather than the event.
  await sleep(Math.random() * 2000);

  while (performance.now() < stopAt) {
    // What the scoreboard does, on the same cadence.
    await rpc.time(() => client.rpc("leaderboard"));

    // An ordinary read, to see whether plain queries degrade alongside it.
    await read.time(() => client.from("storylines").select("id,title").limit(5));

    await sleep(3000 + Math.random() * 2000);
  }

  for (const ch of channels) await client.removeChannel(ch);
  await client.auth.signOut();
  state.sockets -= 1;
}

// ---------------------------------------------------------------------------
// Go
// ---------------------------------------------------------------------------

async function main() {
  console.log();
  console.log(`  ${USERS} simulated players, ${DURATION}s, against`);
  console.log(`  ${URL}`);
  console.log();
  console.log("  Creating accounts gradually — Supabase rate-limits signups.");
  console.log();

  const state = { authed: 0, sockets: 0 };
  const stopAt = performance.now() + DURATION * 1000;
  const players = [];

  // Ramp rather than stampede: sixty simultaneous signups trips the rate
  // limiter and you measure the limiter instead of the app.
  for (let n = 1; n <= USERS; n++) {
    players.push(runPlayer(n, stopAt, state));
    await sleep(250);
  }

  const ticker = setInterval(() => {
    const left = Math.max(0, Math.round((stopAt - performance.now()) / 1000));
    process.stdout.write(
      `\r  ${state.authed}/${USERS} signed in · ${state.sockets} live · ${left}s left   `,
    );
  }, 1000);

  await Promise.all(players);
  clearInterval(ticker);

  console.log("\n");
  console.log("  RESULTS");
  console.log();
  signin.report();
  rpc.report();
  read.report();
  console.log();

  const p95 = rpc.pct(95);
  const failed = rpc.errors.length + read.errors.length;

  if (failed) {
    console.log(`  ${failed} requests FAILED. Read the messages above — that is`);
    console.log("  what players would have seen. Do not run the event on this.");
  } else if (p95 === null) {
    console.log("  Nothing completed. Check the sign-in errors above.");
  } else if (p95 < 300) {
    console.log(`  Comfortable. p95 ${Math.round(p95)}ms with ${USERS} players.`);
  } else if (p95 < 1000) {
    console.log(`  Usable but tight — p95 ${Math.round(p95)}ms. Worth raising the`);
    console.log("  scoreboard's poll interval before the event.");
  } else {
    console.log(`  Too slow. p95 ${Math.round(p95)}ms means visible stutter.`);
  }

  console.log();
  console.log("  Now delete the accounts: dashboard -> Authentication -> Users");
  console.log('  -> filter "loadtest-" -> select all -> Delete.');
  console.log();

  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
