-- ============================================================================
-- Mystery Nights — why is the front door the wrong theme?
--
-- Symptom this answers: you set the entrance in the control room, refresh,
-- and it is back to noir.
--
-- Run the whole file in the Supabase SQL editor and read the four results in
-- order. The first one that says NO is the answer; stop there.
--
-- Nothing here writes anything.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Have the migrations been run at all?
--
-- Expect two rows, both 'yes'. If app_settings is 'no', that is the whole
-- problem: the layout cannot read the front door, so it falls back to the
-- browser's mn_theme cookie — and that cookie is then rewritten to the value
-- it just produced, which pins it. Run schema-v13.sql then schema-v14.sql.
-- ---------------------------------------------------------------------------

select 'storylines.theme' as needs,
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public'
           and table_name = 'storylines'
           and column_name = 'theme'
       ) then 'yes' else 'no — run schema-v13.sql' end as present
union all
select 'app_settings table',
       case when exists (
         select 1 from information_schema.tables
         where table_schema = 'public' and table_name = 'app_settings'
       ) then 'yes' else 'no — run schema-v14.sql' end;

-- ---------------------------------------------------------------------------
-- 2. What does the front door actually say?
--
-- Expect exactly one row. If this says cyber_cia and the app still shows
-- noir, the write worked and the read is the problem — go to 3.
-- If the table is empty, schema-v14.sql's seed insert did not run; re-run it.
-- ---------------------------------------------------------------------------

select id, landing_theme, updated_at
from public.app_settings;

-- ---------------------------------------------------------------------------
-- 3. Can a signed-out visitor read it?
--
-- The landing page is rendered before anyone signs in, so the anon role has
-- to be able to select this row. Expect a policy with qual 'true' and, below
-- it, SELECT granted to both anon and authenticated.
--
-- If the grants are missing, RLS is not the problem — the table privilege is:
--   grant select on public.app_settings to anon, authenticated;
-- ---------------------------------------------------------------------------

select polname,
       polcmd,
       pg_get_expr(polqual, polrelid) as using_expr
from pg_policy
where polrelid = 'public.app_settings'::regclass;

select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'app_settings'
  and grantee in ('anon', 'authenticated')
order by grantee, privilege_type;

-- ---------------------------------------------------------------------------
-- 4. Are you actually an admin?
--
-- The control room's write is gated on is_admin(). If this is false, the save
-- is being refused — though the panel should have shown you the error.
-- Run it while signed in as yourself.
-- ---------------------------------------------------------------------------

select public.is_admin() as i_am_admin;

-- ---------------------------------------------------------------------------
-- If all four look right and it still snaps back, the browser is holding a
-- stale mn_theme cookie AND the read is failing for some other reason. Check
-- the terminal running `next dev` for a line beginning "[mn] could not read
-- app_settings" — that message names the Postgres error.
-- ---------------------------------------------------------------------------
