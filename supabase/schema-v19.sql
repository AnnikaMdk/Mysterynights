-- ============================================================================
-- Mystery Nights — phase 19
--
-- Closing the dossier bucket, and the linter's list.
--
-- The one that matters is the bucket. Everything else here is hardening and
-- performance that Supabase's advisor is right to want.
--
-- ---------------------------------------------------------------------------
-- What was wrong with the bucket
--
-- The dossier bucket is public, and it also carried an RLS policy letting
-- anybody SELECT from storage.objects for it. Those are two different doors,
-- and only one of them was wanted.
--
--   A public bucket serves a file to whoever has its URL, without consulting
--   RLS at all. That is the door we want: images render in an <img> with no
--   token and no round trip.
--
--   The SELECT policy is what powers the storage API's list(). That is the
--   door we did not want, and it was wide open to anon: one call returned
--   every filename in the bucket, and from a filename the public URL is
--   trivial. Every unreleased suspect photograph, every scene, every image
--   of a case not yet played, to anybody who thought to ask.
--
-- So the policy goes and the bucket stays public. Rendering is unaffected;
-- enumeration stops. What is left protecting a file is its name, and names
-- are crypto.randomUUID() — 122 bits, which is not a guess anybody makes.
--
-- Nothing in the app calls list() or download(), so nothing breaks. Admins
-- keep both through dossier_admin_write, which is FOR ALL and so covers
-- select.
--
-- Run AFTER schema-v18.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Stop the bucket being enumerable
-- ---------------------------------------------------------------------------

drop policy if exists dossier_public_read on storage.objects;

-- Deliberately NOT replaced with a narrower select policy. The app never
-- lists or downloads through the API — it renders public URLs — so any
-- select policy here would only re-open enumeration for whoever it named.

-- ---------------------------------------------------------------------------
-- 2. Pin the search_path on the three functions that lacked it
--
-- A function without a fixed search_path resolves unqualified names against
-- whatever the caller's path happens to be. For a SECURITY DEFINER function
-- that is a way in; for the others it is merely unpredictable. Every function
-- written since v3 sets it, and these three predate the habit.
--
-- ALTER rather than CREATE OR REPLACE, so the bodies are not restated here
-- and cannot drift from what is actually deployed.
-- ---------------------------------------------------------------------------

alter function public.generate_join_code() set search_path = public;
alter function public.mint_badge_no()      set search_path = public;
alter function public.mint_station()       set search_path = public;

-- ---------------------------------------------------------------------------
-- 3. Evaluate auth.uid() once per query, not once per row
--
-- "Auth RLS Initialization Plan" in the advisor. Written bare, auth.uid() is
-- re-evaluated for every row the policy filters; wrapped in a scalar
-- subquery, Postgres runs it once and reuses the result. Same rule, same
-- result, materially less work on the tables that are read most.
--
-- These are the policies from schema-v2 and schema-v4b, unchanged except for
-- that wrapping.
-- ---------------------------------------------------------------------------

drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins for select
  to authenticated using (
    user_id = (select auth.uid()) or public.is_admin()
  );

drop policy if exists players_select on public.players;
create policy players_select on public.players for select
  to authenticated using (
    user_id = (select auth.uid())
    or public.is_admin()
    or (
      current_session_id is not null
      and current_session_id = public.current_session_id()
    )
  );

drop policy if exists players_insert on public.players;
create policy players_insert on public.players for insert
  to authenticated with check (user_id = (select auth.uid()));

drop policy if exists players_update on public.players;
create policy players_update on public.players for update
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists players_delete on public.players;
create policy players_delete on public.players for delete
  to authenticated using (public.is_admin());

-- schema-v15 took table-wide UPDATE off players and handed back only the
-- profile columns. Recreating the policy above does not restore it — column
-- privileges are a separate thing from policies — but it is restated here so
-- that running this file cannot quietly widen what a player may write.
revoke update on public.players from authenticated;
grant update (name, badge_no, station, rank, avatar_url)
  on public.players to authenticated;
revoke update on public.players from anon;

-- ---------------------------------------------------------------------------
-- 4. One permissive policy per action on app_settings
--
-- "Multiple Permissive Policies". The write policy was FOR ALL, which
-- includes SELECT, so every read of the front door evaluated two permissive
-- policies and OR'd them. Splitting it leaves exactly one policy per action.
--
-- The effective permissions do not change: anyone could already read it —
-- the landing page is rendered before anybody signs in — and only an admin
-- could ever write it.
-- ---------------------------------------------------------------------------

drop policy if exists app_settings_write on public.app_settings;

create policy app_settings_insert on public.app_settings
  for insert to authenticated with check (public.is_admin());

create policy app_settings_update on public.app_settings
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy app_settings_delete on public.app_settings
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Not fixed here, on purpose
--
-- "Security Definer View" on locks_public, floor_plan_hotspots_public and
-- session_verdict is flagged CRITICAL by the advisor and is intentional. It
-- is the whole point of schema-v8: those views project tables whose only
-- SELECT policy is is_admin(), so running them as the invoker returns a
-- player nothing at all. Each carries its own access check in its WHERE —
-- locks_public exposes no answer column and requires the lock to have been
-- released to your case; session_verdict requires the case to be settled AND
-- to be yours. The advisor cannot see that, and flags the mechanism rather
-- than the use.
--
-- "Leaked Password Protection Disabled" is a dashboard toggle, not SQL:
-- Authentication → Providers → Email. Worth turning on before an event where
-- sixty people pick passwords in a hurry.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select polname from pg_policy
--    where polrelid = 'storage.objects'::regclass;
--   -- expect dossier_admin_write, dossier_player_write, dossier_player_purge
--   -- and NO dossier_public_read
--
-- Then, signed out in a browser console, confirm the two doors:
--   await supabase.storage.from('dossier').list()     -> [] or an error
--   <img src="https://…/object/public/dossier/…">     -> still renders
-- ---------------------------------------------------------------------------
