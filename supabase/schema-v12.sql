-- ============================================================================
-- Mystery Nights phase 12
--
-- Evidence is admin-only until released.
--
-- Two problems this fixes:
--
--   1. Evidence with no folder (folder_id IS NULL) was readable by every
--      authenticated user, so a player could see unreleased clues the moment
--      they joined. The updated policy removes that loophole.
--
--   2. Retracting a folder from session_access hid the evidence from the
--      drawer but left any pins the players had already made on the board.
--      The new revoke_evidence_access() RPC takes back the folder grants
--      AND removes those pins in one call.
--
-- Run AFTER schema-v11.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Evidence RLS � admin-only until a folder is released
-- ---------------------------------------------------------------------------

drop policy if exists evidence_select on public.evidence;
create policy evidence_select on public.evidence for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_access sa
      where sa.folder_id = evidence.folder_id
        and sa.session_id = public.current_session_id()
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = evidence.folder_id
        and pa.player_id = public.current_player_id()
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Retract all evidence from a session
-- ---------------------------------------------------------------------------

create or replace function public.revoke_evidence_access(p_session_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can retract evidence.';
  end if;

  delete from public.session_access sa
  where sa.session_id = p_session_id
    and exists (
      select 1 from public.evidence e
      where e.folder_id = sa.folder_id
    );

  delete from public.player_access pa
  where pa.player_id in (
    select id from public.players where current_session_id = p_session_id
  )
    and exists (
      select 1 from public.evidence e
      where e.folder_id = pa.folder_id
    );

  delete from public.pins
  where session_id = p_session_id
    and evidence_id is not null;
end;
$$;

grant execute on function public.revoke_evidence_access(uuid) to authenticated;
