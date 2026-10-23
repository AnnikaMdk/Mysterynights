-- ============================================================================
-- Mystery Nights — phase 56
--
-- A player's progress belongs to the room it was made in.
--
-- Found by playing: a brand-new room, opened by nobody, arrived with nine
-- slides already waiting, both locks open and the house on the desk. The
-- player had solved the trace and the door in an EARLIER room.
--
-- Everything personal is stored per player, not per room: lock progress and
-- tries, scenes found, devices unlocked, the phone's locked note, and what
-- each person in the interview room remembers being asked. A player is only
-- ever on one case at a time, so none of that should outlive the room it was
-- made in — but nothing cleared it when they moved. So the solves came along,
-- advance_session() saw a player in the room with the door open, and fired
-- the door's slide.
--
-- This is not only a testing problem. The run book's own fix for "two people
-- opened two boards" is that one of them leaves and joins the other's code,
-- which is exactly a move between rooms.
--
-- Now:
--
--   * clear_player_progress() is the one place that knows what a player's
--     progress is.
--   * players.progress_session_id records which room it belongs to. Moving to
--     a DIFFERENT room clears it. Quitting and coming back to the SAME room
--     does not — the welcome card promises "nothing on the board is lost",
--     and it isn't.
--   * restart_session() uses the same function, so it now also clears the
--     locked note and the interview memory, which it had been missing.
--
-- Pins and threads are untouched, as before: that is their thinking.
--
-- Run AFTER schema-v55.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. What a player's progress is
-- ---------------------------------------------------------------------------

create or replace function public.clear_player_progress(p_player_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  delete from public.player_lock_progress    where player_id = p_player_id;
  delete from public.player_lock_attempts    where player_id = p_player_id;
  delete from public.player_hotspot_attempts where player_id = p_player_id;
  delete from public.player_device_progress  where player_id = p_player_id;
  delete from public.player_note_progress    where player_id = p_player_id;
  delete from public.interview_asked         where player_id = p_player_id;
  delete from public.interview_replies_seen  where player_id = p_player_id;
end;
$$;

comment on function public.clear_player_progress(uuid) is
  'Everything personal a player has done in a room. Called on restart and '
  'when a player moves to a different room. Not callable by players.';

revoke all on function public.clear_player_progress(uuid) from public;
revoke all on function public.clear_player_progress(uuid) from anon, authenticated;


-- ---------------------------------------------------------------------------
-- 2. Which room it belongs to, and clearing it on a move
-- ---------------------------------------------------------------------------

alter table public.players
  add column if not exists progress_session_id uuid;

comment on column public.players.progress_session_id is
  'The room this player''s progress was made in. Moving to a different room '
  'clears it; coming back to the same one does not.';

-- Everybody's progress, today, belongs to the room they are in today.
update public.players
   set progress_session_id = current_session_id
 where progress_session_id is null
   and current_session_id is not null;

create or replace function public.players_room_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.current_session_id is not null
     and new.current_session_id is distinct from old.progress_session_id then
    perform public.clear_player_progress(new.id);
    new.progress_session_id := new.current_session_id;
  end if;
  return new;
end;
$$;

drop trigger if exists players_room_change on public.players;
create trigger players_room_change
  before update of current_session_id on public.players
  for each row execute function public.players_room_change();


-- ---------------------------------------------------------------------------
-- 3. Restart clears all of it
--
-- v30's function. Only the per-player deletes changed.
-- ---------------------------------------------------------------------------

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

  delete from public.session_access            where session_id = p_session_id;
  delete from public.session_floor_plan_access where session_id = p_session_id;
  delete from public.session_lock_access       where session_id = p_session_id;
  delete from public.session_device_access     where session_id = p_session_id;
  delete from public.session_interview_picks   where session_id = p_session_id;
  delete from public.session_requests          where session_id = p_session_id;

  update public.sessions
     set interview_round = 1,
         interview_picks_allowed = 1
   where id = p_session_id;

  -- Everything personal that belongs to this room: locks, tries, scenes,
  -- devices, the phone's locked note, and what each person in the interview
  -- room remembers being asked. v30 cleared the first four; the note (v42)
  -- and the interview memory (v53) came later and were left behind, so a
  -- restarted room still had Cole saying "I already told you that".
  perform public.clear_player_progress(p.id)
  from public.players p
  where p.current_session_id = p_session_id;

  delete from public.accusations  where session_id = p_session_id;
  update public.sessions set accusation_stage = 'closed' where id = p_session_id;

  delete from public.session_ready where session_id = p_session_id;
  delete from public.session_beats where session_id = p_session_id;

  -- Pins and threads are deliberately untouched: that is their thinking.

  perform public.advance_session(p_session_id);
end;
$$;
grant execute on function public.restart_session(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it
--
-- To clear one account by hand, for testing:
--   select public.clear_player_progress(id) from public.players
--   where name = '<name>';
-- ---------------------------------------------------------------------------
