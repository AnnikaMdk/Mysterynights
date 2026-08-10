-- ============================================================================
-- Mystery Nights — phase 3
--
-- Storylines, play-sessions, and a shared pinboard.
--
--   * storylines — several cases, authored independently
--   * sessions   — a group playing one storyline, with a join code.
--                  The session IS the board: one corkboard per session, so the
--                  same storyline can be run again with a clean board.
--   * files are released to a whole session at once, not per player
--   * a player's storyline choice is locked once made; only you can move them
--
-- Run AFTER schema.sql and schema-v2.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Storylines
-- ---------------------------------------------------------------------------

create table if not exists public.storylines (
  id              uuid primary key default gen_random_uuid(),
  title           text not null default 'Untitled case',
  blurb           text,
  cover_image_url text,
  is_published    boolean not null default false,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now()
);

comment on column public.storylines.is_published is
  'Unpublished storylines are invisible to players and cannot be started.';

alter table public.folders
  add column if not exists storyline_id uuid references public.storylines (id) on delete cascade;

create index if not exists folders_storyline_idx on public.folders (storyline_id, sort_order);

-- ---------------------------------------------------------------------------
-- 2. Sessions — one group, one storyline, one board
-- ---------------------------------------------------------------------------

create table if not exists public.sessions (
  id           uuid primary key default gen_random_uuid(),
  storyline_id uuid not null references public.storylines (id) on delete cascade,
  name         text not null default 'New case',
  join_code    text not null unique,
  status       text not null default 'open' check (status in ('open', 'closed')),
  created_by   uuid references public.players (id) on delete set null,
  created_at   timestamptz not null default now()
);

