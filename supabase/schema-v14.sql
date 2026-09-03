-- ============================================================================
-- Mystery Nights — phase 14
--
-- The entrance is the game manager's to set.
--
-- v13 put the theme on the storyline, which settles it for anyone playing a
-- case. The front door is the gap: somebody who has not joined anything yet
-- has no storyline to read a theme from, and that is exactly the screen that
-- matters most — it is the first thing anyone sees, and at a hosted event it
-- is what is on the projector before the night starts.
--
-- Leaving that to each browser's own preference means the entrance is
-- whatever the last person clicked. So it moves here: one row, one column,
-- writable only by an admin, readable by everyone including a visitor who has
-- never signed in.
--
-- The resolution order becomes:
--
--   the case's theme, if you are on a case   (storylines.theme, v13)
--   the house setting, if you are not        (this file)
--   'noir'
--
-- A player has no say in either, which is the point.
--
-- Run AFTER schema-v13.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The table
--
-- One row, forced. A settings table that can grow a second row grows one
-- eventually, and then every read needs to know which is the real one — so
-- the primary key is a constant and the check constraint pins it.
-- ---------------------------------------------------------------------------

create table if not exists public.app_settings (
  id            boolean primary key default true,
  landing_theme text not null default 'noir',
  updated_at    timestamptz not null default now(),
  updated_by    uuid references auth.users (id) on delete set null,
  constraint app_settings_singleton check (id)
);

alter table public.app_settings
  drop constraint if exists app_settings_landing_theme_check;

alter table public.app_settings
  add constraint app_settings_landing_theme_check
  check (landing_theme in ('noir', 'cyber_cia'));

comment on table public.app_settings is
  'House settings, one row. Readable by anyone — an entrance nobody can see '
  'is not an entrance — and writable only by an admin.';

insert into public.app_settings (id) values (true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Policies
--
-- SELECT is deliberately open to anon as well as authenticated. The landing
-- page is rendered before anyone signs in, and there is nothing here worth
-- hiding: it is which of two backgrounds to draw.
-- ---------------------------------------------------------------------------

alter table public.app_settings enable row level security;

drop policy if exists app_settings_select on public.app_settings;
drop policy if exists app_settings_write  on public.app_settings;

create policy app_settings_select on public.app_settings
  for select
  using (true);

-- One policy for insert, update and delete. is_admin() reads the admins
-- table, which the app cannot write to — adding yourself stays a deliberate
-- SQL step, so this cannot be escalated from a browser.
create policy app_settings_write on public.app_settings
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Table privileges
--
-- RLS narrows what a role may see; it cannot grant a role access it never
-- had. These are usually created for you by Supabase's default privileges,
-- but stating them means this file works the same whether it is run from the
-- dashboard, psql, or the CLI — and a front door nobody can read is a
-- particularly confusing failure, because it silently falls back to the
-- browser's cookie and looks like the control room being ignored.
-- ---------------------------------------------------------------------------

grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;
