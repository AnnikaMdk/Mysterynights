-- ============================================================================
-- Falling Star — the map
--
-- The map picture and the three places on it. Run AFTER schema-v62.sql.
--
-- Safe to run again: a place that already exists is left exactly as it is,
-- so pins you have moved and things you have put in a place in the Control
-- Room are not undone. Delete a place in the Control Room and run this again
-- to get it back as it was.
--
-- What goes in each place is not set here. Tick it in the Control Room, on
-- the MAP tab.
-- ============================================================================

update public.storylines
   set map_image_url = '/case-02/map.webp'
 where id = '0c2a0001-0000-4000-8000-000000000001'::uuid;

insert into public.places
  (id, storyline_id, title, subtitle, x, y, has_interviews, has_requests, sort_order)
values
  ('0c2a0010-0000-4000-8000-000000000001'::uuid,
   '0c2a0001-0000-4000-8000-000000000001'::uuid,
   'The Agency', 'Headquarters', 20.5, 71.5, true, true, 0),
  ('0c2a0010-0000-4000-8000-000000000002'::uuid,
   '0c2a0001-0000-4000-8000-000000000001'::uuid,
   'The house', '11 Halloran Ridge Road', 72.0, 48.0, false, false, 1),
  ('0c2a0010-0000-4000-8000-000000000003'::uuid,
   '0c2a0001-0000-4000-8000-000000000001'::uuid,
   'The cabin', '2 Blackpine Road, Lone Pine', 49.5, 23.0, false, false, 2)
on conflict (id) do nothing;
