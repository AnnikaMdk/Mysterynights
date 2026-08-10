-- ============================================================================
-- Mystery Nights — phase 3b
--
-- Puts per-player releases back alongside group releases.
--
-- v3 moved everything to session_access, which releases a file to the whole
-- case at once. This restores player_access (still there from v2) as an
-- override on top: release to everyone by default, and hand one person
-- something the rest of the table doesn't get.
--
-- A file is visible if EITHER grant exists.
--
-- Run AFTER schema-v3.sql. Idempotent.
-- ============================================================================

-- folders
drop policy if exists folders_select on public.folders;
create policy folders_select on public.folders for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_access sa
      where sa.folder_id = folders.id
        and sa.session_id = public.current_session_id()
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = folders.id
        and pa.player_id = public.current_player_id()
    )
  );

-- pages inside a folder
drop policy if exists folder_pages_select on public.folder_pages;
create policy folder_pages_select on public.folder_pages for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_access sa
      where sa.folder_id = folder_pages.folder_id
        and sa.session_id = public.current_session_id()
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = folder_pages.folder_id
        and pa.player_id = public.current_player_id()
    )
  );

-- evidence attached to a folder
drop policy if exists evidence_select on public.evidence;
create policy evidence_select on public.evidence for select
  to authenticated using (
    public.is_admin()
    or folder_id is null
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

-- v2's write policy was manager-only and still applies; make sure a player can
-- read the grants aimed at them so their desk knows to show the file.
drop policy if exists player_access_select on public.player_access;
create policy player_access_select on public.player_access for select
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );

drop policy if exists player_access_write on public.player_access;
create policy player_access_write on public.player_access for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- A personal grant should land on the desk live, same as a group release.
alter table public.player_access replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.player_access;
exception when duplicate_object then null;
end $$;
