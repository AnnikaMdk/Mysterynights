-- ============================================================================
-- Mystery Nights — phase 2
--
-- Adds:
--   * real accounts for players (email + Google), linked to auth.users
--   * an admins table, so only you can reach the authoring area
--   * evidence: admin-authored clues that players can pin to their board
--   * a Storage bucket for dossier images and evidence photos
--   * proper RLS to replace the wide-open v1 policies
--
-- Run this AFTER supabase/schema.sql, in the Supabase SQL editor.
-- Idempotent: safe to re-run.
--
-- >>> ONE MANUAL STEP AT THE BOTTOM: add yourself as an admin. <<<
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Link players to real accounts
-- ---------------------------------------------------------------------------

alter table public.players
  add column if not exists user_id uuid unique references auth.users (id) on delete cascade;

alter table public.players
  add column if not exists avatar_url text;

-- ---------------------------------------------------------------------------
-- 2. Admins
-- ---------------------------------------------------------------------------

create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  note       text,
  created_at timestamptz not null default now()
);

-- security definer so the check itself isn't blocked by RLS on admins
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

-- The players row belonging to whoever is signed in.
create or replace function public.current_player_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id from public.players p where p.user_id = auth.uid() limit 1;
$$;

grant execute on function public.is_admin()          to anon, authenticated;
grant execute on function public.current_player_id() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Every new account gets a player row automatically.
--    Covers email signup and Google OAuth alike.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.players (user_id, name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, 'operative'), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill for accounts that already existed before this migration.
insert into public.players (user_id, name)
select u.id,
       coalesce(
         nullif(u.raw_user_meta_data ->> 'full_name', ''),
         split_part(coalesce(u.email, 'operative'), '@', 1)
       )
from auth.users u
where not exists (select 1 from public.players p where p.user_id = u.id)
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- 4. Evidence — admin-authored clues players can pin
-- ---------------------------------------------------------------------------

create table if not exists public.evidence (
  id         uuid primary key default gen_random_uuid(),
  folder_id  uuid references public.folders (id) on delete cascade,
  title      text not null default 'Untitled evidence',
  body       text,
  image_url  text,
  kind       text not null default 'clue' check (kind in ('note', 'photo', 'clue')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

comment on column public.evidence.folder_id is
  'The case file this clue belongs to. NULL means every player can see it.';

create index if not exists evidence_folder_idx on public.evidence (folder_id, sort_order);

-- A pin either points at a piece of admin evidence or is the player's own note.
alter table public.pins
  add column if not exists evidence_id uuid references public.evidence (id) on delete set null;

-- ---------------------------------------------------------------------------
-- 5. RLS — replaces the permissive v1 policies entirely
-- ---------------------------------------------------------------------------

alter table public.admins   enable row level security;
alter table public.evidence enable row level security;

-- Drop every v1 policy so this migration is the single source of truth.
drop policy if exists players_read                on public.players;
drop policy if exists players_insert              on public.players;
drop policy if exists players_update              on public.players;
drop policy if exists folders_read                on public.folders;
drop policy if exists folders_manager_write       on public.folders;
drop policy if exists folder_pages_read           on public.folder_pages;
drop policy if exists folder_pages_manager_write  on public.folder_pages;
drop policy if exists player_access_read          on public.player_access;
drop policy if exists player_access_manager_write on public.player_access;
drop policy if exists pins_all                    on public.pins;
drop policy if exists pin_connections_all         on public.pin_connections;

-- admins: you can see your own row; admins see all. Managed in SQL, not the app.
drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins for select
  to authenticated using (user_id = auth.uid() or public.is_admin());

-- players: you see yourself, the admin sees the roster
drop policy if exists players_select on public.players;
drop policy if exists players_insert on public.players;
drop policy if exists players_update on public.players;
drop policy if exists players_delete on public.players;

create policy players_select on public.players for select
  to authenticated using (user_id = auth.uid() or public.is_admin());
create policy players_insert on public.players for insert
  to authenticated with check (user_id = auth.uid());
create policy players_update on public.players for update
  to authenticated using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
create policy players_delete on public.players for delete
  to authenticated using (public.is_admin());

-- folders: visible only if granted to you (or you're the admin)
drop policy if exists folders_select on public.folders;
drop policy if exists folders_write  on public.folders;

create policy folders_select on public.folders for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = folders.id
        and pa.player_id = public.current_player_id()
    )
  );
create policy folders_write on public.folders for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- folder_pages: same rule, via the parent folder
drop policy if exists folder_pages_select on public.folder_pages;
drop policy if exists folder_pages_write  on public.folder_pages;

create policy folder_pages_select on public.folder_pages for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = folder_pages.folder_id
        and pa.player_id = public.current_player_id()
    )
  );
