// Looks as data (schema-v71). Everything is rolled back.

import { psql } from "./lib.mjs";

const MANAGER = "00000000-0000-4000-8000-0000000000aa";
const ALICE = "00000000-0000-4000-8000-0000000000a1";
const STORY = "0c2a0001-0000-4000-8000-000000000001";
const LOOK = "00f00000-0000-4000-8000-0000000000e1";
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const as = (uid) => `set local role authenticated; set local request.jwt.claim.sub = ${q(uid)};`;

let failed = 0;
function check(what, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${what}${detail ? `  (${detail})` : ""}`);
}
function last(sql) {
  try {
    return psql(sql).trim().split("\n").filter(Boolean).pop() ?? "";
  } catch (e) {
    return `ERROR ${(/ERROR:\s+(.*)/.exec(e.message) ?? [, e.message])[1]}`;
  }
}

const MAKE = `insert into themes (id, name, base, tokens, fonts, words) values (${q(LOOK)}, 'A test look', 'pichwai',
  '{"--th-accent": "#b5452b", "--th-surface": "rgb(40, 22, 12)"}',
  '[{"family": "Tiro Devanagari Hindi", "url": "https://fonts.googleapis.com/css2?family=Tiro+Devanagari+Hindi&display=swap", "as": "--th-font-display"}]',
  '{"agency": "The Court"}');`;

check("the four looks there are, as presets",
  last(`select string_agg(base, ',' order by base) from themes where is_preset`) === "bazaar,cyber_cia,noir,pichwai");
check("Falling Star has no look of its own, so nothing changes for it",
  last(`begin; ${as(ALICE)} select coalesce(look::text, 'none') from case_settings(); rollback;`) === "none");

check("a case given a look is painted in that look's preset",
  last(`begin; ${MAKE} update storylines set theme_id = ${q(LOOK)} where id = ${q(STORY)};
        select theme from storylines where id = ${q(STORY)}; rollback;`) === "pichwai");
check("a player on that case is handed its colours, font and words",
  last(`begin; ${MAKE} update storylines set theme_id = ${q(LOOK)} where id = ${q(STORY)};
        ${as(ALICE)} select (look -> 'tokens' ->> '--th-accent') || ' ' || (look -> 'fonts' -> 0 ->> 'family')
        || ' ' || (look -> 'words' ->> 'agency') from case_settings(); rollback;`)
    === "#b5452b Tiro Devanagari Hindi The Court");
check("moving a look to another preset repaints its cases",
  last(`begin; ${MAKE} update storylines set theme_id = ${q(LOOK)} where id = ${q(STORY)};
        update themes set base = 'bazaar' where id = ${q(LOOK)};
        select theme from storylines where id = ${q(STORY)}; rollback;`) === "bazaar");

for (const [what, column, value] of [
  ["a colour that closes the rule", "tokens", `{"--th-accent": "red; } body { display: none"}`],
  ["a colour that fetches a url", "tokens", `{"--th-accent": "url(https://example.com/x)"}`],
  ["a name that is not a theme colour", "tokens", `{"color": "red"}`],
  ["a font from anywhere but Google Fonts", "fonts", `[{"family": "X", "url": "https://example.com/f.css", "as": "--th-font-body"}]`],
  ["a font for something that is not a font slot", "fonts", `[{"family": "X", "url": "https://fonts.googleapis.com/css2?family=X", "as": "--th-accent"}]`],
  ["a word with markup for a key", "words", `{"<b>": "x"}`],
]) {
  const r = last(`begin; insert into themes (name, base, ${column}) values ('bad', 'noir', ${q(value)}); rollback;`);
  check(`refused: ${what}`, /check constraint/.test(r), r);
}

check("the manager cannot change a preset",
  last(`begin; ${as(MANAGER)} update themes set tokens = '{"--th-accent": "#000"}' where is_preset;
        reset role; select count(*) from themes where is_preset and tokens <> '{}'; rollback;`) === "0");
check("a player cannot read a look's row",
  last(`begin; ${MAKE} ${as(ALICE)} select count(*) from themes where not is_preset; rollback;`) === "0");

if (failed) {
  console.error(`\nThemes test FAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nThemes test passed.");
