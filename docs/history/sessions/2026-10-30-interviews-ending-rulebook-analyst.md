# Session summary — interviews, the case ending, the rule book, the analyst

Covers one working session, 11–30 October 2026. Other sessions were editing
the same repo at the same time; this only covers what was done here.

---

## 1. Interviews became one per arc, then became a request

**The rule you set:** the interview page is always open, a team questions one
person per arc, they cannot go back to that person, and the arc ends when the
lock is solved. Closure is medium — a closed interview leaves a short summary.

**Built:** `schema-v28.sql`. A round counter on the session, a cap on the
storyline, a flag on the beat that turns the round, a summary column on the
folder. The roster page shows four states — open, closed, available,
unavailable.

**Then you changed it** (your handwritten notes): every interview must be
requested, from the desk. Built as `schema-v30.sql`. A request can name a
person; asking for them spends the arc's interview. The roster stopped being a
way in — a name you can still ask for reads **ASK AT THE DESK**.

Eight interview requests were drafted in `07-requests.md`, one per person,
all marked draft.

A refusal from the cap is deliberately **not logged**: the name stays on their
menu and nothing goes on their record, so one misclick cannot burn a person
they never met.

---

## 2. The summaries were written, then cut back

First version restated every fact — the country, the serial number, the badge
window, the slipped tense. That made spending an interview early cost nothing
and sitting through one gain nothing.

Recut so a summary carries **the impression, not the evidence**: who was in the
room, what they refused, one anchor. A team is told Carter slipped on a tense.
They are not told what he said.

Menon's keeps the one fact the case cannot continue without — that the traffic
copy has a field no relay writes.

---

## 3. Slides 11 and 13

Redrafted for one-per-arc. Slide 11 lost "You may interview two of them" and
ended on `[ INTERVIEW ROOMS ARE OPEN ]`. Slide 13 became "One more".

*Later, in another session, slide 13 was cut entirely and slide 11 was given
`Interviews: 2`.* The deck now opens both interviews at once.

---

## 4. 162 is a man, not a dock

**Your decision:** the forged newspaper cutting hides a personnel code, not an
address. The Yard reading is gone.

Every head's file now carries a three-digit code — Morgan 118, Carter 149,
**Reed 162**, Cole 173, Blake 205 — so no number stands out.

**Arc 7 written down** in `02-arcs.md`: the code leads to Reed, Reed leads to
the armory, the gun is missing, Reed denies it, the logs date the gun to
Carter's trip, and the accusation opens. Carter wins it. Reed loses it.

Not built: the lock, the armory folder, the logs, the closing slides.

---

## 5. Every person got a file

Two pages each, for all eight: a **summary** (code, clearance, status, what
they are responsible for) and a **medical**.

The medical page is the cover sheet only — when the exam was, who signed it,
fit or not — ending in *FINDINGS WITHHELD*. The real findings stay behind the
five medical locks, which is the whole of arc five. Each cover sheet carries
one visible oddity: Cole's exam was unscheduled and his fitness is withheld;
Blake's physician is *not one of ours*.

No dates of birth anywhere. Blake's is the laptop password.

---

## 6. The rule book

New, for volunteers: how the game works, as opposed to the run book, which is
what to do on the night.

Written first as thirteen explaining sections. **You rejected that shape** and
gave the one you wanted — literal steps, in order, naming what to press. It is
now **57 numbered steps**: open the link, use a college email, press the case,
press TAKE THE CASE, read the code out, the teammate types the code instead of
picking a case, both press READY, and so on through interviews, files, locks,
devices, scoring and the end.

Two things stayed as tables: the points, and **"When they say it is broken"** —
seven things teams report that are not faults.

Files: `docs/00-rule-book.md` and `docs/Rule-Book.docx` (four pages).

One correction made along the way: the book had said tries belong to the room.
They do not. The **limit** is per player; the **scoring** counts what both of
them spent.

---

## 7. The Vercel build failure

`.vercelignore` said `supabase`, which matches a directory of that name at any
depth — so `src/lib/supabase/client.ts` and `server.ts` never reached the build
machine and the deployment died on 34 unresolved imports, while building clean
locally. Both entries are anchored to the repo root now.

---

## 8. The analyst — a way out for a team who cannot solve a lock

**Your decision:** they get to reconstruct the answer, for no points.

Built as `schema-v53.sql` plus the panel in `src/components/LockCase.tsx`.

- It appears only when **every** agent in the room has spent **every** try. One
  player burning five guesses must not spend their partner's chance to earn it.
- The answer comes back **in pieces** — its words, or its letters if it is one
  word — shuffled. They click them into order.
- Unlimited goes. They hold the whole answer, so a wrong order is a slip.
- It marks `passed`, the flag `schema-v46.sql` added for the manager's PASS
  button, so the standings already refuse to pay for it and leave it out of the
  locks a room has opened.
- A reordering is never logged as a guess.

---

## 9. What is not done

- **`schema-v53.sql` has never been run.** Until it is, the analyst button
  errors. It has also never been tested against a real Postgres.
- **The six landing-page screenshots.** The frames in `CyberBriefing.tsx` take
  an optional `src` and still show placeholders. Two shots exist (the interview
  room and the standings); the desk, a dossier, the evidence viewer and the
  board need a throwaway case to photograph — you were going to set one up.
- **The eight interview requests are drafts**, yours to cut or rewrite.
- **`src/app/preview/file/page.tsx`** was added so a person's file can be read
  before the seed is run. Keep it or bin it.
- The rule book points at "the hint Annika has" without naming
  `09-answer-key.md`.

---

## 10. Two mistakes worth remembering

**I overwrote two migrations.** I wrote the analyst as `schema-v46.sql`, then
as `schema-v50.sql`, not realising other sessions had already taken both
numbers. Both were restored with `git checkout` straight away and nothing was
lost. Mine ended up as v53. The repo now runs past v54 — check the highest
number before writing a migration.

**I reported a bug that was not one.** I said the file viewer skipped page 2.
It does not. A clean test — one keypress from a fresh load — lands on page 2
correctly. What I saw was my own batched clicks landing on the invisible
next-page overlay, which covers the right third of the paper.
