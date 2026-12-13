# Story bible — Platform 9

Case 03 · theme: bazaar (Modern India) · India, 9 November to 29 December 2016.

## In one paragraph

The night after demonetisation is announced, undercover Income Tax
inspector Arun Pillai is killed in a First AC coupe on Platform 9, Chennai
Central. He had been carrying old notes for a ring that swaps them through
corrupt bank branches before the 30 December deadline. GRP Sub-Inspector
Raj, the youngest officer on the shift, is handed the case so that he'll
file it as a robbery. He follows the dead man's timetable instead: Chennai,
Bengaluru, Secunderabad, Mumbai. The killer is his own mentor, Inspector
Prakash Rao. The man giving the orders is Arun's boss, Joint Director K.
Menon.

## The full design

The complete case design (timeline, cast, evidence, puzzles and the
original interview knowledge base) is in the Claude doc "The Last Train
from Central — Case File". This folder is that design in the app's format.

## Files in this pack

| File | For |
|---|---|
| full-story.md | The whole story, and what is released when |
| answer-key.md | Answers, locks, endings, marking |
| whats-missing.md | What is still to do |
| 11-image-prompts.md | Prompts for the pictures |
| files/10–22 | People, with their interviews |
| files/30–43 | Records and places |
| files/44–49 | Personnel files, by request |
| 03-locks.md, locks.py | The 15 locks (locks.py goes into the builder) |
| 05-devices.md | The four devices |
| 06-map-and-timeline.md | The map, the places, the timelines, the coupe scene |
| 07-requests.md | The request desk, interviews included |
| 08-slide-story.md | The 23 slides |
| 10-run-book.md | Running the night |

Interview questions can carry `- Needs:` (what the team must hold:
exact titles, `flag act2` / `act3` / `act4`, or `asked <question>`),
`- Priority:`, `- Shows:` (slides), `- Gives:` (items) and `- Keywords:`.
They need schema-v76. Build the seed with
`python supabase/build-case-03-seed.py`.

All train numbers, names, banks and phone numbers are fictional.
