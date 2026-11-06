# What's missing — Platform 9

Updated 6 November 2026. **This folder (docs/case-03) is now the pack.**
Edit here, not in Downloads, then rebuild the seed.

## Done in the pack

- **The slides are rewritten:** 23 slides, no thoughts for Raj, plain
  English.
  - Act 1 points at Deepak.
  - The stopped clock is in Act 3 (new slide 18).
  - Each act's first slide says what the wait cost Raj.
- **The locks are rewritten:** 15 locks, none named in its own prompt.
- **The request desk:**
  - 18 interview requests, including Rekha by phone in Act 1 and the second
    visits;
  - 6 personnel files;
  - the B2 family who clear Deepak.
- **Giveaways are gated:** every early giveaway now has a `- Needs:` line
  (Rao's limp, Iqbal and Farhan's Act 3 lines, Babu's rake, and so on).
  Iqbal, Farhan and the CCTV log say "khaki", not "GRP". Meenakshi no longer
  says "Joint Director".
- **Rekha:**
  - Act 1, by phone: Marina, and "not on the phone".
  - Act 2, visiting: "his train and his seat".
- **Meenakshi** mentions the laptop, so slide 12 makes sense.
- **New files:**
  - PF1 maintenance log;
  - Rao's, Deepak's and Arun's service records;
  - Venkat's trade file, Sunita's staff file, Menon's officer profile;
  - the rain-cape kit register;
  - a 20-row staff directory with look-alike numbers.
- **The phones:** full numbers. The riddle arrives on 1 December, with "get
  rid of this phone", so the drain phone makes sense. "Lot 1 with you.
  Safe." says where the cash went.
- **Timelines:** the murder-night timeline no longer gives the clock away.
  There's a second, optional timeline for slide 18.

## App work

Done (6 November):

- **Interview answers that wait, win and act** (schema-v76).
  `- Needs:`, `- Priority:`, `- Shows:`, `- Gives:` and `- Keywords:`
  all work. Sunita's Lot 2 answer shows slides 15 and 16.
- **People can come back.** That was already true since schema-v51: a
  second interview in a later act costs one of that act's interviews.
- **The seed builder:** `python supabase/build-case-03-seed.py` writes
  `supabase/case-03-seed.sql`. The story checker finds no problems.

Still to do:

1. **Two names in the accusation** (Rao and Menon), the six questions with
   points, and Ending A or B. Today it takes one name: Rao.
2. **The How to play card** comes from Falling Star. It needs to come from
   the story.
3. **The Story Builder's INTERVIEWS tab** can't edit a question's Needs,
   Priority, Shows, Gives or Keywords yet. Write them in the pack.
4. **"I don't know" lines:** the people files have none yet. Add a line
   `Declines: first / second / third` in each person's Interview section.

## Still to do: you

- **Pictures:**
  - the 13 people's figures;
  - the map (India, close up on the south and west);
  - evidence photos: the Locker 114 photo, the Gymkhana photos, the
    waybill, the rain-cape collar, the spanner, and the timetable page.
- **Evidence clues** (the EVIDENCE tab). A starting list:

  | Clue | From |
  |---|---|
  | Khaki waterproof fibres under the fingernails | Postmortem |
  | Squared edge, about 3 cm | Postmortem |
  | Jaw width 3.1 cm | Weapon memo |
  | Staff room opens with the GRP master key | Weapon memo |
  | Camera 14 dark at 23:10 | CCTV log |
  | No camera on the staff exit | CCTV log |
  | Berth 6, TTE quota, no-show | Reservation chart |
  | Receipts on a roll loaded 9 Nov | Receipts |
  | V.I. Traders registered 2 Nov | Venkat's trade file |
  | "GRP. Chennai Central. Senior." | Locker 114 photo |
  | "Bad knee. He walked like it hurt." | Sunita |
  | Kit MAS-07 | Godown |
  | "Put the youngest one on it." | Rao's phone |
  | Four raids called off or empty | Menon's officer profile |

- **The voice note as sound** (optional; the app has no audio player yet).
- **Read every new line and change what you like.** All of it is draft.

## Decisions still open

1. **The final form:** six questions and 10 points, or just the two names?
2. **Ending B:** shown on screen, or read aloud by you?
3. **Selvi:** a volunteer playing her for hints, or no hints?
