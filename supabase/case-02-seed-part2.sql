-- Part 2 of 2. Run AFTER case-02-seed-part1.sql.
begin;

-- 6. The slide deck, as beats -----------------------------------------
-- Slide 1: The building  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 1,
        $t$The building$t$,
        $t$Your first morning in the building.

You thought it would feel like a big moment. It feels like a bank.

Nobody is told anything on a first day. You are shown a desk and left at it.$t$,
        'start', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 2: The call  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 2,
        $t$The call$t$,
        $t$At nine, your terminal takes a message with no sender on it.

[ TEAM 14 · ROOM 2-C · NOW · THE TWO OF YOU ]

Nobody at the other desks looks up.$t$,
        'start', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 3: Room 2-C  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 3,
        $t$Room 2-C$t$,
        $t$Three floors down. No name on the door.

Four people are standing inside it. Nobody is sitting.

You have read about all four of them. You have met none of them.$t$,
        'start', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 4: The four  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 4,
        $t$The four$t$,
        $t$Operations. Tactical. International. Cyber.

The four heads of the Agency, in a room with two rookies, with the door shut.

The Head of Investigation does the talking.$t$,
        'start', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 5: Find his location  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 5,
        $t$Find his location$t$,
        $t$"At three o'clock this morning, the President's home protocol stopped reporting movement."

"It has reported nothing since."

"We think the sensor has failed. Or that somebody has broken it."

"Either way, this Agency does not take that risk."

A pause. Nobody breathes.

"Nobody in this building knows where the President lives."

"Rookies. It's time to prove yourselves."

"Find his location."$t$,
        'start', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 6: The badge  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 6,
        $t$The badge$t$,
        $t$He puts a badge on the table and slides it across.

"That opens every door in this building and most of the mouths. Use it."

Back at your desk, the terminal is already awake.

Three days of the President. Everything the Agency kept of him, up to the hour he went quiet.$t$,
        'start', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 7: The address  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 7,
        $t$The address$t$,
        $t$The number leads to a house.

The Hollywood Hills. A private road off Mulholland. No name on the deed.

The Head of Investigation reads it twice.

"Move."$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000001$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 8: The ridge  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 8,
        $t$The ridge$t$,
        $t$Two hours of driving. The last twenty minutes climb.

The house stands alone on the ridge, glass on three sides, the hills black behind it.

It is noon, and every light inside is burning.

The gate stands open. The door does not.

Nobody answers. There is a keypad beside it, and its light is on.$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000001$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 9: The room  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 9,
        $t$The room$t$,
        $t$The far wall is glass from the floor to the ceiling, and there is a hole in it at chest height, no wider than a coin.

The room is cold, and there is nobody in it.

The chair facing the glass is empty. Behind it, in the plaster, a hole.

On the table: his wallet, his phone, and a laptop with the lid down.

Go through all of it before you leave. Nothing in this room leaves it, and you are not coming back.

[ EXAMINE THE WALLET, THE PHONE AND THE LAPTOP ]$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000002$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 10: Nothing leaves this room  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 10,
        $t$Nothing leaves this room$t$,
        $t$"Photograph it. Read it. Leave it. Nothing leaves this room."

"When that door clicks shut, you don't get a second look."

Three items sit on the table:

A leather wallet

A blacked-out phone

A closed laptop

Whatever's inside, you get it now—or it stays in the dark.$t$,
        'ready', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 11: One of four  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 11,
        $t$One of four$t$,
        $t$Now you are back at the Agency.

The four heads have been pulled out of their work. They are in the building and they cannot be kept long.

Nobody is brought to you. You ask for them, and the desk decides.

[ YOU MAY NOW REQUEST INTERVIEWS. FOUR, AT THIS STAGE ]$t$,
        'ready', null, null,
        false,
        true,
        4)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 12: They do not send files down  [draft]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 12,
        $t$They do not send files down$t$,
        $t$A clerk from Personnel waits in the hallway, hands completely empty.

"Files don't sit on a shelf waiting. You give them a name, they pull the folder."

"One name at a time. And that's all you get until the investigation moves on."

[ PERSONNEL FILES CAN BE REQUESTED ]$t$,
        'ready', null, null,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 13: Two Hundred Miles  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 13,
        $t$Two Hundred Miles$t$,
        $t$The city turns into highway. The highway narrows to two lanes of cracked tarmac.

Blackpine Road is a mile of loose gravel with four rusted mailboxes on it. The last one has no name.

