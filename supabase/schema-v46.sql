-- ============================================================================
-- Mystery Nights — phase 46
--
-- A way past a lock, for a room that cannot get through it.
--
-- Some locks gate the story: the door fires slide 9, the cuttings fire slide
-- 18. A room that cannot open one of those does not fall behind, it stops —
-- there is no further slide for them, ever, and the three hours end wherever
-- they got stuck. Until now the only answers were to hand out more attempts
-- (schema-v6.sql) and hope, or to read them the answer.
--
-- So: the game manager can PASS a room past a lock. The team earns it away
-- from the screen — a spin of the wheel, a speed round, whatever the night is
-- running — and the volunteer presses the button. What that does:
--
--   * the lock is marked solved for everybody in that room, so the slide
--     waiting on it fires through the ordinary path in advance_session();
--   * it is also marked PASSED, which is what keeps the scoring honest: a
--     passed lock is worth nothing and is not counted among the locks a room
--     opened. They got the story, not the points.
--
-- A player who had already opened it the real way is left alone, so a room
-- where one agent solved it and the other never did keeps its points.
--
-- Run AFTER schema-v40.sql (which this re-declares) and schema-v37.sql.
-- Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The mark
-- ---------------------------------------------------------------------------

alter table public.player_lock_progress
  add column if not exists passed boolean not null default false;

comment on column public.player_lock_progress.passed is
  'Set by pass_lock(): the room was let through without opening it. Solved '
  'for the story, worth nothing on the scoreboard.';


-- ---------------------------------------------------------------------------
-- 2. Letting a room through
--
-- Takes the room, not a player: the lock belongs to the room and so does the
-- way past it. Returns the number of slides that fired as a result, so the
-- panel can say whether anything actually moved.
-- ---------------------------------------------------------------------------

create or replace function public.pass_lock(
  p_session_id uuid,
  p_lock_id    uuid
)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_fired integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  if not exists (select 1 from public.sessions where id = p_session_id) then
    raise exception 'No such case.';
  end if;

  if not exists (select 1 from public.locks where id = p_lock_id) then
    raise exception 'No such lock.';
  end if;

  -- Everybody in the room, including anyone who has not touched it yet: both
  -- agents should walk away from this with the same case in front of them.
  insert into public.player_lock_progress (player_id, lock_id, solved, passed)
  select p.id, p_lock_id, true, true
  from public.players p
  where p.current_session_id = p_session_id
  on conflict (player_id, lock_id) do update
    -- A genuine opening is never overwritten, and never loses its points.
    set solved = true,
        passed = public.player_lock_progress.passed
                 or not public.player_lock_progress.solved;

  -- The slide waiting on this lock now fires through the ordinary path.
  v_fired := public.advance_session(p_session_id);

  return coalesce(v_fired, 0);
end;
$$;

comment on function public.pass_lock(uuid, uuid) is
  'Let a room past a lock they cannot open: solved for the story, scored as '
  'zero, and the slide waiting on it fires.';

revoke all on function public.pass_lock(uuid, uuid) from public, anon;
grant execute on function public.pass_lock(uuid, uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 3. The scoreboard stops counting what was given away
--
-- v40's leaderboard, with one clause added: the `opened` rows only come from
-- progress that was not passed. A passed lock therefore scores nothing and
-- does not raise `locks_opened`, which is the number a room reads as how far
-- they have actually got.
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
      -- v46: a lock the manager let them past is solved for the story
      -- and worth nothing here.
      on g.player_id = p.id and g.solved and not g.passed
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
-- Check it
--
--   select title, solved, passed
--   from public.player_lock_progress g join public.locks l on l.id = g.lock_id;
--
-- A room that was passed through the door should show locks_opened unchanged
-- and the door's slide released in session_beats.
-- ---------------------------------------------------------------------------
