# Session summary — Mystery Nights

Covers 5 September to 30 October 2026.

---

## 1. Supabase dashboard "refused to connect"

Not an app problem. It was the email-template **Preview** pane in the Supabase
dashboard, which renders inside a sandboxed iframe. When that frame is blocked
you get a grey box.

Causes, in order: ad blocker or Brave shields, strict tracking protection, a
private window blocking third-party cookies, or a transient dashboard fault.

Workaround: use the **Source** tab instead. It is the real editable HTML and
Save works regardless of whether Preview renders. Auth and email delivery are
unaffected.

---

## 2. Deleting two user accounts

Wrote SQL to remove everything belonging to `annikruthi@gmail.com` and
`annikabtsarmy@gmail.com`.

The FK graph does the work: `players.user_id` and `admins.user_id` both
cascade from `auth.users`, and every player-owned table cascades from
`players.id`. So one delete from `auth.users` unwinds the whole chain.

Supplied a preview `SELECT` first, then the delete wrapped in a transaction so
it can be rolled back if the row count is not 2. The query also matches on
`auth.identities` in case either account signed in through Google.

Notes:
- `created_by` columns use `on delete set null`, so shared content survives
  and only loses its author. That is intended.
- The `on_auth_user_created` trigger recreates a fresh `players` row on their
  next sign-up, so they rejoin clean.
- Storage objects are not touched.

---

## 3. Landing page — the corridor film

`public/landing.mp4` now runs behind the CIA entrance at **0.25× on a loop**.

The old entrance drew its room in CSS: six wireframe monitors on a curved
wall, a perspective floor grid, light spilling onto a table. All of it existed
to fake depth the footage has for real, so it was removed rather than left
underneath.

What the rework did:
- Footage sits behind all three acts and dollies in on `--p`, so scrolling
  walks the corridor.
- `playbackRate` is re-asserted on `loadedmetadata`, `canplay` and `play`,
  because it is not an attribute and resets whenever a source loads.
- Door leaves became smoked glass instead of opaque, so the corridor is
  visible before they part.
- The palette is scoped to `.approach` only, not the global theme block —
  grading the entrance to its own footage is right, dragging every cyber page
  toward one video is not.

Committed as `4731362`, merged fast-forward to `master`.

---

## 4. Dim text, site-wide

Measured contrast rather than eyeballing it. Several tokens were below the
4.5:1 floor, and the interface is mostly 9–11px tracked-out mono, which needs
more contrast than body copy, not less.

| Token | Was | Now |
| --- | --- | --- |
| cyber `--th-text-faint` / `--th-mute` | 2.65:1 | 4.81:1 |
| cyber `--th-card-dim` | 2.23:1 | 4.68:1 |
| cyber `--th-card-text` | 3.99:1 | 5.74:1 |
| cyber `--th-label` | 4.45:1 | 6.53:1 |
| cyber `--th-text-dim` / `--th-mute-warm` | 5.07:1 | 7.56:1 |
| noir `--th-mute` | 3.17:1 | 5.00:1 |
| noir `--th-mute-warm` | 4.79:1 | 6.00:1 |
| noir `--th-text-dim` | 5.05:1 | 6.55:1 |

Only lightness moved; hue and saturation were preserved. `.paper-noir` was
synced so the two noir copies do not drift.

**Left alone on request:** noir's paper tokens. Noir surfaces are light paper
with dark ink, so `--th-label` at 4.27:1 would need to go *darker*, not
brighter. Not done.

---

## 5. HOD proposal

Built a web version and a formal Word document for proposing the event to the
Head of Department.

**Both were written against the wrong case.** They used `docs/case-01` — *The
Hour Hand Lies*, the 1897 noir case — because it was the only written case
pack in the repo. The actual event is the cyber CIA case. Annika has since
replaced them herself.

Agreed event parameters, which still hold:
- 30 teams of 2, so 60 participants.
- Registration fee per team.
- Mainly framed as an event, not as a software project.

One finding worth keeping: **releases in the Control Room are scoped to one
session at a time**. Staged pacing across 30 teams would mean roughly 270
manual toggles mid-event. The workable format is to release everything up
front and let the puzzle chain set the pace.

---

## 6. Deep-approach reference — built and deleted

Built a standalone vanilla HTML/CSS/JS reference for a second sticky stage
(the seven-layer parallax approach), intended for hand-porting.

Deleted at Annika's request — it did not look good. `public/reference/` is
gone. The `public/approach/*.webp` plates, `assets-src/` and `CyberBriefing.tsx`
were untouched.

---

## 7. Devices — phone and laptop

The main feature of this session. Evidence you operate rather than look at.

### Decisions taken

1. **Laptop contents are server-gated.** Emails and files are not sent to the
   browser until the password is accepted.
2. **Authored in the Control Room**, not seeded in SQL.
3. **The phone opens straight away.** Only the laptop is locked.

### What was built

| File | What it is |
| --- | --- |
| `supabase/schema-v25.sql` | `devices` + 5 content tables, release, progress, 3 functions |
| `src/components/devices/PhoneDevice.tsx` | The handset |
| `src/components/devices/LaptopDevice.tsx` | The laptop |
| `src/components/admin/DeviceEditor.tsx` | Control Room authoring |
| `src/app/preview/device/page.tsx` | Preview with real case content |
| `src/app/globals.css` | Device styles in `@layer components` |
| `src/lib/types.ts` | `DevicePayload` and friends |

