// Compare golden/latest.json with golden/expected.json and say, in plain
// words, the first place they differ. Exits 1 on any difference.
//
// node scripts/db/compare.mjs            compare
// node scripts/db/compare.mjs --accept   make latest the new expected

import { readFileSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { HERE } from "./lib.mjs";

const latest = join(HERE, "golden", "latest.json");
const expected = join(HERE, "golden", "expected.json");

if (!existsSync(latest)) {
  console.error("No golden/latest.json. Run the golden run first.");
  process.exit(1);
}

if (process.argv.includes("--accept")) {
  copyFileSync(latest, expected);
  console.log("Accepted: golden/expected.json is now this run.");
  process.exit(0);
}

if (!existsSync(expected)) {
  console.error("No golden/expected.json yet. Check latest.json, then run npm run db:accept.");
  process.exit(1);
}

const a = JSON.parse(readFileSync(expected, "utf8"));
const b = JSON.parse(readFileSync(latest, "utf8"));

const show = (v) => (v === undefined ? "(nothing)" : JSON.stringify(v));

/** Where the two first part ways, as a readable path, or null when equal. */
function firstDifference(x, y, path) {
  if (Array.isArray(x) && Array.isArray(y)) {
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const where = x[i]?.step ?? `${path}[${i}]`;
      const d = firstDifference(x[i], y[i], x[i]?.step ? `step "${where}"` : where);
      if (d) return d;
    }
    return null;
  }
  if (x && y && typeof x === "object" && typeof y === "object") {
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const d = firstDifference(x[k], y[k], `${path} → ${k}`);
      if (d) return d;
    }
    return null;
  }
  return x === y ? null : { path, was: x, now: y };
}

const d = firstDifference(a, b, "result");
if (!d) {
  console.log("Golden run matches. Nothing changed.");
  process.exit(0);
}

console.error("Golden run does NOT match.");
console.error(`  Where:    ${d.path}`);
console.error(`  Expected: ${show(d.was)}`);
console.error(`  Got:      ${show(d.now)}`);
console.error("If this change is on purpose, check latest.json and run npm run db:accept.");
process.exit(1);
