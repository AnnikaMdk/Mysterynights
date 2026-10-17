-- ============================================================================
-- Mystery Nights — phase 40
--
-- A lock is worth less the longer it takes.
--
-- v18 paid a flat ten for any lock a room opened, so a team who read the
-- file and typed the answer scored exactly what a team who hammered the
-- keypad until it gave scored. The number on the scoreboard said how far
-- along a room was, and nothing about how well they were doing it.
--
-- Now:
--
--   first go          10
--   last allowed go    5
--   in between         straight line down, rounded
--   never opened       0
--
-- The tries counted are the ROOM's, across both players, because the lock is
-- the room's. Two people guessing the same lock twice each have had four
-- goes at it between them.
--
-- An unlimited lock has no last go to measure against, so it runs on a
-- ladder instead: ten, nine, eight, seven, six, and five from the sixth
-- attempt on. The floor is five either way — opening a lock the slow way is
-- still opening it.
--
-- Extra tries handed out by the game manager raise the allowance, so a room
-- given more goes is not also scored as though it used them up faster.
--
-- Run AFTER schema-v18.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. What one lock is worth to one room
-- ---------------------------------------------------------------------------

create or replace function public.lock_points(
  p_tries     integer,   -- what the room has spent on it
  p_allowance integer    -- what the lock allows, including granted extras
)
returns integer
language sql
immutable
as $$
  select case
    -- Not opened, or opened by nobody: the caller passes 0 tries for that.
    when p_tries is null or p_tries < 1 then 0
    -- Unlimited, or near enough: a ladder, floored at five.
    when p_allowance is null or p_allowance > 20
      then greatest(10 - (p_tries - 1), 5)
    -- One go only: all or nothing, and they got it.
    when p_allowance <= 1 then 10
    else greatest(
      5,
      10 - round(5.0 * (least(p_tries, p_allowance) - 1) / (p_allowance - 1))::integer
    )
  end;
$$;

comment on function public.lock_points(integer, integer) is
  'Ten on the first go, five on the last allowed one, a straight line '
  'between, and nothing for a lock that was never opened.';


-- ---------------------------------------------------------------------------
-- 2. The scoreboard
--
-- v18's leaderboard, with the flat ten per lock replaced by the sum above.
-- Everything else is unchanged: scenes are five, naming them right is
-- twenty-five once the case is settled, and the manager's adjustment lands
-- on top.
-- ---------------------------------------------------------------------------

create or replace function public.leaderboard()
returns table (
  session_id   uuid,
  room         text,
  locks_opened integer,
  scenes_found integer,
  named_right  integer,
  adjustment   integer,
  score        integer,
  is_mine      boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with mine as (
    select s.storyline_id, s.id
    from public.sessions s
    where s.id = public.current_session_id()
  ),
  rooms as (
    select s.*
    from public.sessions s
    where public.is_admin()
       or s.storyline_id = (select storyline_id from mine)
  ),
  -- One row per room per lock it has opened, with what the room spent on it.
  opened as (
    select
      r.id as session_id,
      g.lock_id,
      -- Tries by anybody in this room. A lock is the room's, and so is the
      -- cost of guessing at it.
      (
        select count(*)
        from public.player_lock_attempts a
        join public.players ap on ap.id = a.player_id
        where a.lock_id = g.lock_id and ap.current_session_id = r.id
      )::integer as tries,
      (
        l.max_attempts + coalesce((
          select max(gg.extra_attempts)
          from public.player_lock_progress gg
          join public.players gp on gp.id = gg.player_id
          where gg.lock_id = g.lock_id and gp.current_session_id = r.id
        ), 0)
      )::integer as allowance
    from rooms r
    join public.players p on p.current_session_id = r.id
    join public.player_lock_progress g
      on g.player_id = p.id and g.solved
    join public.locks l on l.id = g.lock_id
    group by r.id, g.lock_id, l.max_attempts
  ),
  tally as (
    select
      r.id,
      r.name,
      r.accusation_stage,
      (select count(*) from opened o where o.session_id = r.id)::integer
        as locks_opened,
      coalesce((
        select sum(public.lock_points(o.tries, o.allowance))
        from opened o where o.session_id = r.id
      ), 0)::integer as lock_points,
      (
        select count(distinct a.hotspot_id)
        from public.player_hotspot_attempts a
        where a.session_id = r.id and a.was_correct
      )::integer as scenes_found,
      (
        case when r.accusation_stage = 'settled' then (
          select count(*)
          from public.accusations ac
          where ac.session_id = r.id and ac.was_correct is true
        ) else 0 end
      )::integer as named_right,
      coalesce(
        (select sc.adjustment from public.session_scores sc where sc.session_id = r.id),
        0
      )::integer as adjustment
    from rooms r
  )
  select
    t.id,
    t.name,
    t.locks_opened,
    t.scenes_found,
    t.named_right,
    t.adjustment,
    (t.lock_points + t.scenes_found * 5 + t.named_right * 25 + t.adjustment)::integer,
    t.id = public.current_session_id()
  from tally t
  order by
    (t.lock_points + t.scenes_found * 5 + t.named_right * 25 + t.adjustment) desc,
    t.name asc;
$$;

revoke all on function public.leaderboard() from public, anon;
grant execute on function public.leaderboard() to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- select public.lock_points(1, 5);   -- 10
-- select public.lock_points(2, 5);   --  9
-- select public.lock_points(3, 5);   --  7   (2.5 rounds away from zero)
-- select public.lock_points(4, 5);   --  6
-- select public.lock_points(5, 5);   --  5
-- select public.lock_points(0, 5);   --  0
-- select public.lock_points(7, 999); --  5
-- select * from public.leaderboard();