create policy folder_pages_write on public.folder_pages for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- player_access: you see your own grants, the admin sees and writes all
drop policy if exists player_access_select on public.player_access;
drop policy if exists player_access_write  on public.player_access;

create policy player_access_select on public.player_access for select
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );
create policy player_access_write on public.player_access for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- evidence: granted-folder rule, plus NULL folder meaning "open to everyone"
drop policy if exists evidence_select on public.evidence;
drop policy if exists evidence_write  on public.evidence;

create policy evidence_select on public.evidence for select
  to authenticated using (
    public.is_admin()
    or folder_id is null
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = evidence.folder_id
        and pa.player_id = public.current_player_id()
    )
  );
create policy evidence_write on public.evidence for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- pins + threads: strictly your own board
drop policy if exists pins_select on public.pins;
drop policy if exists pins_write  on public.pins;

create policy pins_select on public.pins for select
  to authenticated using (player_id = public.current_player_id());
create policy pins_write on public.pins for all
  to authenticated using (player_id = public.current_player_id())
  with check (player_id = public.current_player_id());

drop policy if exists pin_connections_select on public.pin_connections;
drop policy if exists pin_connections_write  on public.pin_connections;

create policy pin_connections_select on public.pin_connections for select
  to authenticated using (player_id = public.current_player_id());
create policy pin_connections_write on public.pin_connections for all
  to authenticated using (player_id = public.current_player_id())
  with check (player_id = public.current_player_id());

-- ---------------------------------------------------------------------------
-- 6. Storage — one public bucket for dossier scans and evidence photos
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('dossier', 'dossier', true)
on conflict (id) do update set public = true;

drop policy if exists dossier_public_read  on storage.objects;
drop policy if exists dossier_admin_write  on storage.objects;
drop policy if exists dossier_player_write on storage.objects;
drop policy if exists dossier_player_purge on storage.objects;

-- Anyone can read (the bucket is public, so images render without signed URLs)
create policy dossier_public_read on storage.objects for select
  using (bucket_id = 'dossier');

-- The admin can write anywhere in the bucket
create policy dossier_admin_write on storage.objects for all
  to authenticated
  using (bucket_id = 'dossier' and public.is_admin())
  with check (bucket_id = 'dossier' and public.is_admin());

-- Players may only write under players/<their-uid>/
create policy dossier_player_write on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'dossier'
    and (storage.foldername(name))[1] = 'players'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy dossier_player_purge on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'dossier'
    and (storage.foldername(name))[1] = 'players'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 7. Clean out the v1 dummy rows that have no account behind them
-- ---------------------------------------------------------------------------

delete from public.players where user_id is null;

-- ============================================================================
-- 8. MAKE YOURSELF THE ADMIN  ← the one thing you must edit
--
--    Sign in to the app once first (so the account exists), then run:
-- ============================================================================

insert into public.admins (user_id, note)
select id, 'game manager'
from auth.users
where email = 'anikruthim@gmail.com'      -- << change if you use another address
on conflict (user_id) do nothing;

-- Check it worked — this should return one row:
--   select * from public.admins;