At the end of the track is a dark wooden cabin. A warm yellow light is on in the front window.$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000010$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 14: The Door  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 14,
        $t$The Door$t$,
        $t$The heavy wooden door opens before anyone reaches the porch.

A man in a worn coat stands in the doorway, holding a watering can. Nobody here has ever met him. Everybody knows the face at once.

“You’re late,” Richard Hale says. “Come in. It’s cold.”$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000010$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 15: That Was the Point  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000015$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 15,
        $t$That Was the Point$t$,
        $t$He fills three mugs with black coffee. He waits until the pot is empty before he speaks.

“You found me. That was the point.”

He puts the pot back on the stove. “I left a house with the heating on and three things on a table. Three days, and you are the only ones who turned up. So. You pass.”

“Four people have spent a year wondering if the job is theirs. It was never going to be any of them. One of them has worked that out.”$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000010$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 16: The Unscripted Line  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000016$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 16,
        $t$The Unscripted Line$t$,
        $t$Hale leans against the counter. His smile goes.

“Now the part I did not plan. Someone put a bullet through my window while I was two hundred miles away. That was not meant to happen.”

He steps closer to the table. “For two years, secret files that exist in only one room at HQ have been turning up on the other side of the world. Someone inside my Agency is leaking them. You have forty-eight hours.”$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000010$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 17: The Cuttings  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 17,
        $t$The Cuttings$t$,
        $t$He leaves the room and comes back with a faded paper folder. He tips it out across the table.

Six yellowed newspaper cuttings spread across the wood. One of them is older than you are.

“I’ve been collecting these since the spring,” Hale says. “Start there.”

[ THE CUTTINGS ARE ON YOUR DESK ]$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000010$t$::uuid,
        false,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 18: Not an Address  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000018$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 18,
        $t$Not an Address$t$,
        $t$The serial number is real. The newspaper around it is fake.

No cargo was ever recorded at that dock, and the date printed at the top never fell on that day of the week. Someone faked a whole front page to hide three numbers.

It isn't an address. It's a code.$t$,
        'lock_solved', null, $t$0c2a0006-0000-4000-8000-000000000009$t$::uuid,
        false,
        true,
        2)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 19: Forty Hours  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000019$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 19,
        $t$Forty Hours$t$,
        $t$Back inside HQ, the corridors are quiet. Nobody asks where you have been.

The Head of Investigation stops asking for daily updates. He signs every warrant you put in front of him and goes back to his office.

Forty hours left on the clock.

[ ONE MORE PERSONNEL FILE AND TWO MORE INTERVIEWS CAN BE REQUESTED ]$t$,
        'ready', null, null,
        false,
        true,
        2)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;
-- Slide 20: A Name  [approved]
insert into public.storyline_beats
  (id, storyline_id, sort_order, title, narration, trigger_kind,
   trigger_minutes, trigger_lock_id, opens_accusation,
   advances_interview_round, grants_interviews)
values ($t$0c2a0007-0000-4000-8000-000000000020$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 20,
        $t$A Name$t$,
        $t$Late on the second night, the Head of Investigation walks in without knocking. He leaves the door open behind him.

“Whatever you have now is all you are going to get,” he says, looking straight at you.

“Give me a name.”$t$,
        'ready', null, null,
        true,
        false,
        null)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,
  title = excluded.title, narration = excluded.narration,
  trigger_kind = excluded.trigger_kind,
  trigger_lock_id = excluded.trigger_lock_id,
  opens_accusation = excluded.opens_accusation,
  advances_interview_round = excluded.advances_interview_round,
  grants_interviews = excluded.grants_interviews;

-- Slides that have been cut from the deck.
delete from public.storyline_beats
 where storyline_id = $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid and id not in ($t$0c2a0007-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000015$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000016$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000018$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000019$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000020$t$::uuid);

