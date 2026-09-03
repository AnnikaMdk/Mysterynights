-- ============================================================================
-- Mystery Nights — phase 15
--
-- Which case you are on is not yours to write.
--
-- Joining a case is supposed to go through join_session(), which checks three
-- things: that you are not already on a case, that the code is right, and
-- that the case is still open. It also writes a session_members row, which is
-- how the control room knows you are there.
--
-- None of that was enforced. players.current_session_id is an ordinary column
-- on a row the player owns, and players_update lets them write their own row,
-- so this worked from the browser console:
--
--   supabase.from('players')
--     .update({ current_session_id: '<some session uuid>' })
--     .eq('user_id', '<their own uid>')
--
-- and every check above was skipped. Almost every policy in this schema keys
-- off current_session_id(), so that one write hands out the board, the
-- released folders, the evidence, and everyone's accusations once revealed.
--
-- Worse than the bypass is that it leaves no session_members row. The control
-- room builds its roster from that table, so the player is on the case and
-- not on the list — reading the board while the manager cannot see them.
--
-- It needs no guessing to reach. A player who has ever been on a case knows
-- that session's id, so they can walk back onto a case the manager closed, or
-- one they were deliberately moved off.
--
-- The fix is column-level: take table-wide UPDATE away from players and hand
-- back only the columns that are actually theirs. Note that revoking the one
-- column is not enough — a table-level UPDATE privilege covers every column,
-- so the grant has to be replaced rather than trimmed.
--
-- After this, current_session_id can only be written by something running as
-- the table's owner, which means join_session(), leave_session() and the new
-- function below — each of which checks first.
--
-- Run AFTER schema-v14.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Take back the column
-- ---------------------------------------------------------------------------

revoke update on public.players from authenticated;

-- Everything here is a player editing their own profile. current_session_id,
-- id, user_id and created_at are all deliberately absent: identity and
-- whereabouts are set by the functions, not by the browser.
grant update (name, badge_no, station, rank, avatar_url)
  on public.players to authenticated;

-- anon has no business writing a profile at all.
revoke update on public.players from anon;

-- ---------------------------------------------------------------------------
-- 2. Give the game manager back the one write this takes away
--
-- The control room moves a player off a case by writing current_session_id to
-- null, which the revoke above now refuses. It goes through a function that
-- re-checks is_admin() instead — the check that policy was always relying on
-- anyway, now stated where it can be seen.
-- ---------------------------------------------------------------------------

create or replace function public.remove_from_session(p_player_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  -- SECURITY DEFINER means RLS is not doing this for us. Any function that
  -- steps around the policies has to re-state the check itself.
  if not public.is_admin() then
    raise exception 'Only the game manager can move a player off a case.';
  end if;

  update public.players
     set current_session_id = null
   where id = p_player_id;

  -- session_members is left alone on purpose: it is the record of who has
  -- ever been on this case, and the control room reads it to tell "moved off"
  -- apart from "never here".
end;
$$;

revoke all on function public.remove_from_session(uuid) from public, anon;
grant execute on function public.remove_from_session(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Close the case properly
--
-- leave_session() already exists and is the player's own way off. It is worth
-- checking it still works after the revoke: it is SECURITY DEFINER, so it
-- runs as the owner and is unaffected. Nothing to change.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Check it worked. Expect exactly one row, listing the five allowed columns
-- and no current_session_id.
--
--   select grantee, string_agg(column_name, ', ' order by column_name)
--     from information_schema.column_privileges
--    where table_name = 'players'
--      and privilege_type = 'UPDATE'
--      and grantee = 'authenticated'
--    group by grantee;
-- ---------------------------------------------------------------------------
