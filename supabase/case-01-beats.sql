-- ============================================================================
-- Case 01 — The Hour Hand Lies, written out as beats
--
-- This is docs/case-01/09-run-sheet.md with the manager's judgement replaced
-- by triggers, so a group on a call with nobody spare can play it through.
--
-- Nothing here runs on a clock. Every beat that isn't fired by a lock waits
-- for the whole table to say it is done with what it has.
--
-- Each lock is paired: a beat that fires the moment it opens, and one behind
-- it that hands over the same material having given up. Whichever lands first
-- spends the other, so a group that burns five attempts still sees the rest
-- of the night — which is the thing the manager was there to guarantee. The
-- give-up beat sits directly behind its success beat in sort order, which is
-- why only one 'ready' beat may fire per round.
--
-- Run AFTER schema-v10.sql and case-01-seed.sql. Idempotent.
-- ============================================================================

do $$
declare
  v_story uuid := '0c1a0001-0000-4000-8000-000000000001';
  f1 uuid := '0c1a0002-0000-4000-8000-000000000001';  -- the winding room
  f2 uuid := '0c1a0002-0000-4000-8000-000000000002';  -- Fenner
  f3 uuid := '0c1a0002-0000-4000-8000-000000000003';  -- Vane
  f4 uuid := '0c1a0002-0000-4000-8000-000000000004';  -- Marchmont
  f5 uuid := '0c1a0002-0000-4000-8000-000000000005';  -- Marchmont, second
  f6 uuid := '0c1a0002-0000-4000-8000-000000000006';  -- Grieve
  f7 uuid := '0c1a0002-0000-4000-8000-000000000007';  -- Grieve, second
  f8 uuid := '0c1a0002-0000-4000-8000-000000000008';  -- Amberley
  f9 uuid := '0c1a0002-0000-4000-8000-000000000009';  -- Behind the fourth dial
  l1 uuid := '0c1a0006-0000-4000-8000-000000000001';  -- the flyleaf
  l2 uuid := '0c1a0006-0000-4000-8000-000000000002';  -- the acrostic
  l3 uuid := '0c1a0006-0000-4000-8000-000000000003';  -- the last leaf
  l4 uuid := '0c1a0006-0000-4000-8000-000000000004';  -- the strongbox

  b1  uuid := '0c1a0007-0000-4000-8000-000000000001';
  b2  uuid := '0c1a0007-0000-4000-8000-000000000002';
  b3  uuid := '0c1a0007-0000-4000-8000-000000000003';
  b4  uuid := '0c1a0007-0000-4000-8000-000000000004';
  b5  uuid := '0c1a0007-0000-4000-8000-000000000005';
  b6  uuid := '0c1a0007-0000-4000-8000-000000000006';
  b7  uuid := '0c1a0007-0000-4000-8000-000000000007';
  b8  uuid := '0c1a0007-0000-4000-8000-000000000008';
  b9  uuid := '0c1a0007-0000-4000-8000-000000000009';
  b10 uuid := '0c1a0007-0000-4000-8000-000000000010';
  b11 uuid := '0c1a0007-0000-4000-8000-000000000011';
  b12 uuid := '0c1a0007-0000-4000-8000-000000000012';
  b13 uuid := '0c1a0007-0000-4000-8000-000000000013';
