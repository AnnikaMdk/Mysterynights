-- ============================================================================
-- Mystery Nights — phase 8
--
-- Only run this if supabase/diagnose-locks.sql result 4 reports
-- 'security_invoker=on' against either view. If it says "(not set)", your
-- database is already fine and this file changes nothing worth changing.
--
-- The problem it fixes:
--
-- locks_public and floor_plan_hotspots_public exist to show a player the
-- puzzle without the answer. They project tables whose only SELECT policy is
-- is_admin(). With security_invoker = on, a view applies the base table's RLS
-- as the *calling* user — so a player reads zero rows, no lock ever reaches a
-- desk, and only the game manager can see anything.
--
-- The fix is to let the views run as their owner, which is the whole point of
-- projecting a private table. But running as owner with no WHERE would hand
-- every authenticated user every lock prompt in every storyline, released or
-- not — so the access check moves into the view itself.
--
-- The answers are still not in either view. locks.solution and
-- floor_plan_hotspots.is_correct stay unreadable, and try_lock() and
-- search_hotspot() remain the only way to ask about them.
--
-- Run AFTER schema-v7.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Locks
-- ---------------------------------------------------------------------------

create or replace view public.locks_public as
  select l.id,
         l.storyline_id,
         l.title,
         l.prompt,
         l.image_url,
         l.kind,
         l.code_length,
         l.max_attempts,
         l.sort_order
  from public.locks l
  where public.is_admin()
     or exists (
       select 1 from public.session_lock_access sa
       where sa.lock_id = l.id
         and sa.session_id = public.current_session_id()
     )
     or exists (
       select 1 from public.player_lock_access pa
       where pa.lock_id = l.id
         and pa.player_id = public.current_player_id()
     );

-- Deliberately as owner, not as the caller. Reading a table the player may
-- not read is the entire job of this view; the WHERE above is the gate.
alter view public.locks_public set (security_invoker = off);
grant select on public.locks_public to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Floor plan hotspots
-- ---------------------------------------------------------------------------

create or replace view public.floor_plan_hotspots_public as
  select h.id,
         h.floor_plan_id,
         h.label,
         h.x,
         h.y,
         h.w,
         h.h,
         h.sort_order
  from public.floor_plan_hotspots h
  where public.is_admin()
     or exists (
       select 1 from public.session_floor_plan_access sa
       where sa.floor_plan_id = h.floor_plan_id
         and sa.session_id = public.current_session_id()
     )
     or exists (
       select 1 from public.player_floor_plan_access pa
       where pa.floor_plan_id = h.floor_plan_id
         and pa.player_id = public.current_player_id()
     );

alter view public.floor_plan_hotspots_public set (security_invoker = off);
grant select on public.floor_plan_hotspots_public to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Check it worked
-- ---------------------------------------------------------------------------

-- Both should now report security_invoker=off:
-- select c.relname, c.reloptions
-- from pg_class c join pg_namespace n on n.oid = c.relnamespace
-- where n.nspname = 'public'
--   and c.relname in ('locks_public', 'floor_plan_hotspots_public');

-- And the answers are still nowhere in them — neither query returns a column
-- you could read a solution out of:
-- select * from public.locks_public limit 1;
-- select * from public.floor_plan_hotspots_public limit 1;
