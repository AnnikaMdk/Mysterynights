-- ============================================================================
-- Mystery Nights — phase 4b
--
-- Repairs the row level security policies on public.players.
--
-- Symptom this fixes: the app reports
--
--   [mn] your profile exists but this account can't read it
--   duplicate key value violates unique constraint "players_user_id_key"
--
-- The row is there — the SELECT just returns nothing, because a policy is
-- missing or wrong. PostgREST answers a filtered-out read with zero rows
-- rather than an error, so it looks like "no profile" to the app.
--
-- v3 dropped players_select and recreated it. If a run stopped between those
-- two statements, the table is left with no SELECT policy at all, and RLS
-- denies by default.
--
-- Safe to run at any time, on top of any earlier file. Idempotent.
-- ============================================================================

alter table public.players enable row level security;

-- ---------------------------------------------------------------------------
-- Rebuild every players policy from scratch
-- ---------------------------------------------------------------------------

drop policy if exists players_read   on public.players;
drop policy if exists players_select on public.players;
drop policy if exists players_insert on public.players;
drop policy if exists players_update on public.players;
drop policy if exists players_delete on public.players;

-- You can always see yourself. The admin sees the roster. Everyone on a case
-- can see the others on it, so names show up on the shared board.
create policy players_select on public.players for select
  to authenticated using (
    user_id = auth.uid()
    or public.is_admin()
    or (
      current_session_id is not null
      and current_session_id = public.current_session_id()
    )
  );

create policy players_insert on public.players for insert
  to authenticated with check (user_id = auth.uid());

create policy players_update on public.players for update
  to authenticated using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy players_delete on public.players for delete
  to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Check it worked — expect four rows: select, insert, update, delete
-- ---------------------------------------------------------------------------

-- select polname,
--        polcmd,
--        pg_get_expr(polqual, polrelid)      as using_expr,
--        pg_get_expr(polwithcheck, polrelid) as check_expr
-- from pg_policy
-- where polrelid = 'public.players'::regclass
-- order by polname;

-- And that you can now see your own row while signed in as yourself:
-- select id, name, badge_no, station, onboarded from public.players;
