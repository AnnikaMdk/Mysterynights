-- ============================================================================
-- Mystery Nights — phase 3c
--
-- Lets a player walk away from a case.
--
-- v3 locked current_session_id once set, so only an admin could change it.
-- That still holds for SWITCHING — you can't hop straight from one case to
-- another. But quitting is now allowed: clearing the field to NULL is
-- permitted, and the player lands back on the picker.
--
-- Their session_members row is left alone, so the board they built stays
-- theirs and the join code puts them straight back on it.
--
-- Run AFTER schema-v3.sql (and v3b). Idempotent.
-- ============================================================================

-- Allow assigned -> NULL (leaving), keep blocking assigned -> another case.
create or replace function public.lock_session_choice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.current_session_id is not null
     and new.current_session_id is not null
     and new.current_session_id is distinct from old.current_session_id
     and not public.is_admin() then
    raise exception 'Leave your current case before taking another one.';
  end if;
  return new;
end;
$$;

create or replace function public.leave_session()
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me uuid := public.current_player_id();
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  -- Membership stays, so the code lets them walk back in and the pins they
  -- made keep their name on them.
  update public.players set current_session_id = null where id = v_me;
end;
$$;

grant execute on function public.leave_session() to authenticated;
