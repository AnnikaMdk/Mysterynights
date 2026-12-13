# Phase 2 — the checks

> **Old. The checks from the day phase 2 was finished.** For what is true today, read [../STATUS.md](../STATUS.md).

Branch `phase-2-items`, 2 November 2026. Three new schema files, v65 to v67,
and the screens that read them.

---

## 1. What changed

| Part | What | File |
|---|---|---|
| 0.2 | The golden run plays the map, the bag, a scene and a restart, in a third room. | `scripts/db/golden-run.mjs` |
| 1 | One list of every file, lock, device and scene; one table for what a room was given, one for what a player was given. Triggers keep them equal to the seven old tables, which stay the truth. Restart now empties the bag. | `schema-v65.sql` |
| 2 | The six read rules and three views ask `can_see_item()`. | `schema-v66.sql` |
| 3 | `desk_items()` and `item_released()`, and live updates for the new tables. The desk, map, bag, a file, a lock, a scene, the profile, the interview rooms and CASES IN PLAY read them. | `schema-v67.sql`, 9 screens |

The manager's switches in CASES IN PLAY still **write** the old tables.
Triggers copy each change across before the write returns. The old tables
retire in a later phase.

---

## 2. What I ran

| Check | Result |
|---|---|
| `npm run db:golden` | Matches. 72 files build. Leak test 56 checks, parity 6 checks. |
| Each section of v66 on its own | Night, leak test, parity and compare passed after every one of the nine. |
| Old rules against new, with a scene, questions on and a personal grant | The same rows for four players, id for id. |
| v65 on top of a played night, twice | Parity passes both times. |
| `desk_items()` against the old seven reads | The same 13 rows for Alice, byte for byte. No answer column. The manager's desk shows only their own room. |
| The new code's queries through PostgREST | All 15 pass: desk, map, bag, a single item, the profile count, CASES IN PLAY, and a switch turned on and off. |
| `npx tsc --noEmit`, `npm run build` | Clean. The same 29 routes. |

**Not tested here: live updates.** Whether a release reaches a desk that is
already open, without a reload. That needs real Supabase. It is the first
thing on the list below.

---

## 3. Before you deploy this

**Run v65, v66 and v67 in Supabase first, in that order, after v63.** The
new screens call `desk_items()` and `item_released()`, which only v67 adds.
Deployed without it, the desk shows an error.

Then click through, two browsers, one as the manager and one as a player on
a case:

- [ ] **Live:** with the player's desk open, switch a file on in CASES IN
      PLAY. It lands on the desk without a reload. Switch it off. It goes.
- [ ] The same for a lock, a device and, if a case has one, a scene.
- [ ] The desk shows the same things as before, in the same order.
- [ ] A file, a lock and the phone open from the desk.
- [ ] Open a lock's address in the player's browser for a lock their room
      does not have. It says it has not been released.
- [ ] The map: places light up for what has been released.
- [ ] With the bag on: the carryable things are offered, and one goes in.
- [ ] CASES IN PLAY: every switch shows the state it had before.
- [ ] Give one player a file personally. Their profile count goes up by one.
- [ ] Restart a room with something in the bag. The bag is empty after.
