# Phase 1 — the checks

> **Old. The checks from the day phase 1 was finished.** For what is true today, read [../STATUS.md](../STATUS.md).

Branch `phase-1-modules`, 31 October 2026. No test runner, as agreed: the
registry checks itself when it loads, and the rest is below.

---

## 1. What I ran

| # | Check | Result |
|---|---|---|
| 1.1 | `npx tsc --noEmit` | Clean. |
| 1.2 | `npm run build` | Clean. The same 29 routes as before phase 1. |
| 1.3 | The registry stops on a clash | Tried five ways on a copy: the same id twice, the same route twice, the same tab twice, two switches in one place, a dependency that is not a module. Each one stopped with a message naming it. |
| 1.4 | The switches are unchanged | The same 7 keys, labels, help text, defaults and order as before. |
| 1.5 | The matcher covers every screen | Yes. With `/pinboard` taken out of the matcher, the check named `/pinboard`. |
| 1.6 | The registry is data only | `registry.ts`, `types.ts` and every `module.ts` import only each other. No React, no Next. |
| 1.7 | `npm run db:golden` | Matches. The leak test passed all 52 checks. |
| — | Signed out, on the dev server | All 16 protected screens send you to the sign-in page. `/` and `/cuttings` open, as before. No server errors. |

The proxy's check runs whenever the proxy loads. On the dev server, a
missing screen stops it with an error. On the live site, it writes to the
log and carries on.

---

## 2. What you click through (1.8)

I can't sign in for you, so this part is yours. Run `npm run dev`. Nothing
should look or behave any differently from before.

**As the manager, in the Control Room:**

- [ ] The tabs read, in order: STORYLINES, FILES, EVIDENCE, INTERVIEWS,
      SCENES, LOCKS, DEVICES, MAP, SWITCHES, CASES IN PLAY.
- [ ] Each tab opens its editor, and the line under the tabs matches it.
- [ ] SWITCHES lists 7 tools: the map, the evidence drawer, the interview
      rooms, the request desk, the standings, the bag, the pinboard. The bag
      and the pinboard are off unless you changed them.
- [ ] Flip one switch and flip it back. It saves.

**As a player, on a case:**

- [ ] The desk opens, with the same tiles as before.
- [ ] A file, a lock, the phone and the map each open from the desk.
- [ ] The interviews, the requests and the standings open.
- [ ] Turn the map off for the case. The desk shows everything and `/map`
      sends you back. Turn it on again.

**As a player, not on a case:**

- [ ] `/table` sends you to the case list.

---

## 3. The database

Phase 1 did not touch the database. `db:golden` was run to prove it, and the
night played exactly as before.

---

## 4. What changed from the plan

- **A module's switch and tab carry an `order`.** The switches and the tabs
  list the tools in different orders today (the map is first in one and
  last in the other), so one list order could not keep both.
- **The editors are listed a second time,** in `src/modules/editors.ts`.
  They are React components and the registry has to stay data only. A tab
  with no editor there is a compile error, so it cannot be forgotten.
- **The desk and the pages were not edited.** Their gates already use
  `FeatureKey`, which now comes from the registry, so a wrong key is a
  compile error without touching them.
- **The matcher in `proxy.ts` is still written by hand** when a module adds
  a screen. The check names what is missing.

So adding a tool today means: a folder, a line in `registry.ts`, and, if it
has a tab, a line in `editors.ts`, and, if it has a screen, a line in the
matcher.
