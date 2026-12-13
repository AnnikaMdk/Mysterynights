# Phase 1 — where it starts

> **Done. Kept for the record.** For what is true today, read [../STATUS.md](../STATUS.md).

Written 31 October 2026, after phase 0. Read with `02-phase-0-1-plan.md`, §2.

Phase 1 changes code only. It does not need the baseline dump or any schema
run in Supabase, so it can start before you run the schemas at the end.
Test 0.7 (baseline against production) waits for the dump.

---

## 1. The "before" picture

Taken today, on your working tree as it stands (with your uncommitted work).

- `npx tsc --noEmit`: clean.
- `npm run build`: clean. 29 routes:

```
/                    /interviews          /preview/badge
/_not-found          /interviews/[id]     /preview/beat
/accusation          /lock/[id]           /preview/device
/auth/callback       /login               /preview/evidence
/cuttings            /manager             /preview/file
/device/[id]         /map                 /preview/interview
/floorplan/[id]      /pinboard            /preview/requests
/folder/[id]         /place/[id]          /profile
/icon.svg            /requests            /scoreboard
                                          /storylines
                                          /table
```

After phase 1 the build must print the same list.

---

## 2. What each module will hold

Today this is spread over five places: `features.ts` (switches),
`ManagerShell.tsx` (tabs), `proxy.ts` (routes), `DeskScreen.tsx` and the
pages (gates).

| Module | Routes | Control Room tab | Switch | Default |
|---|---|---|---|---|
| files | `/folder` | FILES | none | always on |
| evidence | none | EVIDENCE | yes | on |
| interviews | `/interviews` | INTERVIEWS | yes | on |
| scenes | `/floorplan` | SCENES | none | always on |
| locks | `/lock` | LOCKS | none | always on |
| devices | `/device` | DEVICES | none | always on |
| map | `/map`, `/place` | MAP | yes | on |
| requests | `/requests` | none (seed only) | yes | on |
| standings | `/scoreboard` | none | yes | on |
| bag | none | none | yes | off |
| pinboard | `/pinboard` | none | yes | off |
| slides | none | none (seed only) | none | always on |
| accusation | `/accusation` | none | none | always on |

**Not modules, they stay in the core:** `/`, `/login`, `/auth/callback`,
`/table`, `/profile`, `/storylines`, `/manager`, `/preview/*`, and the
STORYLINES, SWITCHES and CASES IN PLAY tabs.

The seven switches keep their keys, labels, help text and defaults word for
word. A module with no switch today gets none in phase 1.

---

## 3. Things found while looking

1. **`/cuttings` is not behind the sign-in.** It is missing from `PROTECTED`
   and from the matcher in `proxy.ts`. Anyone with the link can open it
   signed out. The page says nothing in it is secret, so this may be fine.
   Phase 1 keeps it exactly as it is. It is a Falling Star page, so it
   belongs to the story, not to a module.
2. **The gates are in `DeskScreen.tsx`, not `CyberDesk.tsx`.** The plan named
   the wrong file. `DeskScreen.tsx` gates map, interviews, requests, evidence
   and standings. `BagButton.tsx`, `PinboardLink.tsx` and `PlacesEditor.tsx`
   gate the bag and the pinboard. Seven pages call `useFeatureGate()`.
3. **Requests and slides have no editor.** They come only from the seed SQL.
   Their manifests get no `managerTab` for now.
4. `src/app/pinboard/page.tsx.disabled` is a leftover file. Next ignores it.
   Phase 1 leaves it alone.
5. The plan says 72 schema files and v72. There are 69, up to v63.

---

## 4. What has to happen before I start

**Your uncommitted work sits in the files phase 1 edits.**

| File | State |
|---|---|
| `src/lib/features.ts` | new, not committed |
| `src/lib/caseSettings.ts` | new, not committed |
| `src/proxy.ts` | changed, not committed |
| `src/components/admin/ManagerShell.tsx` | changed, not committed |
| `src/components/desk/DeskScreen.tsx` | changed, not committed |

Phase 1 goes on its own branch. If your work is not committed first, the
branch either carries it in with mine, or leaves it out and breaks.

**Done:** committed on its own as `46c3841`, 31 October.

**Two answers from the plan, §4:**

1. A test runner: `node --test`, which comes with Node 22.20 and adds no
   package. Or no runner, and the checks live inside `registry.ts`.
2. Is `scripts/db/golden/expected.json` checking what you would check by
   hand on the night?

---

## 5. The order of commits

One branch, `phase-1-modules`. Each line is one commit, so any one can be
reverted alone.

1. `src/modules/types.ts` and an empty `registry.ts` with its checks.
2. One commit per module folder (13), each a `module.ts` and re-exports.
   No component moves.
3. `features.ts` reads the registry.
4. `ManagerShell.tsx` builds its tabs from the registry.
5. `proxy.ts` builds `PROTECTED` and `NEEDS_CASE` from the registry. The
   matcher stays written out, with a test that it covers every route.
6. The desk and the pages take their gate keys from the registry.
7. The tests (1.1 to 1.7), then the click-through list (1.8) for you.

Nothing is merged until all of 1.1 to 1.8 pass.
