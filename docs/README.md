# Mystery Nights — all the documents

Everything written about this game is in this folder. Start here.

**In one paragraph.** Mystery Nights is a detective game for live events.
Teams of two sign in on their own laptops. Slides tell the story and hand out
files, locks, phones, scenes and people to question. The team opens locks to
move on, and at the end names who did it. Annika Madakatte writes the cases
and runs the nights from the Control Room (`/manager`). The first event was
on 24 October 2026, with *Falling Star*.

## Picking up the work

Read these in order. It takes about half an hour.

1. [STATUS.md](STATUS.md): what works today, what doesn't, and what is next.
2. [AGENT-GUIDE.md](AGENT-GUIDE.md): how the code fits together, the rules to
   follow, and how Annika likes to work.
3. [MANUAL.md](MANUAL.md): running it, writing a case, changing the
   database, every table, and what to do when something breaks.
4. Then only the part you are working on, from the lists below.

**Annika:** your document is the [MANUAL](MANUAL.md).

## Which document is right

If two documents disagree, trust them in this order:

1. The code and the SQL.
2. `STATUS.md`.
3. `AGENT-GUIDE.md` and `MANUAL.md`.
4. Everything else. The plans and the session notes were true on the day
   they were written.

For a story, the markdown in its `case-NN` folder is the source. The seed SQL
is built from it.

## The lists

### Running an event (`event/`)

| File | For |
|---|---|
| [event/rule-book.md](event/rule-book.md) | Volunteers: every step, from sign-up to the accusation. Written for Falling Star. |
| [event/Rule-Book.docx](event/Rule-Book.docx) | An older Word copy of the same, from October 2026. The markdown one is newer. |
| [event/How-The-Game-Works.docx](event/How-The-Game-Works.docx) | A walkthrough for players. **Old:** it tells an early version of Falling Star. |
| [event/Mystery-Nights-Proposal.docx](event/Mystery-Nights-Proposal.docx) | The proposal to the head of department. **Old:** same early story. |

### The cases

These folders hold every answer. Keep them away from players.

| Case | Theme | State | Begin with |
|---|---|---|---|
| [case-01/](case-01/00-gm-guide.md) *The Hour Hand Lies* | noir | Finished, not being run | `00-gm-guide.md` |
| [case-02/](case-02/13-the-story.md) *Falling Star* | cyber_cia | Finished. Played on 24 October 2026. | `13-the-story.md`, then `10-run-book.md` |
| [case-03/](case-03/00-story-bible.md) *Platform 9* | bazaar | Written as a draft. Never played. | `00-story-bible.md`, then `whats-missing.md` |
| [story-b/](story-b/00-draft.md) *The Temple Bell* | pichwai | A short draft, to prove the builder | `00-draft.md` |

### The system (`architecture/`)

| File | What it is |
|---|---|
| [03-database-workflow.md](architecture/03-database-workflow.md) | **Read before any SQL.** The test database and the steps. |
| [10-interviews-that-open-up.md](architecture/10-interviews-that-open-up.md) | How interview answers wait, win and hand things over |
| [08-words-for-approval.md](architecture/08-words-for-approval.md) | Screen words waiting for Annika |
| [09-theme-words.md](architecture/09-theme-words.md) | Each theme's words, waiting for Annika |
| [01](architecture/01-engine-proposal.md), [02](architecture/02-phase-0-1-plan.md), [04](architecture/04-phase-1-start.md), [05](architecture/05-phase-2-8-plan.md) | The engine's plans. All built. They explain **why** it is made this way. |
| [06](architecture/06-phase-1-checks.md), [07](architecture/07-phase-2-checks.md) | The checks from those days |

### The look

| File | What it is |
|---|---|
| [themes/indian/README.md](themes/indian/README.md) | Old India and Modern India: every screen, where the code is, and the **credits for the 3D models** |
| [themes/indian/film/README.md](themes/indian/film/README.md) | How to film the front doors again |
| [audio.md](audio.md) | The music and sound files |

### The past (`history/`)

| File | What it is |
|---|---|
| [2026-11-03-engine-rollout.md](history/2026-11-03-engine-rollout.md) | The one-time steps that put the new engine live |
| [sessions/](history/sessions/) | Notes from the working sessions up to the first event |

## Keeping this useful

- Every new document goes in this folder, with a line in the lists above.
- When work finishes, change `STATUS.md` in the same commit.
- Two files stay outside because tools look for them there: `AGENTS.md` (and
  `CLAUDE.md`, which loads it) and the short `README.md` in the main folder.