create table if not exists public.session_members (
  session_id uuid not null references public.sessions (id) on delete cascade,
  player_id  uuid not null references public.players (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (session_id, player_id)
);

create index if not exists session_members_player_idx on public.session_members (player_id);

-- Files released to a whole session at once. Replaces player_access.
create table if not exists public.session_access (
  session_id uuid not null references public.sessions (id) on delete cascade,
  folder_id  uuid not null references public.folders (id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (session_id, folder_id)
);

-- Which case a player is currently in. Locked once set (see the trigger below).
alter table public.players
  add column if not exists current_session_id uuid references public.sessions (id) on delete set null;

-- ---------------------------------------------------------------------------
-- 3. The board moves from the player to the session
-- ---------------------------------------------------------------------------

alter table public.pins
  add column if not exists session_id uuid references public.sessions (id) on delete cascade,
  add column if not exists created_by uuid references public.players (id) on delete set null;

alter table public.pin_connections
  add column if not exists session_id uuid references public.sessions (id) on delete cascade,
  add column if not exists created_by uuid references public.players (id) on delete set null;

create index if not exists pins_session_idx            on public.pins (session_id);
create index if not exists pin_connections_session_idx on public.pin_connections (session_id);

-- ---------------------------------------------------------------------------
-- 4. Helpers
-- ---------------------------------------------------------------------------

create or replace function public.current_session_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.current_session_id from public.players p where p.user_id = auth.uid() limit 1;
$$;

grant execute on function public.current_session_id() to anon, authenticated;

-- Short, unambiguous join codes: no O/0, no I/1.
create or replace function public.generate_join_code()
returns text
language plpgsql
volatile
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    candidate := '';
    for i in 1..6 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.sessions s where s.join_code = candidate);
  end loop;
  return candidate;
end;
$$;

-- "Locked once chosen": a player can set their case once. Only an admin
-- can move them afterwards.
create or replace function public.lock_session_choice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.current_session_id is not null
     and new.current_session_id is distinct from old.current_session_id
     and not public.is_admin() then
    raise exception 'Your case is already assigned. Ask the game manager to move you.';
  end if;
  return new;
end;
$$;

drop trigger if exists players_lock_session on public.players;
create trigger players_lock_session
  before update on public.players
  for each row execute function public.lock_session_choice();

-- ---------------------------------------------------------------------------
-- 5. Starting and joining a case
--
-- Both are SECURITY DEFINER: joining needs to look a session up by code
-- before you're a member of it, which RLS would otherwise forbid. Doing it
-- in here also stops anyone probing for valid codes.
-- ---------------------------------------------------------------------------

create or replace function public.start_session(p_storyline_id uuid, p_name text default null)
returns public.sessions
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me      uuid := public.current_player_id();
  v_current uuid;
  v_fresh   public.sessions;
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  select current_session_id into v_current from public.players where id = v_me;
  if v_current is not null and not public.is_admin() then
    raise exception 'You are already in a case.';
  end if;

  if not exists (
    select 1 from public.storylines s
    where s.id = p_storyline_id and (s.is_published or public.is_admin())
  ) then
    raise exception 'That storyline is not available.';
  end if;

  insert into public.sessions (storyline_id, name, join_code, created_by)
  values (
    p_storyline_id,
    coalesce(nullif(p_name, ''), 'New case'),
    public.generate_join_code(),
    v_me
  )
  returning * into v_fresh;

  insert into public.session_members (session_id, player_id)
  values (v_fresh.id, v_me)
  on conflict do nothing;

  update public.players set current_session_id = v_fresh.id where id = v_me;

  return v_fresh;
end;
$$;

create or replace function public.join_session(p_code text)
returns public.sessions
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me      uuid := public.current_player_id();
  v_current uuid;
  v_target  public.sessions;
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  select current_session_id into v_current from public.players where id = v_me;
  if v_current is not null and not public.is_admin() then
    raise exception 'You are already in a case.';
  end if;

  select * into v_target
  from public.sessions
  where join_code = upper(trim(p_code));

  if v_target.id is null then
    raise exception 'No case with that code.';
  end if;
  if v_target.status <> 'open' then
    raise exception 'That case is closed.';
  end if;

  insert into public.session_members (session_id, player_id)
  values (v_target.id, v_me)
  on conflict do nothing;

  update public.players set current_session_id = v_target.id where id = v_me;

  return v_target;
end;
$$;

grant execute on function public.start_session(uuid, text) to authenticated;
grant execute on function public.join_session(text)        to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Migrate what's already there
--
-- Existing folders become one storyline, and everyone lands in one session
-- together — which is the shared board you asked for.
-- ---------------------------------------------------------------------------

-- Locals are v_ prefixed: a variable named session_id would shadow the column
-- of the same name, and "where session_id is null" would then compare the
-- variable to itself rather than filtering the table.
do $$
declare
  v_story_id   uuid;
  v_session_id uuid;
begin
  if exists (select 1 from public.folders where storyline_id is null) then

    select id into v_story_id from public.storylines where title = 'The Long Hour';
    if v_story_id is null then
      insert into public.storylines (title, blurb, is_published, sort_order)
      values (
        'The Long Hour',
        'Somebody moved the hands. Everything else follows from that.',
        true,
        1
      )
      returning id into v_story_id;
    end if;

    update public.folders set storyline_id = v_story_id where storyline_id is null;

    select id into v_session_id from public.sessions where name = 'Case 001';
    if v_session_id is null then
      insert into public.sessions (storyline_id, name, join_code)
      values (v_story_id, 'Case 001', public.generate_join_code())
      returning id into v_session_id;
    end if;

    -- everyone into the first case
    insert into public.session_members (session_id, player_id)
    select v_session_id, p.id from public.players p
    on conflict do nothing;

    update public.players set current_session_id = v_session_id
    where current_session_id is null;

    -- per-player grants become one set of session grants
    insert into public.session_access (session_id, folder_id)
    select distinct v_session_id, pa.folder_id from public.player_access pa
    on conflict do nothing;

    -- every existing pin and thread joins that one board
    update public.pins            set session_id = v_session_id where session_id is null;
    update public.pin_connections set session_id = v_session_id where session_id is null;
  end if;
end $$;

-- Backfill authorship from the old owner column where we still can.
update public.pins            set created_by = player_id where created_by is null;
update public.pin_connections set created_by = player_id where created_by is null;

-- ---------------------------------------------------------------------------
-- 7. RLS
-- ---------------------------------------------------------------------------

alter table public.storylines      enable row level security;
alter table public.sessions        enable row level security;
alter table public.session_members enable row level security;
alter table public.session_access  enable row level security;

-- storylines: players see published ones (they have to pick); admin writes
drop policy if exists storylines_select on public.storylines;
drop policy if exists storylines_write  on public.storylines;
create policy storylines_select on public.storylines for select
  to authenticated using (is_published or public.is_admin());
create policy storylines_write on public.storylines for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- sessions: you can see the one you're in; admin sees all.
-- Joining by code goes through join_session(), which bypasses this.
drop policy if exists sessions_select on public.sessions;
drop policy if exists sessions_write  on public.sessions;
create policy sessions_select on public.sessions for select
  to authenticated using (public.is_admin() or id = public.current_session_id());
create policy sessions_write on public.sessions for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- session_members: see who else is on your board
drop policy if exists session_members_select on public.session_members;
drop policy if exists session_members_write  on public.session_members;
create policy session_members_select on public.session_members for select
  to authenticated using (public.is_admin() or session_id = public.current_session_id());
create policy session_members_write on public.session_members for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- session_access: what's been released to your case
drop policy if exists session_access_select on public.session_access;
drop policy if exists session_access_write  on public.session_access;
create policy session_access_select on public.session_access for select
  to authenticated using (public.is_admin() or session_id = public.current_session_id());
create policy session_access_write on public.session_access for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- folders / pages / evidence now hang off the session's grants
drop policy if exists folders_select on public.folders;
create policy folders_select on public.folders for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_access sa
      where sa.folder_id = folders.id
        and sa.session_id = public.current_session_id()
    )
  );

