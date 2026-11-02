-- ============================================================================
-- Mystery Nights — phase 65
--
-- Phase 2, part 1: one list of things, and one way to say a room has one.
-- See docs/architecture/05-phase-2-8-plan.md, phase 2.
--
-- Today a file, a lock, a device and a scene each have their own access
-- tables: seven of them, saying the same thing. This adds:
--
--   * story_items          every file, lock, device and scene, under its
--                          own id. No second id to keep in step.
--   * session_item_access  what a room has been given.
--   * player_item_access   what one player has been given.
--   * can_see_item()       the one rule the policies will use from here on.
--
-- Nothing reads the new tables yet. The old ones stay the truth: triggers
-- copy every change on them into the new ones, so the two cannot drift.
-- Policies move over one table at a time, in later files.
--
-- Also: restarting a room now empties its bag (problem 5 in
-- docs/architecture/03-database-workflow.md).
--
-- Run AFTER schema-v63.sql (v64 is the Indian themes and does not matter
-- here). Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. The tables
-- ---------------------------------------------------------------------------

create table if not exists public.story_items (
  -- The module row's own id: a folder's, a lock's, a device's, a scene's.
  id          uuid primary key,
  -- Null only if the row itself belongs to no case.
  story_id    uuid references public.storylines (id) on delete cascade,
  module_id   text not null check (module_id in ('files', 'locks', 'devices', 'scenes')),
  -- The module's own kind: 'person', 'keypad', 'phone', 'scene', ...
  kind        text not null,
  title       text not null,
  place_id    uuid references public.places (id) on delete set null,
  carryable   boolean not null default false,
  sort_order  integer not null default 0
);

create index if not exists story_items_story_module
  on public.story_items (story_id, module_id);
create index if not exists story_items_place
  on public.story_items (place_id) where place_id is not null;

create table if not exists public.session_item_access (
  session_id uuid not null references public.sessions (id) on delete cascade,
  item_id    uuid not null references public.story_items (id) on delete cascade,
  granted_at timestamptz not null default now(),
  -- Who gave it: 'beat:<id>', 'request:<id>', 'manager'. Empty while the
  -- old tables are the truth, because they never recorded it.
  granted_by text,
  primary key (session_id, item_id)
);

