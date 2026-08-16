-- ============================================================================
-- Why can't a particular player see the locks?
--
-- Read-only. Run the whole thing in the Supabase SQL editor and read the four
-- results in order — between them they say which of the three possible causes
-- it is: they aren't on the case, the lock wasn't released to the case, or the
-- view is hiding it.
-- ============================================================================

-- 1. WHO IS ON WHICH CASE
--
-- Everyone's live session. If the person who can't see the locks has a
-- different current_session_id from the ones who can — or a null one — that is
-- the whole answer, and the fix is for them to join with the code.
select p.name,
       p.current_session_id,
       s.name       as case_name,
       s.join_code,
       exists (select 1 from public.admins a where a.user_id = p.user_id)
         as is_admin
from public.players p
left join public.sessions s on s.id = p.current_session_id
order by p.current_session_id nulls first, p.name;


-- 2. WHAT HAS BEEN RELEASED TO THE WHOLE CASE
--
-- Group releases. Everybody on that session should see every row here. If the
-- locks are missing from this list, they were never released to the group —
-- check whether they went out under "JUST FOR ONE PERSON" instead.
select s.name as case_name,
       l.title as lock_title,
       l.sort_order
from public.session_lock_access sla
join public.sessions s on s.id = sla.session_id
join public.locks    l on l.id = sla.lock_id
order by s.name, l.sort_order;


-- 3. WHAT WENT TO ONE PERSON ONLY
--
-- Per-player releases. If a lock appears here for the people who CAN see it
-- and is absent from result 2, it was handed out individually — which is
-- exactly the symptom you're describing.
select p.name as player_name,
       l.title as lock_title
from public.player_lock_access pla
join public.players p on p.id = pla.player_id
join public.locks   l on l.id = pla.lock_id
order by p.name, l.sort_order;


-- 4. IS THE VIEW HIDING THEM?
--
-- locks_public and floor_plan_hotspots_public project a table that only the
-- admin may read. With security_invoker on, the base table's RLS is applied as
-- the *caller*, so a player gets zero rows and the lock never reaches a desk.
--
-- Expect security_invoker to be absent or 'off'. If either view reports
-- 'security_invoker=on', that is a real problem for every non-admin and wants
-- fixing — run supabase/schema-v8.sql.
select c.relname as view_name,
       coalesce(
         (select o from unnest(c.reloptions) o where o like 'security_invoker%'),
         '(not set — runs as owner, which is what we want)'
       ) as setting
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('locks_public', 'floor_plan_hotspots_public');
