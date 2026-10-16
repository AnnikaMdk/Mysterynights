-- ============================================================================
-- Mystery Nights — phase 31
--
-- Name the rooms on the standings by their code, not by the case.
--
-- Every room was called the same thing. start_session() is handed
-- `p_name: storyline.title` from the storylines page, so a hall of thirty
-- teams all working Operation: Falling Star produced thirty sessions named
-- "Operation: Falling Star" — and a scoreboard listing that name thirty
-- times, which tells a player nothing and tells the manager less.
--
-- The join code is the identifier that already works. It is unique by
-- construction, it is generated before anybody sits down, it is printed on
-- the leader's own screen, and the partner had to type it to get in. Both
-- people in a room already know it, and no two rooms share one.
--
-- sessions.name is deliberately left alone. The Control Room uses it as the
-- case label beside the code it already prints, and the delete confirmation
-- asks the manager to type it. Changing what it holds would alter two things
-- to fix one.
--
-- ---------------------------------------------------------------------------
-- What this makes public, stated plainly
--
-- The standings are visible to everyone on the case, so after this every
-- player can read every room's join code. join_session() in schema-v17 lets
-- anybody holding a code into any session that is not 'closed', and there is
-- no cap on how many people a session holds. A player could therefore leave
-- their own room, take a code off the scoreboard, and join another team —
-- arriving on that team's board with their pins and their progress.
--
-- That is a real path and it is not closed here, because the room code is
-- what was asked for and because taking it requires abandoning your own case
-- in front of a supervised hall. If it wants closing, the fix is a member cap
-- in join_session() rather than anything on this screen.
-- ---------------------------------------------------------------------------
--
-- Run AFTER schema-v30.sql. Idempotent.
-- ============================================================================

-- The whole of leaderboard() from schema-v18 — still the only definition of
-- it — with name swapped for join_code in three places: the tally, the final
-- select, and the tiebreak. Reproduced rather than patched because Postgres
-- cannot edit a function body in place.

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
  tally as (
    select
      r.id,
      r.join_code,
      r.accusation_stage,
      -- Distinct locks, so two players opening the same one is one lock.
      -- Attribution follows players.current_session_id, the same way the
      -- beat triggers count a room's progress.
      (
        select count(distinct g.lock_id)
        from public.player_lock_progress g
        join public.players p on p.id = g.player_id
        where g.solved and p.current_session_id = r.id
      )::integer as locks_opened,
      (
        select count(distinct a.hotspot_id)
        from public.player_hotspot_attempts a
        where a.session_id = r.id and a.was_correct
      )::integer as scenes_found,
      -- Only after settling. was_correct is null for everyone until then,
      -- but the stage is checked as well so that this cannot start counting
      -- because of some future change to how that column is filled in.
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
    t.join_code,
    t.locks_opened,
    t.scenes_found,
    t.named_right,
    t.adjustment,
    (t.locks_opened * 10 + t.scenes_found * 5 + t.named_right * 25 + t.adjustment)::integer,
    t.id = public.current_session_id()
  from tally t
  order by
    (t.locks_opened * 10 + t.scenes_found * 5 + t.named_right * 25 + t.adjustment) desc,
    t.join_code asc;
$$;

-- Unchanged from schema-v18, restated because create or replace does not
-- preserve grants when the signature is re-declared.
revoke all on function public.leaderboard() from public, anon;
grant execute on function public.leaderboard() to authenticated;

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select room, score from public.leaderboard();
--
-- Every row should carry a six-character code, and no two rows should carry
-- the same one. If the rooms still read as the case title, this file has not
-- been run against the project the app is pointed at.
-- ---------------------------------------------------------------------------
