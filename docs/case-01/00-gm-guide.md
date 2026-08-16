# Case 01 — The Hour Hand Lies

**Ashgrove House · the eleventh of March, 1897**
**Game master's copy. Do not show players.**

A cryptography case for Mystery Nights. Two hours, three to six players.
Everything is written to the pieces the app already has — folders, pages,
evidence and four locks.

---

## The one-paragraph version

Ashgrove House, on Candle Lane, holds the late Sir Edmund Vane's collection:
two hundred and fourteen clocks, opened to subscribers on Tuesday evenings and
wound through Tuesday night by the Keeper of the Clocks, **Nicholas Fenner**.
On the twelfth of March he is found in the winding room with the back of his
head broken by a long-case driving weight.

Fenner kept a second set of books — what the Tuesday subscriptions really came
to, and what reached the bank — written in cipher, because somebody in that
house taught him how. That somebody is **Mr Tobias Grieve**, the house steward,
eleven years in the Royal Engineers' Telegraph Battalion as a cipher clerk, who
had been lifting a share of every Tuesday for two years.

Grieve got the pages. He did not get the keyword, because Fenner kept it behind
the dial of the fourth long-case clock in the Long Gallery.

The great clock in the hall says a quarter past three. Fenner died between ten
to three and ten past. **Grieve stopped that clock on his way out** and set the
hands — and the time he chose was lifted, without his ever deciding to, off the
little dead presentation dial screwed to the hall wall above the coat pegs,
which has read a quarter past three since before he was hired.

That same dial, seen in the mirror beside it, is the number on the strongbox.

---

## What actually happened

| | |
| --- | --- |
| 18:00–22:00 | Tuesday viewing. Subscribers through the Long Gallery. |
| 23:15 | The subscription box is counted in the steward's room and locked. Mrs Amberley enters the figure and stops there, as instructed. |
| 00:40 | Fenner begins the weekly wind. Two hundred and fourteen clocks, and it takes him until three. |
| 01:50 | Fenner writes the last entry in the winding book. It is not words. It is dots and dashes. |
| 02:10 | Mrs Amberley signs out at the porter's desk and goes home. |
| 02:25 | Lady Constance winds the great clock in the hall — she does it herself, every night — and goes up. |
| 02:40 | Miss Marchmont leaves by the garden door. She is at Dr Aubrey's step by ten to three, which is where she will not say she was. |
| 02:50 | Grieve locks the steward's room. Tuesday. Always Tuesday, and always alone. |
| 02:55 | Grieve comes into the winding room and asks Fenner for the pages. Fenner gives them to him — they are ciphertext, and useless. |
| ~03:02 | Grieve understands there is a keyword he has not got, and that he is not going to be given it. It is quick. A brass driving weight off the bench. Fenner's hand is in the subscription-box lock as he goes down, and the key bends. |
| 03:10 | Grieve searches the room. He does not think to count along the gallery. |
| 03:14 | On his way out he opens the case of the great clock, stills the pendulum and moves the hands. He wants a time on the record he can be elsewhere for — a constable sees him on Candle Lane at twenty past. **He does not choose a quarter past three.** It is the time on the dead brass dial over the coat pegs that he has hung his hat under for nine years. The number was already in him. |

**Medical evidence puts death between 02:50 and 03:10.** The stopped clock is
the only thing in the house that says 3:14, and it was the killer's own hand
that put it there.

---

## Why each of them looks guilty, and isn't

- **Lady Constance Vane** — told her bookkeeper, in writing, to leave the
  Tuesdays alone until after the subscription renewal. She knew money was going
  and wanted it buried rather than found, because a scandal would empty the
  subscription list. That is a motive to conceal a fraud, not to kill. *The
  loudest wrong answer in the case; expect the room to spend forty minutes on
  her.*
- **Miss Isolde Marchmont** — poet, Fenner's former fiancée, and the anonymous
  setter of a weekly acrostic in a ladies' periodical. Her published grid is
  where the keyword comes from and she has no idea. She lies about where she
  was because she was at a physician's door at three in the morning for chloral
  she will not admit to needing.
- **Mrs Ruth Amberley** — took two pounds a month to leave the Tuesdays alone.
  Guilty of that and terrified of it.
- **Nicholas Fenner** — not innocent either. He was assembling the ledger to
  use, not to hand in.
- **Mr Tobias Grieve** — the killer. His statement is the *cleanest* of the
  five and that is the tell: he does not contradict himself because he was
  trained to draft a signal before sending it. The contradiction is in a
  document he keeps himself — and in a Roman numeral.

---

## The three research clues

Real facts, findable in one search. Each has a fallback below.

1. **`.... . / -.- -. --- .-- ...`** — the last entry in the winding book,
   timed ten to two, an hour after the subscription box was counted. It is
   Morse, in a year when Morse is simply how the country talks to itself. It
   reads **HE KNOWS**.
