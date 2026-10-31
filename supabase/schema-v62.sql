-- ============================================================================
-- Mystery Nights — phase 62
--
-- The map, the bag, and a switch for every tool.
--
-- This one file replaces schema-v59, v60 and v61. Those three are now empty
-- and do nothing, so there is no order to get wrong: run this, and only this.
-- It is safe to run more than once, and on a database where any of the old
-- three were run already.
--
--   * PLACES. A case can have a map picture and places on it. Files, scenes,
--     locks and devices can be put in a place; the rest stay on the desk. A
--     place can hold the interview rooms or the request desk, and can close
--     after a slide.
--   * THE BAG. A team can carry a few things the game manager has marked as
--     carryable, and open them from anywhere.
--   * FEATURES. Every tool a player sees can be switched on or off per case
--     in the Control Room. The switches live in one column,
--     storylines.features, as {"bag": true, "standings": false, ...}. A tool
--     missing from it uses the default written in src/lib/features.ts, so a
--     new tool never needs a new column.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. Places
-- ---------------------------------------------------------------------------

create table if not exists public.places (
  id             uuid primary key default gen_random_uuid(),
  storyline_id   uuid references public.storylines (id) on delete cascade,
  title          text not null,
  subtitle       text,
  image_url      text,
  -- Where the pin sits on the map picture, in percent from the top left.
  x              real not null default 50,
  y              real not null default 50,
  has_interviews boolean not null default false,
  has_requests   boolean not null default false,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now()
);

-- Locked from the moment it exists. Who may read it is set below.
alter table public.places enable row level security;

alter table public.places
  add column if not exists closes_after_beat_id uuid
  references public.storyline_beats (id) on delete set null;

create index if not exists places_storyline_idx
  on public.places (storyline_id, sort_order);

alter table public.folders
  add column if not exists place_id uuid references public.places (id) on delete set null;
alter table public.floor_plans
  add column if not exists place_id uuid references public.places (id) on delete set null;
alter table public.locks
  add column if not exists place_id uuid references public.places (id) on delete set null;
alter table public.devices
  add column if not exists place_id uuid references public.places (id) on delete set null;

-- A player may read the places of the case they are on (a case can be
-- played while it is unpublished), and of any published case. Only the game
-- manager writes them.
drop policy if exists places_select on public.places;
drop policy if exists places_write  on public.places;

create policy places_select on public.places for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.sessions se
      where se.id = public.current_session_id()
        and se.storyline_id = places.storyline_id
    )
    or exists (
      select 1 from public.storylines s
      where s.id = places.storyline_id
        and s.is_published
    )
  );

create policy places_write on public.places for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

grant all on public.places to authenticated;


-- ---------------------------------------------------------------------------
-- 2. The case's own settings
-- ---------------------------------------------------------------------------

alter table public.storylines add column if not exists map_image_url text;
alter table public.storylines add column if not exists bag_size integer not null default 3;
alter table public.storylines add column if not exists features jsonb not null default '{}'::jsonb;

-- schema-v61 kept the bag and pinboard switches in two columns of their own.
-- Carry anything already set there into features, once, and leave the old
-- columns alone: nothing reads them any more.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'storylines' and column_name = 'bag_enabled') then
    execute $q$
      update public.storylines
         set features = jsonb_build_object('bag', bag_enabled) || features
       where bag_enabled and not features ? 'bag'
    $q$;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'storylines' and column_name = 'pinboard_enabled') then
    execute $q$
      update public.storylines
         set features = jsonb_build_object('pinboard', pinboard_enabled) || features
       where pinboard_enabled and not features ? 'pinboard'
    $q$;
  end if;
end $$;