-- 7. What each slide releases ----------------------------------------
delete from public.beat_folder_releases where beat_id in ($t$0c2a0007-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000015$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000016$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000018$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000019$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000020$t$::uuid);
delete from public.beat_lock_releases   where beat_id in ($t$0c2a0007-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000015$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000016$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000018$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000019$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000020$t$::uuid);
delete from public.beat_device_releases where beat_id in ($t$0c2a0007-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000015$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000016$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000018$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000019$t$::uuid, $t$0c2a0007-0000-4000-8000-000000000020$t$::uuid);
insert into public.beat_folder_releases (beat_id, folder_id)
values ($t$0c2a0007-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000001$t$::uuid);
insert into public.beat_lock_releases (beat_id, lock_id)
values ($t$0c2a0007-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000001$t$::uuid);
insert into public.beat_lock_releases (beat_id, lock_id)
values ($t$0c2a0007-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000002$t$::uuid);
insert into public.beat_folder_releases (beat_id, folder_id)
values ($t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000003$t$::uuid);
insert into public.beat_folder_releases (beat_id, folder_id)
values ($t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000002$t$::uuid);
insert into public.beat_device_releases (beat_id, device_id)
values ($t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid);
insert into public.beat_device_releases (beat_id, device_id)
values ($t$0c2a0007-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000002$t$::uuid);
insert into public.beat_lock_releases (beat_id, lock_id)
values ($t$0c2a0007-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000009$t$::uuid);
-- 8. The request desk ------------------------------------------------
-- Requests cut from the menu.
delete from public.storyline_requests
 where storyline_id = $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid and id not in ($t$0c2a000a-0000-4000-8000-000000000001$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000002$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000003$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000004$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000005$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000006$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000007$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000008$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000009$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000010$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000013$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000014$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000015$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000016$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000017$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000018$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000019$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000020$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000021$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000022$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000023$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000024$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000025$t$::uuid);

-- Ask what Director Cole was suspended for  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Ask what Director Cole was suspended for$t$, true,
        $t$Medical, to the investigation team.

Director E. Cole, suspended 10 December pending review. He was found at his
desk at 23:10 on the 9th and did not wake until the following morning.

He failed the test. There was a sedative in his blood, at a level consistent
with onset around 21:30, and he holds no prescription for it and never has.

The review is closed. Nobody asked us what he had been given, or when, and we
did not volunteer it.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        null, 1)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Ask for the console logs from the night Director Cole was suspended  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Ask for the console logs from the night Director Cole was suspended$t$, true,
        $t$Information Technology, to the investigation team.

Workstation C-06, 9 December, from the badge-in to the moment the floor was
cleared. Everything opened, everything closed, and the times.

Dr. Menon has sent it up without comment, except to say you should read it the
way the machine would, and that the part worth your evening is not in the part
Director Cole was awake for.$t$,
        null, $t$0c2a000a-0000-4000-8000-000000000001$t$::uuid, null,
        null, 2)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Ask the Directorate to name the President's successor  [denied · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Ask the Directorate to name the President's successor$t$, false,
        $t$Office of the Directorate.

The succession is not an investigative matter and will not be discussed with
an investigation team.

If there is a name, you are not cleared for it. If there is not, the question
answers itself.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        null, 3)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request a search of the tactical armory  [denied · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request a search of the tactical armory$t$, false,
        $t$Office of the Directorate.

Refused. The armory was audited on Monday and the count balanced.

A second search would be a statement about a serving Director, in writing,
with his name on it. Bring us something first.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, null,
        null, 4)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request Director Carter's travel file in full  [denied · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request Director Carter's travel file in full$t$, false,
        $t$International Affairs.

The clearance you hold covers the destination and the dates. It does not cover
who was met, and it is not going to.

The file stays where it is. If you want more of it, ask him.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, null,
        null, 5)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Ask for road or gate footage from the President's house  [denied · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Ask for road or gate footage from the President's house$t$, false,
        $t$Home Security.

There is none. That road carries four properties and no cameras, which is
why he bought on it.

The house protocol logs presence and nothing else. You already have what it
recorded, and what it stopped recording.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        null, 6)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Ask Forensics to match the round against armory stock  [denied · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Ask Forensics to match the round against armory stock$t$, false,
        $t$Forensics, to the investigation team.

We can match a round to a weapon. We cannot match it to a rack.

Bring us the weapon that fired it, or an order opening a case against the
section that holds them, and we will do the work in an afternoon.

---

# The armory

Arc seven. The cuttings give 162, 162 is a personnel code, and the code is
Reed's. Reed runs the armory, so the armory is what a team asks for next.

Both are granted. The second only appears once the first has been asked, so a
team reads the rack before they read the book.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        null, 7)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the Tier III inventory from the armory  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the Tier III inventory from the armory$t$, true,
        $t$Armory, to the investigation team.

Physical check carried out this afternoon by the quartermaster, against the
rack and not against the paperwork, which is what you asked for.

Five of six present.$t$,
        $t$0c2a0007-0000-4000-8000-000000000018$t$::uuid, null, null,
        null, 8)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the armory book  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the armory book$t$, true,
        $t$Armory, to the investigation team.

The sign-out ledger for the restricted rack, first to eleventh of December,
and the standing authority note that goes with it.