drop policy if exists folder_pages_select on public.folder_pages;
create policy folder_pages_select on public.folder_pages for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_access sa
      where sa.folder_id = folder_pages.folder_id
        and sa.session_id = public.current_session_id()
    )
  );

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
  );

-- the board: everyone in the session shares it
drop policy if exists pins_select on public.pins;
drop policy if exists pins_write  on public.pins;
create policy pins_select on public.pins for select
  to authenticated using (public.is_admin() or session_id = public.current_session_id());
create policy pins_write on public.pins for all
  to authenticated using (public.is_admin() or session_id = public.current_session_id())
  with check (public.is_admin() or session_id = public.current_session_id());

drop policy if exists pin_connections_select on public.pin_connections;
drop policy if exists pin_connections_write  on public.pin_connections;
create policy pin_connections_select on public.pin_connections for select
  to authenticated using (public.is_admin() or session_id = public.current_session_id());
create policy pin_connections_write on public.pin_connections for all
  to authenticated using (public.is_admin() or session_id = public.current_session_id())
  with check (public.is_admin() or session_id = public.current_session_id());

-- players: you also need to see the names of the people on your board
drop policy if exists players_select on public.players;
create policy players_select on public.players for select
  to authenticated using (
    user_id = auth.uid()
    or public.is_admin()
    or (
      current_session_id is not null
      and current_session_id = public.current_session_id()
    )
  );

-- ---------------------------------------------------------------------------
-- 8. Realtime — the shared board has to move for everyone at once
-- ---------------------------------------------------------------------------

alter table public.pins            replica identity full;
alter table public.pin_connections replica identity full;
alter table public.session_access  replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.pins;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.pin_connections;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.session_access;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 9. Check it landed
-- ---------------------------------------------------------------------------

-- select title, is_published from public.storylines;
-- select name, join_code, status from public.sessions;
-- select p.name, s.name as case from public.players p
--   left join public.sessions s on s.id = p.current_session_id;