-- What a player's screens may know about the case they are on. Read through
-- this, not the storylines table, which a player cannot read while the case
-- is unpublished. Dropped first because an older copy returned other columns.
drop function if exists public.case_settings();
create function public.case_settings()
returns table (
  map_image_url text,
  bag_size      integer,
  features      jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  select st.map_image_url,
         coalesce(st.bag_size, 3),
         coalesce(st.features, '{}'::jsonb)
    from public.sessions se
    join public.storylines st on st.id = se.storyline_id
   where se.id = public.current_session_id();
$$;

revoke all on function public.case_settings() from public;
grant execute on function public.case_settings() to authenticated;


-- ---------------------------------------------------------------------------
-- 3. What can go in the bag
-- ---------------------------------------------------------------------------

alter table public.folders add column if not exists carryable boolean not null default false;
alter table public.locks   add column if not exists carryable boolean not null default false;
alter table public.devices add column if not exists carryable boolean not null default false;

-- The two views players read locks and devices through. A view can only gain
-- columns at its end, so the new ones go there. Dropped and made again
-- rather than replaced: an earlier file may have built either one with a
-- different set of columns, and Postgres will not replace a view with one
-- that has fewer.
drop view if exists public.locks_public;
create view public.locks_public as
  select l.id,
         l.storyline_id,
         l.title,
         l.prompt,
         l.image_url,
         l.kind,
         l.code_length,
         l.max_attempts,
         l.sort_order,
         l.place_id,
         l.carryable
  from public.locks l
  where public.is_admin()
     or exists (
       select 1 from public.session_lock_access sa
       where sa.lock_id = l.id
         and sa.session_id = public.current_session_id()
     )
     or exists (
       select 1 from public.player_lock_access pa
       where pa.lock_id = l.id
         and pa.player_id = public.current_player_id()
     );
alter view public.locks_public set (security_invoker = off);
grant select on public.locks_public to authenticated;

drop view if exists public.devices_public;
create view public.devices_public
with (security_invoker = true)
as
select d.id, d.storyline_id, d.kind, d.label, d.owner_name, d.lock_hint,
       (d.password is not null) as is_locked,
       d.max_attempts, d.sort_order, d.created_at,
       d.place_id,
       d.carryable
from public.devices d;
grant select on public.devices_public to anon, authenticated;


-- ---------------------------------------------------------------------------
-- 4. The bag
-- ---------------------------------------------------------------------------

create table if not exists public.session_bag (
  session_id uuid not null references public.sessions (id) on delete cascade,
  item_kind  text not null check (item_kind in ('folder', 'lock', 'device')),
  item_id    uuid not null,
  added_by   uuid references public.players (id) on delete set null,
  added_at   timestamptz not null default now(),
  primary key (session_id, item_kind, item_id)
);

alter table public.session_bag enable row level security;

-- Everyone on the case can see the bag. Nobody writes it directly: the two
-- functions below check the rules first.
drop policy if exists session_bag_select on public.session_bag;
create policy session_bag_select on public.session_bag for select
  to authenticated using (
    public.is_admin() or session_id = public.current_session_id()
  );

grant select on public.session_bag to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public' and tablename = 'session_bag'
     ) then
    alter publication supabase_realtime add table public.session_bag;
  end if;
end $$;

-- Refuses, with a sentence a player can read, when they are not on a case,
-- the case has no bag, the thing cannot be carried, it has not been released
-- to them, or the bag is full.
create or replace function public.bag_put(p_kind text, p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_session   uuid := public.current_session_id();
  v_player    uuid := public.current_player_id();
  v_storyline uuid;
  v_size      integer;
  v_on        boolean;
  v_count     integer;
  v_ok        boolean;
begin
  if v_session is null then
    raise exception 'You are not on a case.';
  end if;

  select s.storyline_id into v_storyline from public.sessions s where s.id = v_session;
  select coalesce(st.bag_size, 3), coalesce((st.features ->> 'bag')::boolean, false)
    into v_size, v_on
    from public.storylines st where st.id = v_storyline;

  if not coalesce(v_on, false) then
    raise exception 'This case has no bag.';
  end if;

  if p_kind = 'folder' then
    select f.carryable and (
             exists (select 1 from public.session_access a where a.folder_id = f.id and a.session_id = v_session)
          or exists (select 1 from public.player_access a where a.folder_id = f.id and a.player_id = v_player))
      into v_ok
      from public.folders f where f.id = p_item_id;
  elsif p_kind = 'lock' then
    select l.carryable and (
             exists (select 1 from public.session_lock_access a where a.lock_id = l.id and a.session_id = v_session)
          or exists (select 1 from public.player_lock_access a where a.lock_id = l.id and a.player_id = v_player))
      into v_ok
      from public.locks l where l.id = p_item_id;
  elsif p_kind = 'device' then
    select d.carryable and
             exists (select 1 from public.session_device_access a where a.device_id = d.id and a.session_id = v_session)
      into v_ok
      from public.devices d where d.id = p_item_id;
  else
    raise exception 'That cannot go in the bag.';
  end if;

  if not coalesce(v_ok, false) then
    raise exception 'That cannot go in the bag.';
  end if;

  -- Already in it: nothing to do, and not an error.
  if exists (select 1 from public.session_bag b
             where b.session_id = v_session and b.item_kind = p_kind and b.item_id = p_item_id) then
    return;
  end if;

  select count(*) into v_count from public.session_bag b where b.session_id = v_session;
  if v_count >= v_size then
    raise exception 'The bag is full. Take something out first.';
  end if;

  insert into public.session_bag (session_id, item_kind, item_id, added_by)
  values (v_session, p_kind, p_item_id, v_player);
end;
$$;

create or replace function public.bag_take(p_kind text, p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  delete from public.session_bag b
   where b.session_id = public.current_session_id()
     and b.item_kind = p_kind
     and b.item_id = p_item_id;
end;
$$;

revoke all on function public.bag_put(text, uuid)  from public;
revoke all on function public.bag_take(text, uuid) from public;
grant execute on function public.bag_put(text, uuid)  to authenticated;
grant execute on function public.bag_take(text, uuid) to authenticated;