create table if not exists public.player_item_access (
  player_id  uuid not null references public.players (id) on delete cascade,
  item_id    uuid not null references public.story_items (id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (player_id, item_id)
);

create index if not exists session_item_access_item on public.session_item_access (item_id);
create index if not exists player_item_access_item  on public.player_item_access (item_id);


-- ---------------------------------------------------------------------------
-- 2. Who may read them
--
-- Nobody writes these directly. The triggers below do, as the owner.
-- ---------------------------------------------------------------------------

alter table public.story_items         enable row level security;
alter table public.session_item_access enable row level security;
alter table public.player_item_access  enable row level security;

-- Released to your room, released to you, or you are the game manager.
create or replace function public.can_see_item(p_item uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
      or exists (select 1 from public.session_item_access a
                  where a.item_id = p_item
                    and a.session_id = (select public.current_session_id()))
      or exists (select 1 from public.player_item_access a
                  where a.item_id = p_item
                    and a.player_id = (select public.current_player_id()));
$$;

revoke all on function public.can_see_item(uuid) from public;
grant execute on function public.can_see_item(uuid) to authenticated;

drop policy if exists story_items_select on public.story_items;
create policy story_items_select on public.story_items for select
  to authenticated using (public.can_see_item(id));

drop policy if exists session_item_access_select on public.session_item_access;
create policy session_item_access_select on public.session_item_access for select
  to authenticated using (
    public.is_admin() or session_id = (select public.current_session_id())
  );

drop policy if exists player_item_access_select on public.player_item_access;
create policy player_item_access_select on public.player_item_access for select
  to authenticated using (
    public.is_admin() or player_id = (select public.current_player_id())
  );

grant select on public.story_items, public.session_item_access, public.player_item_access
  to authenticated;


-- ---------------------------------------------------------------------------
-- 3. Keep story_items in step with the four module tables
--
-- One function for all four. The table passes its module id, and the kind to
-- use when it has no kind column of its own (scenes).
-- ---------------------------------------------------------------------------

create or replace function public.story_items_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  j jsonb;
begin
  if tg_op = 'DELETE' then
    delete from public.story_items where id = old.id;
    return old;
  end if;

  j := to_jsonb(new);
  insert into public.story_items as i
    (id, story_id, module_id, kind, title, place_id, carryable, sort_order)
  values (
    new.id,
    (j ->> 'storyline_id')::uuid,
    tg_argv[0],
    coalesce(j ->> 'kind', tg_argv[1]),
    coalesce(j ->> 'title', j ->> 'label', ''),
    (j ->> 'place_id')::uuid,
    coalesce((j ->> 'carryable')::boolean, false),
    coalesce((j ->> 'sort_order')::integer, 0)
  )
  on conflict (id) do update set
    story_id   = excluded.story_id,
    module_id  = excluded.module_id,
    kind       = excluded.kind,
    title      = excluded.title,
    place_id   = excluded.place_id,
    carryable  = excluded.carryable,
    sort_order = excluded.sort_order;
  return new;
end;
$$;

drop trigger if exists folders_story_items on public.folders;
create trigger folders_story_items
  after insert or update or delete on public.folders
  for each row execute function public.story_items_sync('files', 'file');

drop trigger if exists locks_story_items on public.locks;
create trigger locks_story_items
  after insert or update or delete on public.locks
  for each row execute function public.story_items_sync('locks', 'lock');

drop trigger if exists devices_story_items on public.devices;
create trigger devices_story_items
  after insert or update or delete on public.devices
  for each row execute function public.story_items_sync('devices', 'device');

drop trigger if exists floor_plans_story_items on public.floor_plans;
create trigger floor_plans_story_items
  after insert or update or delete on public.floor_plans
  for each row execute function public.story_items_sync('scenes', 'scene');


-- ---------------------------------------------------------------------------
-- 4. Copy every grant and withdrawal on the seven old tables
--
-- One function for all seven. The table passes the name of its item column,
-- and whether it is a room's table or a player's.
-- ---------------------------------------------------------------------------

create or replace function public.item_access_mirror()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  j      jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_item uuid  := (j ->> tg_argv[0])::uuid;
begin
  if tg_argv[1] = 'session' then
    if tg_op = 'DELETE' then
      delete from public.session_item_access
       where session_id = (j ->> 'session_id')::uuid and item_id = v_item;
    else
      insert into public.session_item_access (session_id, item_id, granted_at)
      values ((j ->> 'session_id')::uuid, v_item, (j ->> 'granted_at')::timestamptz)
      on conflict do nothing;
    end if;
  else
    if tg_op = 'DELETE' then
      delete from public.player_item_access
       where player_id = (j ->> 'player_id')::uuid and item_id = v_item;
    else
      insert into public.player_item_access (player_id, item_id, granted_at)
      values ((j ->> 'player_id')::uuid, v_item, (j ->> 'granted_at')::timestamptz)
      on conflict do nothing;
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists session_access_mirror on public.session_access;
create trigger session_access_mirror
  after insert or delete on public.session_access
  for each row execute function public.item_access_mirror('folder_id', 'session');

drop trigger if exists session_lock_access_mirror on public.session_lock_access;
create trigger session_lock_access_mirror
  after insert or delete on public.session_lock_access
  for each row execute function public.item_access_mirror('lock_id', 'session');

drop trigger if exists session_device_access_mirror on public.session_device_access;
create trigger session_device_access_mirror
  after insert or delete on public.session_device_access
  for each row execute function public.item_access_mirror('device_id', 'session');

drop trigger if exists session_floor_plan_access_mirror on public.session_floor_plan_access;
create trigger session_floor_plan_access_mirror
  after insert or delete on public.session_floor_plan_access
  for each row execute function public.item_access_mirror('floor_plan_id', 'session');

drop trigger if exists player_access_mirror on public.player_access;
create trigger player_access_mirror
  after insert or delete on public.player_access
  for each row execute function public.item_access_mirror('folder_id', 'player');

drop trigger if exists player_lock_access_mirror on public.player_lock_access;
create trigger player_lock_access_mirror
  after insert or delete on public.player_lock_access
  for each row execute function public.item_access_mirror('lock_id', 'player');

drop trigger if exists player_floor_plan_access_mirror on public.player_floor_plan_access;
create trigger player_floor_plan_access_mirror
  after insert or delete on public.player_floor_plan_access
  for each row execute function public.item_access_mirror('floor_plan_id', 'player');


-- ---------------------------------------------------------------------------
-- 5. Fill them from what is there now
-- ---------------------------------------------------------------------------

insert into public.story_items (id, story_id, module_id, kind, title, place_id, carryable, sort_order)
select id, storyline_id, 'files', kind, title, place_id, carryable, sort_order from public.folders
union all
select id, storyline_id, 'locks', kind, title, place_id, carryable, sort_order from public.locks
union all
select id, storyline_id, 'devices', kind, label, place_id, carryable, sort_order from public.devices
union all
select id, storyline_id, 'scenes', 'scene', title, place_id, false, sort_order from public.floor_plans
on conflict (id) do nothing;

insert into public.session_item_access (session_id, item_id, granted_at)
select session_id, folder_id, granted_at from public.session_access
union all select session_id, lock_id, granted_at from public.session_lock_access
union all select session_id, device_id, granted_at from public.session_device_access
union all select session_id, floor_plan_id, granted_at from public.session_floor_plan_access
on conflict do nothing;

insert into public.player_item_access (player_id, item_id, granted_at)
select player_id, folder_id, granted_at from public.player_access
union all select player_id, lock_id, granted_at from public.player_lock_access
union all select player_id, floor_plan_id, granted_at from public.player_floor_plan_access
on conflict do nothing;


-- ---------------------------------------------------------------------------
-- 6. Restart empties the bag
--
-- schema-v56's function, with the bag added. The new access tables need no
-- line here: emptying the old ones empties them through the triggers.
-- ---------------------------------------------------------------------------

create or replace function public.restart_session(p_session_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can restart a case.';
  end if;

  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    raise exception 'No such case.';
  end if;

  delete from public.session_access            where session_id = p_session_id;
  delete from public.session_floor_plan_access where session_id = p_session_id;
  delete from public.session_lock_access       where session_id = p_session_id;
  delete from public.session_device_access     where session_id = p_session_id;
  delete from public.session_interview_picks   where session_id = p_session_id;
  delete from public.session_requests          where session_id = p_session_id;
  -- The bag came in v62 and was never added here, so a restarted team kept
  -- what they had carried.
  delete from public.session_bag               where session_id = p_session_id;

  update public.sessions
     set interview_round = 1,
         interview_picks_allowed = 1
   where id = p_session_id;

  -- Everything personal that belongs to this room: locks, tries, scenes,
  -- devices, the phone's locked note, and what each person in the interview
  -- room remembers being asked.
  perform public.clear_player_progress(p.id)
  from public.players p
  where p.current_session_id = p_session_id;

  delete from public.accusations  where session_id = p_session_id;
  update public.sessions set accusation_stage = 'closed' where id = p_session_id;

  delete from public.session_ready where session_id = p_session_id;
  delete from public.session_beats where session_id = p_session_id;

  -- Pins and threads are deliberately untouched: that is their thinking.

  perform public.advance_session(p_session_id);
end;
$$;
grant execute on function public.restart_session(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it: both counts should be 0.
--
--   select count(*) from (
--     select session_id, folder_id from session_access
--     union all select session_id, lock_id from session_lock_access
--     union all select session_id, device_id from session_device_access
--     union all select session_id, floor_plan_id from session_floor_plan_access
--     except select session_id, item_id from session_item_access) x;
--
--   select count(*) from (
--     select session_id, item_id from session_item_access
--     except (select session_id, folder_id from session_access
--     union all select session_id, lock_id from session_lock_access
--     union all select session_id, device_id from session_device_access
--     union all select session_id, floor_plan_id from session_floor_plan_access)) x;
-- ---------------------------------------------------------------------------
