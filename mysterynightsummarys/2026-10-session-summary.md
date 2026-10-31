# Session summary: getting ready for 70 players

October 2026. Case 02 (Falling Star) only. Case 01 is not being run.

## 1. Invite text

- Wrote a short invite for Mystery Nights.
- Then a Case 02 version for the Google Form description: plain text, under 5 sentences.
- It stops at "the President is missing". It doesn't mention the death.
- You later said "nvm", so it wasn't used.

## 2. Can the app hold 70 players?

- First answer: not in one big room. The main problem was the pinboard. Every player shared one live channel, and moving a pin sent a message to everyone.
- Then you told me rooms are 2 players. 70 players = 35 rooms.
- With 2-player rooms, almost all the load problems go away.
- **You probably don't need Supabase Pro.** The free tier covers it.
- The one free-tier limit still close: about 100 channel joins per second. That only matters if all 70 desks load in the same second when you open the hall.
- Moving to another free host would not help. Stay on Vercel + Supabase.

## 3. Pinboard turned off

- Removed the pinboard buttons from both desks and the menu.
- `/pinboard` now sends people back to the table.
- The old page is kept as `src/app/pinboard/page.tsx.disabled`, so it can come back.
- Still to decide: the "step off the case" message on the home page still mentions the pinboard.

## 4. Slides now arrive on their own

- Before: every browser asked "is there a new slide?" every 25 seconds.
- Now the database sends the slide itself when something happens:
  - a lock is solved: its slide fires straight away (v34)
  - you open the case: the opening slides fire straight away (v34)
  - the last accusation is filed: the reveal happens straight away (v35)
- The browser still checks every 3 minutes, only as a safety net for timed slides. Case 02 has none.
- Points were never on a timer. The score is worked out from locks solved, scenes found and correct names.

## 5. READY and RUN NEXT

- First change (v33): "ready" slides waited for you to press RUN NEXT.
- With 35 rooms that was too many presses, so (v36) a ready slide fires by itself when the room is ready. RUN NEXT stays as your override for a stuck room.
- The Control Room shows "1/2 READY" for each open room, refreshed every 10 seconds.

## 6. Slides as a PowerPoint deck (v37)

- You run the game after everyone presses READY in the waiting room. Players go to the desk.
- Each player presses **START** on their own laptop. Nobody waits for anyone.
- **NEXT** and **BACK** move through the slides. Arrow keys work too. Esc closes.
- After closing, the button says **SLIDES** and reopens the deck.
- On the last slide:
  - if the next slide needs a lock (slide 6 → 7), NEXT says there's nothing more yet. The deck opens by itself when the lock is solved.
  - if the next slide is a "ready" one (slides 11 and 12), one player pressing NEXT brings it in for both.
  - NEXT can never skip past an unsolved lock.
  - two players pressing NEXT at once move one slide, not two.
- The READY button on the desk is gone.

## 7. Other fix

- `.vercelignore` was leaving out `landing.mp4`, so the landing page video was missing on the live site. Fixed.

## 8. Database migrations

- You ran v33, v34, v35, v36 and v37. No errors.

## 9. Committed and pushed to master

- `67fdb68` Stop .vercelignore leaving out the landing video
- `00d1c36` Make the slides a deck each player clicks through

Not committed (your own work):

- `docs/case-02/07-requests.md`
- `src/components/CyberCiaLanding.tsx`
- `supabase/case-02-seed.sql`
- `supabase/schema-v31.sql`. v33–v37 depend on this file, so commit it when it's ready.
- `src/app/preview/file/`

## 10. Still open

1. New button text for you to rewrite:
   1. `START`
   2. `SLIDES`
   3. `‹ BACK`
   4. `NEXT ›`
   5. `TO THE DESK ›`
   6. `THERE ARE NO FURTHER SLIDES AT PRESENT; THE NEXT ONE WILL OPEN BY ITSELF WHEN IT ARRIVES.`
   7. `SLIDE 03 / 06`
2. The new deck hasn't been checked in a browser yet. Try it in a test room.
3. Before the event, do a rehearsal with about 10 browsers across 5 rooms.
4. The README's migration list stops at v7.
5. A cap of 2 players per room, if you want to stop a third person joining with a code from the scoreboard.
