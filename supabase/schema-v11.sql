-- ============================================================================
-- Mystery Nights — phase 11
--
-- Putting a case back to the beginning, properly.
--
-- v10 gave the control room a "from the top" button that forgot which beats a
-- case had had. That is not enough, and the way it fails is instructive: a
-- beat's trigger reads world state, and world state survived the forgetting.
-- A case with three locks already open would re-fire all three lock beats the
-- instant it was replayed, and empty most of the storyline onto the desk at
-- once.
--
-- So a restart has to unwind the things the triggers read:
--
--   what has been released      or the desk keeps what it was given
--   lock progress and attempts  or every lock_solved beat is instantly true
--   the accusation              or the ending fires again straight away
--   who has said they're ready  or the first press is already counted
--
-- What it deliberately does NOT touch is the board. Pins, threads and notes
-- are the players' own work, not the storyline's, and a button about pacing
-- has no business throwing them away.
--
-- Run AFTER schema-v10.sql. Idempotent.
-- ============================================================================

create or replace function public.restart_session(p_session_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can restart a case.';
  end if;

  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    raise exception 'No such case.';
  end if;

  -- Everything the beats have handed out.
  delete from public.session_access            where session_id = p_session_id;
  delete from public.session_floor_plan_access where session_id = p_session_id;
  delete from public.session_lock_access       where session_id = p_session_id;

  -- Everything the triggers read about how far along the players are. Scoped
  -- to whoever is on this case now: these tables are keyed by player, not by
  -- session, so a wider delete would reach into somebody else's night.
  delete from public.player_lock_progress
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

  delete from public.player_lock_attempts
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

  delete from public.player_hotspot_attempts
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

  -- The ending.
  delete from public.accusations  where session_id = p_session_id;
  update public.sessions set accusation_stage = 'closed' where id = p_session_id;

  -- And the story itself.
  delete from public.session_ready where session_id = p_session_id;
  delete from public.session_beats where session_id = p_session_id;

  -- Deliberately untouched: pins and pin_connections. That is their thinking,
  -- not the storyline's, and this button is about pacing.

  perform public.advance_session(p_session_id);
end;
$$;

grant execute on function public.restart_session(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------

-- After a restart, a self-running case should hold exactly one beat — the
-- opening one — and have released only what that beat carries:
-- select count(*) from public.session_beats  where session_id = '…';
-- select count(*) from public.session_access where session_id = '…';
