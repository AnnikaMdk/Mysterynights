-- ============================================================================
-- Mystery Nights — phase 18
--
-- The scoreboard.
--
-- Thirty rooms racing each other, and every room can see the whole table of
-- standings. What it shows is deliberately thin: a room's name, its score,
-- and how it got there in the roughest terms. No player names, no lock or
-- scene ids, nothing about WHAT anybody found.
--
-- That thinness is the security design, not a simplification. Every room's
-- data is otherwise sealed off from every other — a player can read nothing
-- outside their own case — and a leaderboard is a hole cut in that on
-- purpose. So it is cut as small as it will go: one function, aggregates
-- only, no row from another room ever leaving the database.
--
-- Two things it must never do, and does not:
--
--   Leak an answer. It counts how many locks a room has opened, never which,
--   and never a solution. locks.solution and floor_plan_hotspots.is_correct
--   still have no player SELECT policy at all; this function reads progress
--   tables, not answer tables.
--
--   Leak who is right before the end. Points for the accusation are counted
--   only once the manager has settled the case. Before that, accusations.
--   was_correct is null for everybody, and the function refuses to look at
--   it anyway. A score that jumped the moment somebody guessed correctly
--   would tell thirty rooms the answer.
--
-- Run AFTER schema-v17.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The manager's thumb on the scale
--
-- One row per case, holding only the manual adjustment. The earned part is
-- computed, never stored — a stored total drifts from the thing it counts the
-- first time anything is recalculated, and then two numbers disagree with no
-- way to tell which is right.
-- ---------------------------------------------------------------------------

create table if not exists public.session_scores (
  session_id uuid primary key references public.sessions (id) on delete cascade,
  adjustment integer not null default 0,
  note       text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

comment on table public.session_scores is
  'Points the game manager has added or taken away by hand. The earned score '
  'is computed from progress and is not stored here.';

alter table public.session_scores enable row level security;

drop policy if exists session_scores_select on public.session_scores;
drop policy if exists session_scores_write  on public.session_scores;

-- Admin only, both ways. Players never read this table directly: they get
-- the total through the function below, which is the only shape of it they
-- are meant to see.
create policy session_scores_select on public.session_scores
  for select to authenticated using (public.is_admin());

create policy session_scores_write on public.session_scores
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.session_scores to authenticated;

create or replace function public.adjust_score(
  p_session_id uuid,
  p_delta      integer,
  p_note       text default null
)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_total integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can change a score.';
  end if;

  insert into public.session_scores (session_id, adjustment, note, updated_by)
  values (p_session_id, p_delta, p_note, auth.uid())
  on conflict (session_id) do update
    set adjustment = public.session_scores.adjustment + p_delta,
        note       = coalesce(excluded.note, public.session_scores.note),
        updated_at = now(),
        updated_by = auth.uid()
  returning adjustment into v_total;

  return v_total;
end;
$$;

revoke all on function public.adjust_score(uuid, integer, text) from public, anon;
grant execute on function public.adjust_score(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. The board
--
-- SECURITY DEFINER, because it deliberately reads across cases — which is the
-- one thing the policies otherwise forbid. Everything it returns is a count
-- or a name.
--
-- Scoped to the caller's own storyline: an event running Falling Star should
-- not have a half-finished test of the 1947 case sitting in its standings.
-- Admins see every room.
--
-- What things are worth. Changed here, in one place, and the manual
-- adjustment exists for everything these numbers cannot express.
--   a lock opened        10
--   a hidden thing found  5
--   naming them right    25   (only once the case is settled)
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
  tally as (
    select
      r.id,
      r.name,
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
    t.name,
    t.locks_opened,
    t.scenes_found,
    t.named_right,
    t.adjustment,
    (t.locks_opened * 10 + t.scenes_found * 5 + t.named_right * 25 + t.adjustment)::integer,
    t.id = public.current_session_id()
  from tally t
  order by
    (t.locks_opened * 10 + t.scenes_found * 5 + t.named_right * 25 + t.adjustment) desc,
    t.name asc;
$$;

revoke all on function public.leaderboard() from public, anon;
grant execute on function public.leaderboard() to authenticated;

-- ---------------------------------------------------------------------------
-- Check it worked, and check what it refuses to say:
--
--   select * from public.leaderboard();
--
-- Expect a row per room in your storyline, with counts and a total. There is
-- no column here naming a player, a lock, a hotspot or a suspect, and there
-- is no way to ask this function for one.
-- ---------------------------------------------------------------------------