### How the security works

`device_emails` and `device_files` have **no player select policy at all**.
Players read them only through `open_device()`, which is `SECURITY DEFINER` and
re-checks access itself. A locked laptop's payload has no `emails` or `files`
keys — the contents are absent from it, not hidden inside it.

`unlock_device()` mirrors `try_lock()`: spends an attempt, says how many are
left, returns neither the password nor the contents.
`grant_device_attempts()` lets the manager hand out more tries.

### The interface

The phone is a phone: notch, status bar that inverts between the wallpaper
home screen and the white apps, app tiles, 44px avatars, grey and blue
message bubbles, a call log. The laptop is a laptop: lid, camera dot, hinged
base, a lock screen, then a desktop where **apps open as windows** with a
title bar and three traffic lights.

Colour here is hardcoded on purpose, and it is the only place in the project
that does this. A phone does not change colour because of the active theme.

A labelled **`‹ Desktop`** button was added to the window title bar after the
red traffic light proved undiscoverable.

---

## 8. Case 02 storyline, as given

Richard Hale, President of the CIA, is found dead. His laptop, wallet and
phone are at the scene.

| Role | Name |
| --- | --- |
| President of the CIA | Richard Hale |
| Head of Operations | Victoria "Vicky" Morgan |
| Director of Tactical Operations | Marcus Reed |
| Director of International Affairs | Daniel Carter |
| Director of Cyber Operations | Ethan Cole |
| The President's Right-Hand Man | Adrian Blake |

**The chain:** the phone holds a birthday message to Adrian Blake by full
name. His birthday is the laptop password. Inside the laptop are work emails
and one photo folder, where a picture is filed under his initials.

Four directors believe the succession is theirs to compete for. It is not —
Blake decides it, and they did not know he existed in that role. So the killer
is someone not close enough to Hale to know there was a fifth name. Morgan
knows and helps Blake. Cole worked it out and withdrew. Carter recently
visited a hostile nation. Reed controls the SWAT teams, and the weapon is
restricted to them.

The preview page content was written to this, including the chain. The
password there is `121184`.

---

## 9. Landing video not loading — fixed

Not the file or the route: `/landing.mp4` served 200, `video/mp4`, full
5.1 MB, and `readyState` was 4 with the rate correctly at 0.25. It was
**paused** — the browser refused autoplay.

The bug was in the original effect:

```js
void film.play().catch(() => {});
```

with a comment claiming the poster frame would stand in. **There is no poster
frame.** The element has no `poster`, so a refused autoplay renders nothing.

Now the refusal is recovered from: the first `pointerdown`, `keydown`,
`touchstart` or `scroll` retries playback, a success latches a flag, and
`load()` is called if the element never started fetching.

Verified: after one real click, `currentTime` went 0 → 3.82.

---

## 10. Registration emails

Pulled 32 college emails from the registration sheet.

Two errors found in the form data, both since confirmed:
- **Likhitha R Shetty** was listed with Krithi A's address. Correct:
  `nn25aid031@nmamit.in`
- **Amulya A** was listed as `nnm24ad0007@nmamit.in`, three zeros. Correct:
  `nnm24ad007@nmamit.in`

Raveesh Shetty registered twice, alone and in team Pikachu, with the same
address.

---

## Open items

1. **`schema-v25.sql` has not been run** in Supabase. Until it is, the DEVICES
   tab will fail on missing tables.
2. **No release grid for devices.** `SessionsPanel` has grids for files,
   scenes and locks but not devices, so `session_device_access` never gets a
   row and `open_device()` refuses with "This device has not been released to
   you." Schema and realtime are already in place; only the grid is missing.
3. **No entry point in `EvidenceDrawer`.** A device cannot be opened from the
   desk yet.
4. **`public/` is 455 MB.** Three screen recordings account for ~290 MB of
   that, the largest 203 MB. Everything in `public/` ships with the deploy.
   They are untracked, so git is clean. Left in place.
5. **The two `animation-*.mp4` files** are deliberately unused. Not to be
   deleted.
6. **No GM pack for Case 02.** `docs/` holds only `case-01`. The Falling Star
   has no run sheet, narration script or answer key.

---

## Things I got wrong

Recorded so they are not repeated.

- **Overwrote `supabase/schema-v22.sql`.** Checked version numbers early in
  the session, then reused that stale answer instead of re-checking. v23 and
  v24 had landed in between. The file was committed, so `git checkout`
  restored it exactly and nothing was lost. The devices migration became v25.
- **Wrote the HOD proposal against the wrong case.** Assumed the documented
  case was the one being run. Should have asked which storyline the event
  uses, especially having already seen `MAY THE BEST WIN` as the active case
  name in a screenshot.
- **Misread black screenshots as a rendering bug.** The Browser pane was
  hidden, which stops `requestAnimationFrame` and pauses video. Cost a
  debugging detour on the corridor film and again on the deep-approach stage.
- **Several pieces of UI shipped unverified.** `/preview/*` is admin-gated and
  I have no credentials, so the devices, the editor and the preview page are
  checked by build, types and lint only. Nobody has watched me look at them.
