-- ============================================================================
-- Mystery Nights — phase 20
--
-- Hold the whole hall at once.
--
-- v17 gave every case a HOLD of its own, which is right for one room running
-- late and wrong for the thing that actually happens: a break at 10:50 for
-- everybody. Thirty rooms means thirty presses, taking as long as it takes,
-- with the rooms at the end of the list playing on while the ones at the top
-- have already stopped.
--
-- So: one statement, one transaction, every room at the same instant.
--
-- The two directions are deliberately not symmetrical, and that asymmetry is
-- the whole safety of it:
--
--   Holding touches only rooms that are OPEN. A room still in its waiting
--   room has not begun and must not be recorded as having been stopped.
--
--   Carrying on touches only rooms that are PAUSED. It cannot start a room
--   that never started — otherwise one press at the end of the break would
--   fling every waiting room straight into slide one, including the table
--   that arrived late and is still reading the code off the projector.
--
-- Closed rooms are never touched in either direction.
--
-- Run AFTER schema-v19.sql. Idempotent.
-- ============================================================================

create or replace function public.set_all_case_status(p_to text)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_from    text;
  v_changed integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  -- Which state each direction is allowed to move out of. Anything else is
  -- refused rather than guessed at: this touches every room in the building
  -- and is not the place to be lenient about a typo.
  if p_to = 'paused' then
    v_from := 'open';
  elsif p_to = 'open' then
    v_from := 'paused';
  else
    raise exception
      'set_all_case_status takes only open or paused, not %. Closing or '
      'reopening a room is done one at a time, on purpose.', p_to;
  end if;

  update public.sessions
     set status = p_to
   where status = v_from;

  get diagnostics v_changed = row_count;
  return v_changed;
end;
$$;

revoke all on function public.set_all_case_status(text) from public, anon;
grant execute on function public.set_all_case_status(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select status, count(*) from public.sessions group by status;
--   select public.set_all_case_status('paused');   -- returns rooms held
--   select public.set_all_case_status('open');     -- returns rooms resumed
--
-- Expect the counts to move between open and paused only, with waiting and
-- closed untouched by both.
-- ---------------------------------------------------------------------------