The quartermaster asks us to pass on that he has raised the outstanding
weapon at every weekly count since the first of December and has the
countersignatures to show it.

# The personnel files

Since the desk opened, a file is asked for rather than handed over. Slides 11
and 12 no longer release anybody: they put the people in the building, and a
team that wants to read about one goes to the desk and says so.

Every one of these is granted. Asking for paper costs nothing — it is asking
for a *person* that spends the arc's interview, and an interview only appears
on the menu once that person's file has been pulled.

Their own medical record comes with the file, still behind its lock. The
cover sheet says when the exam was and who signed it; the findings are the
lock, and the lock is the whole of arc five.$t$,
        $t$0c2a0007-0000-4000-8000-000000000018$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000008$t$::uuid, null,
        null, 9)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Victoria Morgan  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Victoria Morgan$t$, true,
        $t$Personnel, to the investigation team.

MORGAN, Victoria Anne. Head of Operations. Twenty-six years, nine of them in the chair she has now.

Service record and the cover sheet from her last medical. The findings are on the terminal, behind her own details, as they are for everybody.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 10)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Marcus Reed  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Marcus Reed$t$, true,
        $t$Personnel, to the investigation team.

REED, Marcus James. Director of Tactical Operations. Fourteen years in uniform before this.

Service record, the cover sheet from his last medical, and the tasking order he filed for Thursday night, which is in the file because he put it there himself.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 11)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Daniel Carter  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Daniel Carter$t$, true,
        $t$Personnel, to the investigation team.

CARTER, Daniel Reid. Director of International Affairs. Eleven years, five languages, three commendations.

Service record and the cover sheet from his last medical. His travel clearance is named in the record and is not in it.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 12)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Ethan Cole  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Ethan Cole$t$, true,
        $t$Personnel, to the investigation team.

COLE, Ethan Marsh. Director of Cyber Operations. Suspended the tenth of December, review pending.

Service record and the cover sheet from his last medical. The reason for the suspension is withheld by order of the President's office, and we are not the office that can lift it.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 13)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Adrian Blake  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Adrian Blake$t$, true,
        $t$Personnel, to the investigation team.

BLAKE, Adrian. Head of Home Security. Joined 2003. Six postings, all domestic.

Service record and the cover sheet from his last medical. The approving officer on his postings is withheld, which is unusual at his grade and is not an error.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 14)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Naomi Ward  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000015$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Naomi Ward$t$, true,
        $t$Personnel, to the investigation team.

WARD, Naomi. Senior forensic examiner, attached to this investigation by order on Friday.

Staff record. She is one of ours and she is inside the case, which is why there is nothing in here you could not have asked her yourself.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 15)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Ravi Menon  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000016$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Ravi Menon$t$, true,
        $t$Personnel, to the investigation team.

MENON, Ravi. Chief Scientist, Information Technology. Runs the Agency's own machines.

Staff record. He recovered console C-06 on Friday and logged it the same hour, which is in here and is the only thing in here.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 16)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request the personnel file on Hector Ruiz  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request the personnel file on Hector Ruiz$t$, true,
        $t$Personnel, to the investigation team.

RUIZ, Hector. Sergeant, quartermaster of the strike-team armory. Four years in the post.

Staff record. No disciplinary entries. He signs every weapon out and counts every weapon back, and the one night he did not is not in his file, because it is not his signature on it.

# The interviews

Every interview is asked for here. A granted one spends the arc's interview on
that person; the response is what the desk says on the way in, and it is the
last thing they read before the room.

Three rules the mechanism enforces, so none of these have to say it:

- Four people in the arc that opens with slide 11, and two in the arc that
  opens with slide 18. Six of the eight, so two are always out of reach.
- Nobody twice. A person used in an earlier arc stays on the roster as a page
  of notes.
- A team with nothing left is told so and keeps the name on their menu. It is
  not written to their file, because they never got an answer.$t$,
        $t$0c2a0007-0000-4000-8000-000000000012$t$::uuid, null, null,
        $t$file$t$, 17)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with Head of Operations Morgan  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000018$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with Head of Operations Morgan$t$, true,
        $t$Scheduling, to the investigation team.

She is in the building until six and has asked that this not run long.

Room 4.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000004$t$::uuid,
        null, 18)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with Director Reed  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000019$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with Director Reed$t$, true,
        $t$Scheduling, to the investigation team.

He is downstairs and has been told to wait. He has asked twice what this is
about and has not been told.

Room 2.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000005$t$::uuid,
        null, 19)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with Director Carter  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000020$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with Director Carter$t$, true,
        $t$Scheduling, to the investigation team.