begin
  if not exists (select 1 from public.storylines where id = v_story) then
    raise notice 'case-01 is not seeded; nothing to do';
    return;
  end if;

  insert into public.storyline_beats
    (id, storyline_id, sort_order, title, narration, trigger_kind,
     trigger_minutes, trigger_lock_id, opens_accusation)
  values
    (b1, v_story, 0,
     $t$Candle Lane, 3.40 a.m.$t$,
     $t$A lamp is burning in a room where no lamp should be burning.

Nicholas Fenner wound two hundred and fourteen clocks every Tuesday night, alone, from midnight until three. He did not finish.

The file is on your desk. Start there.$t$,
     'start', null, null, false),

    (b2, v_story, 1,
     $t$The dead man, and the woman who owns the house$t$,
     $t$Two more files have come up from the registry.

The Keeper himself — and Lady Constance Vane, who winds the great clock every night of her life and lets nobody else touch it.$t$,
     'ready', null, null, false),

    (b3, v_story, 2,
     $t$Something in pencil$t$,
     $t$The winding book has been examined. On the flyleaf, in the dead man's hand, eight letters that are not a word.

He was hiding something, in a house where he saw everybody every day.$t$,
     'ready', null, null, false),

    (b4, v_story, 3,
     $t$MERIDIAN$t$,
     $t$The noon line. A great circle through the poles.

It is not his word. It was set by somebody else, in print, three weeks before he used it — and her file has just been sent up, with a page inside written in the same blocks of five.$t$,
     'lock_solved', null, l1, false),

    (b5, v_story, 4,
     $t$The clerk got there first$t$,
     $t$The Yard's cipher clerk has broken the flyleaf for you, and is not pleased about it. The word was MERIDIAN.

Miss Marchmont's file comes up with it, and a page inside written in the same blocks of five.$t$,
     'ready', null, null, false),

    (b6, v_story, 5,
     $t$Bell Court$t$,
     $t$A second interview with Miss Marchmont has been taken, and it does not say what she said the first time.

She was not in her room.$t$,
     'ready', null, null, false),

    (b7, v_story, 6,
     $t$Behind the fourth dial$t$,
     $t$The fourth long-case clock in the Long Gallery. Its dial plate was finger-tight, and every other one in that row is pinned properly.

There is a pocket-book behind it, and a photograph, and a key that is not bent.$t$,
     'lock_solved', null, l2, false),

    (b8, v_story, 7,
     $t$A housemaid remembers something$t$,
     $t$She has told a constable she twice watched Mr Fenner walk the Long Gallery counting along the cases with his hand, and stop at the fourth.

They have lifted its dial plate. It was finger-tight.$t$,
     'ready', null, null, false),

    (b9, v_story, 8,
     $t$The steward, and the bookkeeper$t$,
     $t$Two more files. Mr Tobias Grieve, steward nine years, against whom there is not one word said by anybody in the household.

And Mrs Amberley, who keeps the books, and who wrote a note she was not allowed to write.$t$,
     'ready', null, null, false),

    (b10, v_story, 9,
     $t$What is cut into the vesta case$t$,
     $t$QUO FAS ET GLORIA DUCUNT. Where right and glory lead.

It is the motto of the Corps of Royal Engineers — and the case was lying under a bench in a room one man has twice sworn he never entered. He has been asked about it a second time.$t$,
     'ready', null, null, false),

    (b11, v_story, 10,
     $t$Stop everything$t$,
     $t$The hour hand lies.

Before anybody opens anything else: one name, and one reason, from each of you. Nobody sees yours until every answer is in.$t$,
     'lock_solved', null, l3, true),

    (b12, v_story, 11,
     $t$Stop everything$t$,
     $t$The last leaf stays shut, then. It will keep.

You have enough. One name, and one reason, from each of you. Nobody sees yours until every answer is in.$t$,
     'ready', null, null, true),

    (b13, v_story, 12,
     $t$The strongbox$t$,
     $t$Your answers are on the table.

One thing is left in the steward's room: a strongbox that takes four figures, with a posting slit in the top and the corner of an envelope showing from inside it.

He photographed that dial for a reason.$t$,
     'accusation_revealed', null, null, false)
  on conflict (id) do update set
    storyline_id     = excluded.storyline_id,
    sort_order       = excluded.sort_order,
    title            = excluded.title,
    narration        = excluded.narration,
    trigger_kind     = excluded.trigger_kind,
    trigger_minutes  = excluded.trigger_minutes,
    trigger_lock_id  = excluded.trigger_lock_id,
    opens_accusation = excluded.opens_accusation;

  -- Each pair spends the other, whichever way the night goes.
  update public.storyline_beats set supersedes_beat_id = b5  where id = b4;
  update public.storyline_beats set supersedes_beat_id = b4  where id = b5;
  update public.storyline_beats set supersedes_beat_id = b8  where id = b7;
  update public.storyline_beats set supersedes_beat_id = b7  where id = b8;
  update public.storyline_beats set supersedes_beat_id = b12 where id = b11;
  update public.storyline_beats set supersedes_beat_id = b11 where id = b12;

  -- What each beat brings with it.
  delete from public.beat_folder_releases
   where beat_id in (b1,b2,b3,b4,b5,b6,b7,b8,b9,b10,b11,b12,b13);
  delete from public.beat_lock_releases
   where beat_id in (b1,b2,b3,b4,b5,b6,b7,b8,b9,b10,b11,b12,b13);

  insert into public.beat_folder_releases (beat_id, folder_id) values
    (b1, f1),
    (b2, f2), (b2, f3),
    (b4, f4),
    (b5, f4),
    (b6, f5),
    (b7, f9),
    (b8, f9),
    (b9, f6), (b9, f8),
    (b10, f7);

  insert into public.beat_lock_releases (beat_id, lock_id) values
    (b3, l1),
    (b4, l2),
    (b5, l2),
    (b7, l3),
    (b8, l3),
    (b13, l4);
end $$;

-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------

-- The night, in order — expect thirteen rows:
-- select sort_order, title, trigger_kind, trigger_minutes, opens_accusation
-- from public.storyline_beats
-- where storyline_id = '0c1a0001-0000-4000-8000-000000000001'
-- order by sort_order;

-- What a case has had so far:
-- select b.sort_order, b.title, sb.fired_at
-- from public.session_beats sb
-- join public.storyline_beats b on b.id = sb.beat_id
-- order by sb.fired_at;
