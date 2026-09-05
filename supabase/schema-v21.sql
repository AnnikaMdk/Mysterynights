-- ============================================================================
-- Mystery Nights — phase 21
--
-- Open the whole hall at once.
--
-- The companion to v20's HOLD EVERY ROOM, and deliberately NOT part of it.
--
-- set_all_case_status() refuses to move a room out of 'waiting' on purpose:
-- it is the function behind CARRY ON at the end of the break, and if that
-- could start a waiting room then one press at 11:10 would fling a table
-- that arrived late — still reading the code off the projector — straight
-- into slide one.
--
-- Starting the hall is a different act, done once, at the front of the
-- morning, while the manager is looking at the room. So it gets its own
-- function and its own button rather than a wider rule on the existing one.
-- Two narrow functions that each do one thing beat one that takes an
-- argument nobody re-reads.
--
-- It moves only 'waiting' rooms. A room already in play is left alone, so
-- pressing it twice does nothing the second time, and a room that is paused
-- is not quietly resumed by it.
--
-- Run AFTER schema-v20.sql. Idempotent.
-- ============================================================================

create or replace function public.start_all_cases()
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_changed integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can start a case.';
  end if;

  update public.sessions
     set status = 'open'
   where status = 'waiting';

  get diagnostics v_changed = row_count;
  return v_changed;
end;
$$;

revoke all on function public.start_all_cases() from public, anon;
grant execute on function public.start_all_cases() to authenticated;

-- ---------------------------------------------------------------------------
-- How many rooms are actually seated
--
-- So the button can say what it is about to do. Counts only — no names, and
-- nothing that is not already on the manager's screen.
--
-- A room with nobody marked ready is not blocked from starting: a table that
-- forgot to press the button should not hold up the hall. It is surfaced so
-- the decision is made knowingly rather than found out afterwards.
-- ---------------------------------------------------------------------------

create or replace function public.waiting_room_readiness()
returns table (
  rooms_waiting integer,
  rooms_all_ready integer,
  rooms_none_ready integer
)
language sql
stable
security definer
set search_path = public
as $$
  with w as (
    select s.id,
           count(m.player_id)                                as members,
           count(m.player_id) filter (where m.seated_at is not null) as seated
    from public.sessions s
    left join public.session_members m on m.session_id = s.id
    where s.status = 'waiting'
      and public.is_admin()
    group by s.id
  )
  select
    count(*)::integer,
    count(*) filter (where members > 0 and seated = members)::integer,
    count(*) filter (where seated = 0)::integer
  from w;
$$;

revoke all on function public.waiting_room_readiness() from public, anon;
grant execute on function public.waiting_room_readiness() to authenticated;

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select * from public.waiting_room_readiness();
--   select public.start_all_cases();   -- returns rooms opened
--
-- Expect waiting to fall to zero and open to rise by the same number, with
-- paused and closed untouched.
-- ---------------------------------------------------------------------------
