-- ============================================================================
-- Mystery Nights — phase 34
--
-- The case stops being asked and starts being told.
--
-- Every player's browser asked advance_session() whether the story had moved
-- on, every twenty-five seconds, from every page. At a table of eight that is
-- unremarkable. At seventy it is around a hundred and seventy calls a minute
-- at one session row, and the call is not a cheap read: it clears the ready
-- list and can write the session row whether or not a slide actually fires.
--
-- Nothing about that was ever a good way to find out. A lock being solved is
-- a write to player_lock_progress — the database already knows the instant it
-- happens, and can fire the slide itself. So it does.
--
-- What each kind of slide now waits for:
--
--   lock_solved          the trigger below, the moment the lock opens
--   ready                the manager pressing RUN NEXT (schema-v33)
--   start                the case being opened (set_case_status, below)
--   accusation_revealed  the backstop poll
--   elapsed              the backstop poll
--
-- The poll is slowed, not deleted. The last two kinds have nothing to tell
-- them, and a slide that silently never lands is far worse than a query every
-- few minutes. Falling Star uses neither — it is 6 start, 4 lock_solved and
-- 2 ready — so for the case actually being run, every slide is now pushed and
-- the poll never does anything but cost a little.
--
-- Run AFTER schema-v33.sql. Idempotent.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. A solved lock fires its own slide
--
-- On player_lock_progress rather than inside attempt_lock(), so it holds for
-- every way a lock can come open — the player guessing it, a manager opening
-- it by hand, anything added later. The same reason release_beat_devices()
-- in schema-v30 sits on session_beats instead of in advance_session().
--
-- pg_trigger_depth() guards the recursion. advance_session() does not write
-- player_lock_progress today, so this cannot currently re-enter; the guard is
-- here so that it still cannot if one day it does.
-- ---------------------------------------------------------------------------

create or replace function public.advance_on_lock_solved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session_id uuid;
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  -- Only the moment it opens. An update that touches attempts_used or
  -- last_guess on an already-open lock has nothing to announce.
  if not new.solved then
    return new;
  end if;

  if tg_op = 'UPDATE' and coalesce(old.solved, false) then
    return new;
  end if;

  select current_session_id into v_session_id
  from public.players where id = new.player_id;

  if v_session_id is null then
    return new;
  end if;

  -- p_force, because a room the manager paces has auto_run off and its
  -- lock slides should still land when the lock opens. advance_session()
  -- still refuses a case that is not 'open', so a lock solved during a
  -- break fires nothing until the room carries on — which is the point of
  -- a break.
  perform public.advance_session(v_session_id, true);

  return new;
end;
$$;

drop trigger if exists advance_on_lock_solved on public.player_lock_progress;
create trigger advance_on_lock_solved
  after insert or update of solved on public.player_lock_progress
  for each row
  execute function public.advance_on_lock_solved();


-- ---------------------------------------------------------------------------
-- 2. Opening a case puts its first slides on the desk at once
--
-- set_case_status() moved the room to 'open' and left the opening beats to
-- whichever browser asked next. With the poll slowed that would be a desk
-- sitting empty for minutes while the hall waits, so the status change fires
-- them itself.
--
-- The whole of the function reproduced, because Postgres cannot patch a body.
-- One block added at the end; the rest is schema-v17's.
-- ---------------------------------------------------------------------------

create or replace function public.set_case_status(
  p_session_id uuid,
  p_status     text
)
returns public.sessions
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  if p_status not in ('waiting', 'open', 'paused', 'closed') then
    raise exception 'Unknown status: %', p_status;
  end if;

  update public.sessions
     set status = p_status
   where id = p_session_id
  returning * into v_session;

  if v_session.id is null then
    raise exception 'No such case.';
  end if;

  -- Opening it is what every 'start' slide waits for. Fire them now rather
  -- than leaving the room looking at an empty desk until something asks.
  --
  -- After the returning clause, so a failure to advance cannot swallow the
  -- status change the manager actually pressed for.
  if p_status = 'open' then
    perform public.advance_session(p_session_id, true);
  end if;

  return v_session;
end;
$$;

-- Grants are unchanged from schema-v17; create or replace keeps them, and
-- the signature and return type are deliberately identical so it can.


-- ---------------------------------------------------------------------------
-- 3. Starting the whole hall does the same, for every room it opened
--
-- start_all_cases() from schema-v21 updated the rows and returned a count;
-- the opening slides were left to the poll. That is the button the morning
-- actually begins with, so with the poll slowed it is the one that would
-- strand sixty people at an empty desk.
--
-- It advances each room it opened, by id, rather than calling
-- set_case_status() per room: that one re-checks is_admin() and re-reads the
-- row every time, and this is the one call in the app made while a hall of
-- people watches.
-- ---------------------------------------------------------------------------

create or replace function public.start_all_cases()
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_changed integer := 0;
  v_id      uuid;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can start a case.';
  end if;

  -- The update wrapped in a CTE: plpgsql's FOR takes a query returning rows,
  -- and a bare data-modifying statement is not one.
  for v_id in
    with opened as (
      update public.sessions
         set status = 'open'
       where status = 'waiting'
      returning id
    )
    select id from opened
  loop
    v_changed := v_changed + 1;
    perform public.advance_session(v_id, true);
  end loop;

  return v_changed;
end;
$$;

revoke all on function public.start_all_cases() from public, anon;
grant execute on function public.start_all_cases() to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select tgname from pg_trigger
--    where tgrelid = 'public.player_lock_progress'::regclass
--      and not tgisinternal;
--
--   -- and, after a room solves a lock that a slide hangs off, the slide
--   -- should already be recorded without anybody's browser having asked:
--   select b.title, sb.fired_at
--     from public.session_beats sb
--     join public.storyline_beats b on b.id = sb.beat_id
--    where sb.session_id = '<id>'
--    order by sb.fired_at desc;
-- ---------------------------------------------------------------------------
