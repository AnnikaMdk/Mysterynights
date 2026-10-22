# The arcs — Case 02

The spine of the night, as the author laid it out. An **arc** is a run of
slides, not a slide. It matters mechanically for one reason: a team questions
four people in arc 4 and two in arc 7, so the slide that closes an arc is the one
marked `- **Turns the round:** yes` in `08-slide-story.md`.

Nothing here is the deck. This is the order of events the deck has to deliver.

---

## Arc 1 — The building

1. The player arrives at the Agency.
2. They are called in, quietly.
3. The room, and the four heads standing at the front.
4. They are told to investigate. A badge is issued.

**Built:** slides 1–5. **Not built:** the badge. Nothing is handed over on
slide 5 right now.

## Arc 2 — Three days of him

5. Files land on their table.
6. The files are the President's traffic with the Agency — messages, a fax,
   transaction logs, login records.
7. **Lock — find the address.**
8. They travel to it.

**Built:** slide 6, folder *Three days of the President*, lock *The trace*,
slides 7–8.

## Arc 3 — The house

9. **Lock — the door.** Answer `190372`, from the Facilities notice in the
   traffic file.
10. Inside: the cartridge, loose notes, the phone, the laptop.
11. The phone is open. They have it.
12. The laptop is locked, and has to be opened.

**Built:** slides 9–10, *The wallet*, both devices, the phone's notes app, the
laptop password.
**Not built:** a lock on the front door. Slide 9 currently says "the lock
gives on the third try" and opens it for them.

## Arc 4 — Back at the Agency

13. What they have found puts a question against every one of the heads.
14. They come back, and the interview rooms open. This is the first arc in
    which a team may ask for anybody; the slide says so in as many words.
15. **Two interviews this arc.** A team who has already spent one earlier gets
    whatever they have left; when the two are used, the arc moves on.

**Built:** slides 11–13 and the roster.
**Needs:** interviews granted per arc rather than per case, so arc 4 can be
worth four.

## Arc 5 — The files, and the request

16. The heads' own files are asked for at the desk, one name at a time.
17. In the medical records, a team notices Ethan Cole's suspension.
18. They **put in a request** to look into it.
19. The request comes back: he was drugged. They ask for the log files, and
    among the logs is a location.

**Built:** slide 12, the five medical locks, and the request desk
(`supabase/schema-v29.sql`, `/requests`, `07-requests.md`). Seven entries so
far: two granted, five refused. The second grant is a follow-up and stays off
the menu until the first has been asked.
**Open:** the menu is a draft, and it is the author's to cut or rewrite.

> Open: what happens to a team who never notices the suspension, or never asks.
> Undecided on purpose.

## Arc 6 — The cabin, and the second case

20. They go to the location, and they find Richard Hale.
21. He tells them they have passed. There is one more thing.
22. There is a spy in the Agency. They have 48 hours.
23. He hands them a stack of newspaper cuttings. That is the first clue.

**Not built:** the slides, and the lock. The cuttings themselves are written:
six of them, five true and one forged, in `06-cuttings.md`. The forgery hides
a number, and the number is a personnel code.

## Arc 7 — The number, and the armory

24. **Lock — the cuttings.** Five of them survive a search; one does not. The
    forgery gives **162**.
25. 162 is not an address. Every head's file carries a personnel code, and the
    files have been theirs since arc five. 162 is **Marcus Reed**.
26. Reed runs the armory. They ask for it, and a gun is missing.
27. They put Reed in a room. He denies all of it.
28. So they ask for the **armory logs**, and the logs carry a date: the gun
    went out while **Daniel Carter was out of the country**.
29. **The accusation opens.** A passport is seized, movement is checked, and a
    full investigation is launched on whoever they name.
30. **Carter is the answer. Reed is the trap** — he is the man every piece of
    this points at, and he is the loud wrong one, exactly as he has been since
    arc two.

**Built:** the lock on the cuttings (answer `162`), slides 18 to 20, and
both armory requests — *Tier III inventory* (five of six present, T3-0419 out
since 1 December) and *The armory book*, which only appears once the inventory
has been asked for.

**The date does two things.** First reading it clears Carter: the tasking was
raised on 2 December and his travel is 1–8, so he was six thousand miles away.
Second reading it is the point — a standing authority does not raise itself,
anybody on his liaison desk can raise against it, and the Director is never
notified. Reed falsified nothing about this gun. He never knew it was gone.

Settled: he timed it. The record was built to read as an alibi, which is
why the entry was amended the next morning to move the tasking date a day
later — onto a date he could prove he was not in the country for.

---

## What this changes

- **Every interview is requested, at the desk.** The roster no longer hands a
  team a room; they ask for one and the Agency answers. The cap is unchanged:
  one person per arc, nobody twice, and the next arc buys a different name.
- **Nobody can be asked for before arc 4.** The interview requests are off the
  menu until slide 11 releases them, so arcs 1 to 3 are the case on paper
  only. The personnel files stay where they are, from slide 7.
- **Interviews are per arc, and the count varies.** Arc 4 is two; every other
  arc that offers one at all is one. The number belongs on the beat that opens
  the arc, not on the storyline.
- **Two locks in the story are not locks yet** — the front door (arc 3) and
  whatever the cuttings ask (arc 6).
- **The request desk is a new surface,** not a variation on anything that
  exists. Preset requests, a yes-or-no answer, and a release attached to a yes.
