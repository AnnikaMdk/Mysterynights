-- ============================================================================
-- Story B — The Temple Bell. A DRAFT, for Annika to edit.
--
-- The words are all in docs/story-b/00-draft.md. Change them there or in
-- the Control Room after loading; nothing here is final.
--
-- Loads the case unpublished, so no player sees it until you publish it on
-- the STORYLINES tab. It uses slides, files, a timeline, a lock and the
-- accusation; no interviews, no request desk, no map.
--
-- Run AFTER schema-v74.sql. Safe to run again: everything has a fixed id,
-- and a row that is already there is left as it is, so edits you made in
-- the Control Room are not undone. Delete the case on the STORYLINES tab
-- and run this again to get the draft back.
-- ============================================================================

-- The case, with its own points.
insert into public.storylines (id, title, blurb, is_published, theme, scoring, features, sort_order)
values ('0c2b0001-0000-4000-8000-000000000001', 'The Temple Bell (draft)',
        'The silver bell is gone the night before the festival.', false, 'pichwai',
        '{"lock": {"first": 8, "last": 4}, "scene": 5, "accusation": 20, "passed_lock": 0, "timeline": 15}',
        '{"interviews": false, "requests": false, "map": false, "timeline": true}', 90)
on conflict (id) do nothing;

-- Its look: Old India, with a Devanagari heading face and its own words.
insert into public.themes (id, name, base, tokens, fonts, words)
values ('0c2b0009-0000-4000-8000-000000000001', 'The Temple Bell', 'pichwai', '{}',
        '[{"family": "Tiro Devanagari Hindi", "url": "https://fonts.googleapis.com/css2?family=Tiro+Devanagari+Hindi&display=swap", "as": "--th-font-display"}]',
        '{"agency": "The temple", "director": "The priest", "case": "the matter"}')
on conflict (id) do nothing;
update public.storylines set theme_id = '0c2b0009-0000-4000-8000-000000000001'
 where id = '0c2b0001-0000-4000-8000-000000000001' and theme_id is null;

-- The files.
insert into public.folders (id, storyline_id, title, kind, is_suspect, sort_order, subject) values
  ('0c2b0002-0000-4000-8000-000000000001', '0c2b0001-0000-4000-8000-000000000001', 'The priest''s note', 'topic', false, 1, null),
  ('0c2b0002-0000-4000-8000-000000000002', '0c2b0001-0000-4000-8000-000000000001', 'The guard''s book', 'topic', false, 2, null),
  ('0c2b0002-0000-4000-8000-000000000003', '0c2b0001-0000-4000-8000-000000000001', 'The flower order', 'topic', false, 3, null),
  ('0c2b0002-0000-4000-8000-000000000004', '0c2b0001-0000-4000-8000-000000000001', 'What was in the store room', 'topic', false, 4, null),
  ('0c2b0002-0000-4000-8000-000000000005', '0c2b0001-0000-4000-8000-000000000001', 'Raghu', 'person', true, 5, 'The priest''s helper'),
  ('0c2b0002-0000-4000-8000-000000000006', '0c2b0001-0000-4000-8000-000000000001', 'Meena', 'person', true, 6, 'Sells flowers'),
  ('0c2b0002-0000-4000-8000-000000000007', '0c2b0001-0000-4000-8000-000000000001', 'Bhola', 'person', true, 7, 'The night guard')
on conflict (id) do nothing;

insert into public.folder_pages (id, folder_id, page_order, heading, content) values
  ('0c2b0003-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000001', 1, null,
   'I lit the lamps at seven. I went home at half past eight. Raghu was to lock the store room after the flowers came.'),
  ('0c2b0003-0000-4000-8000-000000000002', '0c2b0002-0000-4000-8000-000000000002', 1, null,
   E'9 pm: round of the temple. All quiet.\n12 am: gate locked. Store room locked.\nThe board by the store room says the temple was built in 1898.'),
  ('0c2b0003-0000-4000-8000-000000000003', '0c2b0002-0000-4000-8000-000000000003', 1, null,
   'Meena. Marigolds, ten strings. To be brought to the temple at 10 pm. Paid.'),
  ('0c2b0003-0000-4000-8000-000000000004', '0c2b0002-0000-4000-8000-000000000004', 1, null,
   'A cloth bag, empty. A red string, broken, the kind Raghu ties on his wrist. Petals from the flowers.'),
  ('0c2b0003-0000-4000-8000-000000000005', '0c2b0002-0000-4000-8000-000000000005', 1, null,
   'The priest''s helper. Keeps the store room keys.'),
  ('0c2b0003-0000-4000-8000-000000000006', '0c2b0002-0000-4000-8000-000000000006', 1, null,
   'Sells flowers. Brought the marigolds.'),
  ('0c2b0003-0000-4000-8000-000000000007', '0c2b0002-0000-4000-8000-000000000007', 1, null,
   'The night guard. Walks the temple twice a night.')
on conflict (id) do nothing;

-- The lock.
insert into public.locks (id, storyline_id, title, prompt, kind, code_length, solution, case_sensitive,
                          success_text, failure_text, max_attempts, sort_order)
values ('0c2b0004-0000-4000-8000-000000000001', '0c2b0001-0000-4000-8000-000000000001', 'The store room',
        'A four-digit lock on the store room door.', 'keypad', 4, '1898', false,
        'The lock clicks open.', 'The lock does not move.', 5, 1)
