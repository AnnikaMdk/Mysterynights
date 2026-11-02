-- ============================================================================
-- Mystery Nights — phase 67
--
-- Phase 2, part 3: what the screens read.
--
-- The desk, the map and the bag each asked the seven old access tables what
-- a player has. They now ask one function, desk_items(), which reads the two
-- new tables from schema-v65. The single-item screens (a file, a lock, a
-- scene) ask item_released() whether the thing is theirs.
--
-- Both run with the caller's own rights, not the owner's, so every read rule
-- still applies to what comes back: a lock arrives as its locks_public row
-- and a device as its devices_public row, never with an answer in it.
--
-- The two new tables also send live updates now, so a release reaches the
-- desk the moment it happens, as before.
--
-- Run AFTER schema-v66.sql. The app code that goes with this file needs it:
-- run it before that code is deployed. Idempotent: safe to re-run.
-- ============================================================================


-- What is on my desk: everything released to my room or to me.
--
-- One row per thing, in desk order. `item` is the row the screen would have
-- read before: folders and floor_plans as they are, locks_public and
-- devices_public for the other two. The other columns are the parts the map
-- and the bag need, so they do not have to unpack `item`.
create or replace function public.desk_items()
returns table (
  item_id    uuid,
  module_id  text,
  title      text,
  place_id   uuid,
  carryable  boolean,
  sort_order integer,
  item       jsonb
)
language sql
stable
security invoker
set search_path = public
as $$
  with mine as (
    select a.item_id from public.session_item_access a
     where a.session_id = (select public.current_session_id())
    union
    select a.item_id from public.player_item_access a
     where a.player_id = (select public.current_player_id())
  )
  select i.id, i.module_id, i.title, i.place_id, i.carryable, i.sort_order,
         coalesce(to_jsonb(f), to_jsonb(p), to_jsonb(l), to_jsonb(d))
  from mine m
  join public.story_items i on i.id = m.item_id
  left join public.folders f        on i.module_id = 'files'   and f.id = i.id
  left join public.floor_plans p    on i.module_id = 'scenes'  and p.id = i.id
  left join public.locks_public l   on i.module_id = 'locks'   and l.id = i.id
  left join public.devices_public d on i.module_id = 'devices' and d.id = i.id
  -- A row the caller may not read comes back empty from its join: leave it
  -- out, as the old embedded reads did.
  where coalesce(f.id, p.id, l.id, d.id) is not null
  order by i.sort_order, i.id;
$$;

revoke all on function public.desk_items() from public;
grant execute on function public.desk_items() to authenticated;


-- Has this thing been released to my room, or to me? Not "may I see it":
-- the game manager may see everything, but on the desk they only have what
-- their room was given.
create or replace function public.item_released(p_item uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (select 1 from public.session_item_access a
                  where a.item_id = p_item
                    and a.session_id = (select public.current_session_id()))
      or exists (select 1 from public.player_item_access a
                  where a.item_id = p_item
                    and a.player_id = (select public.current_player_id()));
$$;

revoke all on function public.item_released(uuid) from public;
grant execute on function public.item_released(uuid) to authenticated;


-- Live updates for the two new tables.
do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;
  foreach t in array array['session_item_access', 'player_item_access'] loop
    if not exists (select 1 from pg_publication_tables
                    where pubname = 'supabase_realtime'
                      and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