2. **QUO FAS ET GLORIA DUCUNT** — engraved on a brass vesta case found under
   the winding bench. Fenner did not smoke. It is the motto of the **Corps of
   Royal Engineers**, and one search puts the case in Grieve's pocket and
   Grieve in a room he has twice sworn in writing he never entered. *The hinge
   of the case.*
3. **IIII, not IV.** Grieve keeps the house day-book, and on that night's page
   he sketched the hall dial to record the time he left. He drew the four as
   **IV**. Every dial in that house — every dial in the collection, and very
   nearly every clock dial ever made — writes it **IIII**. He wrote down a
   clock he had not looked at, because he already knew what its hands were
   going to say. He had set them himself.

---

## The cipher chain

Field-by-field text in [`03-locks.md`](03-locks.md). Solutions only:

| # | Kind | Ciphertext | Method | Answer |
| --- | --- | --- | --- | --- |
| 1 | text | `TLYPKPHU` | Caesar, seven hours fast | `MERIDIAN` |
| 2 | text | `NIYQQ LTUQJ FCUBH QUEC` | Vigenère, key MERIDIAN | `FOURTH DIAL` (plaintext: BEHIND THE FOURTH DIAL) |
| 3 | text | `ELH NSLC LDTH CTIV` | Vigenère, key LEDGER | `THE HOUR HAND LIES` |
| 4 | keypad (4) | the mirrored dial photograph | 12:00 − 3:14 | `0846` |

The escalation is deliberate. One teaches that letters move. Two teaches that a
word moves them differently each time. Three is the same method with the word
hidden instead of handed over. Four changes gear entirely, so the ending isn't
a fourth alphabet exercise — it's a clock face, read backwards.

---

## Grant order

Never grant ahead of this. Each lock's key is in the folder granted before it.

| Step | Grant | Opens |
| --- | --- | --- |
| 0 | **Ashgrove House — the winding room** | Lock 1 is live at once; the winding book is in the scene |
| 1 | **Fenner, Nicholas** · **Vane, Lady Constance** | The motive, and the red herring |
| 2 | after Lock 1 → **Marchmont, Isolde** | The acrostic. Lock 2 becomes solvable |
| 3 | after Lock 2 → *(nothing)* | The search, run by mouth — no floor plan |
| 4 | correct hotspot → **Behind the fourth dial** | Locks 3 and 4 |
| 5 | when they start asking → **Grieve, Tobias** · **Amberley, Ruth** | The day-book, the rota, the service record |

---

## Two-hour pacing

| Elapsed | Beat | If they stall |
| --- | --- | --- |
| 0:00–0:15 | The house, the body, the first two folders. | — |
| 0:15–0:30 | Lock 1. | Give the hint: A becomes H. |
| 0:30–0:55 | Marchmont's folder. Lock 2. | The hard one. Release the hint at 0:45 unasked: B + M = N. |
| 0:55–1:10 | The gallery search. | If two searches go to the cellar and the workshop, mention that a housemaid saw Fenner "counting along the cases with his hand." |
| 1:10–1:25 | Behind the dial. Lock 3. | Point at the flyleaf. |
| 1:25–1:45 | Grieve, Amberley. The vesta case. The numeral. | Say out loud: "has anybody looked up what's cut into that vesta case?" |
| 1:45–2:00 | Lock 4, the accusation, the read-out. | "If you saw a clock in a looking-glass, what time would it really be?" |

Hints are free. The pleasure of this evening is the argument at the board, not
a stuck Vigenère. Spend hints to get them back to the board.

---

## Ending it

Take the accusation **before** you open the strongbox. One name and one reason
from each player, written up where everyone can see them, and no reaction from
you to any of them — a flicker on the right name throws the last ten minutes
away.

Then let them enter the four figures themselves.

---

## Files in this pack

- [`09-run-sheet.md`](09-run-sheet.md) — **one page for the night.** The
  truth of the case, the release order step by step, the hints to say out
  loud, and every answer in one table. If you read nothing else, read this.
- [`08-slide-story.md`](08-slide-story.md) — **the deck.** The whole case as
  slide beats, third person, present tense, dialogue written out, with hard
  stops where the app takes over. The spine of the evening.
- [`07-narration-script.md`](07-narration-script.md) — the spoken version, if
  you would rather play the suspects live. Tempo and tells for each of the five.
- [`01-crime-scene.md`](01-crime-scene.md) — the opening folder
- [`02-suspects/`](02-suspects/) — five folders
- [`03-locks.md`](03-locks.md) — the four ciphers, field by field
- [`04-evidence.md`](04-evidence.md) — twelve pinboard cards
- [`05-floor-plan.md`](05-floor-plan.md) — Ashgrove House and its hotspots
  *(not seeded — the search is run by mouth until the floor plan works)*
- [`06-the-notebook.md`](06-the-notebook.md) — what is behind the fourth dial