on conflict (id) do nothing;

-- The timeline. Times are hidden, so the files are needed.
insert into public.timelines (id, storyline_id, title, prompt, max_attempts, tolerance, shuffle, show_times,
                              success_text, failure_text, sort_order)
values ('0c2b0005-0000-4000-8000-000000000001', '0c2b0001-0000-4000-8000-000000000001', 'The night of the bell',
        'Put the night in the order it happened.', 3, 0, true, false,
        'That is the night, in order.', 'That is not the right order. Ask the manager for help.', 1)
on conflict (id) do nothing;

insert into public.timeline_events (id, timeline_id, label, time_label, rank) values
  ('0c2b0006-0000-4000-8000-000000000001', '0c2b0005-0000-4000-8000-000000000001', 'The priest lights the lamps.', '7 pm', 1),
  ('0c2b0006-0000-4000-8000-000000000002', '0c2b0005-0000-4000-8000-000000000001', 'Bhola walks his round.', '9 pm', 2),
  ('0c2b0006-0000-4000-8000-000000000003', '0c2b0005-0000-4000-8000-000000000001', 'Meena brings the marigolds.', '10 pm', 3),
  ('0c2b0006-0000-4000-8000-000000000004', '0c2b0005-0000-4000-8000-000000000001', 'The bell is heard.', '11 pm', 4),
  ('0c2b0006-0000-4000-8000-000000000005', '0c2b0005-0000-4000-8000-000000000001', 'Bhola locks the gate.', '12 am', 5)
on conflict (id) do nothing;

-- The slides. Slide 3 is shown by a rule, when the timeline is right, so it
-- waits for nothing by itself.
insert into public.storyline_beats (id, storyline_id, sort_order, title, narration, trigger_kind, trigger_lock_id, opens_accusation) values
  ('0c2b0007-0000-4000-8000-000000000001', '0c2b0001-0000-4000-8000-000000000001', 1, 'The temple',
   E'Rampur. The village temple.\nTomorrow is the festival.\nTonight, the silver bell is gone.\n\n[ YOUR FIRST FILES ARE OPEN ]', 'start', null, false),
  ('0c2b0007-0000-4000-8000-000000000002', '0c2b0001-0000-4000-8000-000000000001', 2, 'The priest',
   E'The priest is shaking.\n"Nobody came in from outside. The gate was locked."\n"Somebody here took it."\n\n[ PUT THE NIGHT IN ORDER ]', 'ready', null, false),
  ('0c2b0007-0000-4000-8000-000000000003', '0c2b0001-0000-4000-8000-000000000001', 3, 'The store room',
   E'The bell rang at eleven.\nThe gate was locked at midnight.\nOnly one door was still locked after that.\n\n[ THE STORE ROOM IS OPEN TO TRY ]', 'lock_solved', null, false),
  ('0c2b0007-0000-4000-8000-000000000004', '0c2b0001-0000-4000-8000-000000000001', 4, 'Inside',
   E'A cloth bag. A broken red string.\nMarigold petals on the floor.\n\n[ WHO TOOK THE BELL? ]', 'lock_solved', '0c2b0004-0000-4000-8000-000000000001', true)
on conflict (id) do nothing;

-- What the slides hand out.
insert into public.beat_folder_releases (beat_id, folder_id) values
  ('0c2b0007-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000001'),
  ('0c2b0007-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000002'),
  ('0c2b0007-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000003'),
  ('0c2b0007-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000005'),
  ('0c2b0007-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000006'),
  ('0c2b0007-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000007'),
  ('0c2b0007-0000-4000-8000-000000000004', '0c2b0002-0000-4000-8000-000000000004')
on conflict do nothing;
insert into public.beat_lock_releases (beat_id, lock_id) values
  ('0c2b0007-0000-4000-8000-000000000003', '0c2b0004-0000-4000-8000-000000000001')
on conflict do nothing;

-- The case's own rules: the timeline comes with slide 2, and putting it in
-- order shows slide 3.
insert into public.story_rules (id, story_id, name, sort_order, on_event, match, conditions, actions, once) values
  ('0c2b0008-0000-4000-8000-000000000001', '0c2b0001-0000-4000-8000-000000000001',
   'The timeline comes with slide 2', 10, 'slide.shown',
   '{"slide": "0c2b0007-0000-4000-8000-000000000002"}', '{}',
   '[{"release": ["0c2b0005-0000-4000-8000-000000000001"]}]', true),
  ('0c2b0008-0000-4000-8000-000000000002', '0c2b0001-0000-4000-8000-000000000001',
   'The night in order opens the store room', 20, 'timeline.completed',
   '{"timeline": "0c2b0005-0000-4000-8000-000000000001"}', '{}',
   '[{"show_slide": "0c2b0007-0000-4000-8000-000000000003"}]', true)
on conflict (id) do nothing;

-- The ending: one right answer.
insert into public.storyline_solutions (storyline_id, culprit_folder_id, closing_text)
values ('0c2b0001-0000-4000-8000-000000000001', '0c2b0002-0000-4000-8000-000000000005',
        'Raghu took the bell to sell it in the city. He kept the keys, and his string broke on the bag.')
on conflict (storyline_id) do nothing;