He has moved two things to make room for you and wanted that passed on.

Room 4.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000006$t$::uuid,
        null, 20)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with Director Cole  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000021$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with Director Cole$t$, true,
        $t$Scheduling, to the investigation team.

He is suspended, so he comes in as a visitor and goes out the same way. No
badge, and somebody walks him to the door afterwards.

Room 2.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid,
        null, 21)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with Adrian Blake  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000022$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with Adrian Blake$t$, true,
        $t$Scheduling, to the investigation team.

He was already waiting when we called down. He says he has the afternoon.

Room 1.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid,
        null, 22)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with the forensic examiner  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000023$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with the forensic examiner$t$, true,
        $t$Forensics, to the investigation team.

She will come up, and she will bring the report rather than talk around it.

Room 1.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid,
        null, 23)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with the chief scientist, IT  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000024$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with the chief scientist, IT$t$, true,
        $t$Information Technology, to the investigation team.

He has fifteen minutes between two things and says that is plenty.

Room 3.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid,
        null, 24)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
-- Request an interview with the armory sergeant  [granted · draft]
insert into public.storyline_requests
  (id, storyline_id, label, is_granted, response,
   available_from_beat_id, requires_request_id, interview_folder_id,
   counts_as, sort_order)
values ($t$0c2a000a-0000-4000-8000-000000000025$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Request an interview with the armory sergeant$t$, true,
        $t$Scheduling, to the investigation team.

He asked whether he was in trouble. We told him we did not know, which is
true.

Room 3.

Please proceed to the interview desk.$t$,
        $t$0c2a0007-0000-4000-8000-000000000011$t$::uuid, null, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid,
        null, 25)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, label = excluded.label,
  is_granted = excluded.is_granted, response = excluded.response,
  available_from_beat_id = excluded.available_from_beat_id,
  requires_request_id = excluded.requires_request_id,
  interview_folder_id = excluded.interview_folder_id,
  counts_as = excluded.counts_as,
  sort_order = excluded.sort_order;
delete from public.request_folder_releases where request_id in ($t$0c2a000a-0000-4000-8000-000000000001$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000002$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000003$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000004$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000005$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000006$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000007$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000008$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000009$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000010$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000013$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000014$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000015$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000016$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000017$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000018$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000019$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000020$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000021$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000022$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000023$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000024$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000025$t$::uuid);
delete from public.request_lock_releases   where request_id in ($t$0c2a000a-0000-4000-8000-000000000001$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000002$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000003$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000004$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000005$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000006$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000007$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000008$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000009$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000010$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000013$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000014$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000015$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000016$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000017$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000018$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000019$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000020$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000021$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000022$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000023$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000024$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000025$t$::uuid);
delete from public.request_device_releases where request_id in ($t$0c2a000a-0000-4000-8000-000000000001$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000002$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000003$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000004$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000005$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000006$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000007$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000008$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000009$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000010$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000013$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000014$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000015$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000016$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000017$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000018$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000019$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000020$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000021$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000022$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000023$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000024$t$::uuid, $t$0c2a000a-0000-4000-8000-000000000025$t$::uuid);
insert into public.request_lock_releases (request_id, lock_id)
values ($t$0c2a000a-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000003$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000012$t$::uuid);
insert into public.request_lock_releases (request_id, lock_id)
values ($t$0c2a000a-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000010$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000013$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000014$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000004$t$::uuid);
insert into public.request_lock_releases (request_id, lock_id)
values ($t$0c2a000a-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000007$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000005$t$::uuid);
insert into public.request_lock_releases (request_id, lock_id)
values ($t$0c2a000a-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000005$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000006$t$::uuid);
insert into public.request_lock_releases (request_id, lock_id)
values ($t$0c2a000a-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000004$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid);
insert into public.request_lock_releases (request_id, lock_id)
values ($t$0c2a000a-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000006$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid);
insert into public.request_lock_releases (request_id, lock_id)
values ($t$0c2a000a-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0006-0000-4000-8000-000000000008$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000015$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000016$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid);
insert into public.request_folder_releases (request_id, folder_id)
values ($t$0c2a000a-0000-4000-8000-000000000017$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid);


commit;

-- Check what landed:
--   select title, is_published, theme from public.storylines where id = $t$0c2a0001-0000-4000-8000-000000000001$t$;
--   select sort_order, title, trigger_kind from public.storyline_beats where storyline_id = $t$0c2a0001-0000-4000-8000-000000000001$t$ order by sort_order;
