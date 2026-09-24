-- ============================================================================
-- Mystery Nights — phase 25
--
-- Devices: evidence you operate rather than look at.
--
-- A seized handset with its chats and its call log, and a laptop that wants a
-- password before it shows you anything.
--
-- The laptop is the reason this file is shaped the way it is. Its emails and
-- files are the payoff of a puzzle, so they follow the rule the rest of the
-- schema keeps: the answer never reaches a browser. device_emails and
-- device_files have NO player select policy at all. Players read them only
-- through open_device(), which is security definer and re-checks access
-- itself — bypassing RLS is the point of that function, so it cannot lean on
-- RLS to do the checking for it.
--
-- The phone opens on contact, but its contents come back through the same
-- function. One code path for "what is on this device" is worth more than the
-- few policies it saves, and it means a phone can be given a passcode later
-- by setting one column and changing nothing else.
--
-- Run AFTER schema-v24.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- The device itself
-- ---------------------------------------------------------------------------

create table if not exists public.devices (
  id           uuid primary key default gen_random_uuid(),
  storyline_id uuid references public.storylines (id) on delete cascade,
  kind         text not null default 'phone' check (kind in ('phone', 'laptop')),
  label        text not null default 'Untitled device',
  owner_name   text,
  -- Shown on the lock screen above the password field. The pretext for the
  -- puzzle: "Property of R. Vance", a sticky note, whatever the case wants.
  lock_hint    text,
  -- NULL means it opens on contact. Never selectable by a player: the
  -- devices_public view below is what they read, and it does not carry this.
  password     text,
  case_sensitive boolean not null default false,
  max_attempts integer not null default 5,
  -- What the laptop says once it lets you in. Optional flavour.
  success_text text,
  failure_text text not null default 'That is not the password.',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

comment on column public.devices.password is
  'Never leaves the server. Compared inside unlock_device() and nowhere else.';

-- ---------------------------------------------------------------------------
-- Phone contents
-- ---------------------------------------------------------------------------

create table if not exists public.device_threads (
  id           uuid primary key default gen_random_uuid(),
  device_id    uuid not null references public.devices (id) on delete cascade,
  contact_name text not null default 'Unknown',
  -- The number or handle under the name, as a phone would show it.
  contact_meta text,
  sort_order   integer not null default 0
);

create table if not exists public.device_messages (
  id         uuid primary key default gen_random_uuid(),
  thread_id  uuid not null references public.device_threads (id) on delete cascade,
  -- true  = they sent it (arrives left, grey)
  -- false = the device's owner sent it (right, accent)
  is_them    boolean not null default true,
  body       text not null default '',
  -- Free text rather than a timestamp: a case may want "Tue 23:14", "LAST
  -- SEEN", or nothing at all, and none of that is arithmetic.
  sent_label text,
  sort_order integer not null default 0
);

create table if not exists public.device_calls (
  id             uuid primary key default gen_random_uuid(),
  device_id      uuid not null references public.devices (id) on delete cascade,
  contact_name   text not null default 'Unknown',
  contact_meta   text,
  direction      text not null default 'in'
                 check (direction in ('in', 'out', 'missed')),
  duration_label text,
  called_label   text,
  sort_order     integer not null default 0
);

-- ---------------------------------------------------------------------------
-- Laptop contents — no player select policy on either of these
-- ---------------------------------------------------------------------------

create table if not exists public.device_emails (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null references public.devices (id) on delete cascade,
  from_name   text not null default 'Unknown sender',
  from_addr   text,
  to_addr     text,
  subject     text not null default '(no subject)',
  body        text,
  sent_label  text,
  unread      boolean not null default false,
  sort_order  integer not null default 0
);

create table if not exists public.device_files (
  id         uuid primary key default gen_random_uuid(),
  device_id  uuid not null references public.devices (id) on delete cascade,
  -- The folder it sits in. One level only: a file explorer with a tree in it
  -- is a file explorer, not a clue.
  folder     text not null default 'Documents',
  name       text not null default 'untitled.txt',
  kind       text not null default 'doc'
             check (kind in ('doc', 'image', 'sheet')),
  body       text,
  image_url  text,
  size_label text,
  sort_order integer not null default 0
);

-- ---------------------------------------------------------------------------
-- Release, and one player's progress against a locked device
-- ---------------------------------------------------------------------------

create table if not exists public.session_device_access (
  session_id uuid not null references public.sessions (id) on delete cascade,
  device_id  uuid not null references public.devices (id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (session_id, device_id)
);

create table if not exists public.player_device_progress (
  player_id      uuid not null references public.players (id) on delete cascade,
  device_id      uuid not null references public.devices (id) on delete cascade,
  attempts_used  integer not null default 0,
  extra_attempts integer not null default 0,
  unlocked       boolean not null default false,
  unlocked_at    timestamptz,
  last_guess     text,
  updated_at     timestamptz not null default now(),
  primary key (player_id, device_id)
);

create index if not exists devices_storyline_idx      on public.devices (storyline_id, sort_order);
create index if not exists device_threads_device_idx  on public.device_threads (device_id, sort_order);
create index if not exists device_messages_thread_idx on public.device_messages (thread_id, sort_order);
create index if not exists device_calls_device_idx    on public.device_calls (device_id, sort_order);
create index if not exists device_emails_device_idx   on public.device_emails (device_id, sort_order);
create index if not exists device_files_device_idx    on public.device_files (device_id, folder, sort_order);

-- ---------------------------------------------------------------------------
-- What a player may read directly: that a device exists, and nothing in it.
-- ---------------------------------------------------------------------------

create or replace view public.devices_public
with (security_invoker = true)
as
select d.id, d.storyline_id, d.kind, d.label, d.owner_name, d.lock_hint,
       (d.password is not null) as is_locked,
       d.max_attempts, d.sort_order, d.created_at
from public.devices d;

grant select on public.devices_public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.devices                enable row level security;
alter table public.device_threads         enable row level security;
alter table public.device_messages        enable row level security;
alter table public.device_calls           enable row level security;
alter table public.device_emails          enable row level security;
alter table public.device_files           enable row level security;
alter table public.session_device_access  enable row level security;
alter table public.player_device_progress enable row level security;

-- devices: a player may see that one has been released to their case. The
-- password column never reaches them because devices_public is what the app
-- selects, and this policy exists so that view resolves for them at all.
drop policy if exists devices_read          on public.devices;
drop policy if exists devices_manager_write on public.devices;
create policy devices_read on public.devices for select
  using (
    public.is_admin() or exists (
      select 1 from public.session_device_access sa
      where sa.device_id = devices.id
        and sa.session_id = (select public.current_session_id())
    )
  );
create policy devices_manager_write on public.devices for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- Every content table is admin-only. Players reach them through open_device()
-- and by no other route. Written as a loop because the five policies are
-- identical and a hand-copied set is where the one typo hides.
do $$
declare t text;
begin
  foreach t in array array[
    'device_threads', 'device_messages', 'device_calls',
    'device_emails', 'device_files'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_manager_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (public.is_admin()) with check (public.is_admin())',
      t || '_manager_all', t);
  end loop;
end $$;

-- Release rows: readable by everyone on the case (Realtime honours RLS, and
-- the desk subscribes to this), writable only by the manager.
drop policy if exists session_device_access_read          on public.session_device_access;
drop policy if exists session_device_access_manager_write on public.session_device_access;
create policy session_device_access_read on public.session_device_access
  for select using (true);
create policy session_device_access_manager_write on public.session_device_access
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Progress: your own, or the manager's view of everyone's. Written only by
-- the functions below — there is no insert or update policy, deliberately.
drop policy if exists player_device_progress_read on public.player_device_progress;
create policy player_device_progress_read on public.player_device_progress
  for select to authenticated
  using (player_id = (select public.current_player_id()) or public.is_admin());

-- ---------------------------------------------------------------------------
-- open_device() — the only way in
--
-- Returns the device and everything this player is entitled to see on it. A
-- locked laptop comes back with locked = true and no contents at all: not
-- hidden inside the payload, absent from it.
-- ---------------------------------------------------------------------------

create or replace function public.open_device(p_device_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_me       uuid := public.current_player_id();
  v_device   public.devices;
  v_progress public.player_device_progress;
  v_admin    boolean := public.is_admin();
  v_released boolean;
  v_open     boolean;
  v_allowed  integer;
  v_out      jsonb;
begin
  select * into v_device from public.devices d where d.id = p_device_id;
  if v_device.id is null then
    raise exception 'No such device.';
  end if;

  v_released := v_admin or exists (
    select 1 from public.session_device_access sa
    where sa.device_id = v_device.id
      and sa.session_id = public.current_session_id()
  );

  if not v_released then
    raise exception 'This device has not been released to you.';
  end if;

  select * into v_progress
  from public.player_device_progress
  where player_id = v_me and device_id = v_device.id;

  -- No password at all, or this player has already signed in. The manager
  -- always sees inside, so a case can be checked before it is run.
  v_open := v_device.password is null or v_admin
            or coalesce(v_progress.unlocked, false);

  v_allowed := v_device.max_attempts + coalesce(v_progress.extra_attempts, 0);

  v_out := jsonb_build_object(
    'id',            v_device.id,
    'kind',          v_device.kind,
    'label',         v_device.label,
    'owner_name',    v_device.owner_name,
    'lock_hint',     v_device.lock_hint,
    'locked',        not v_open,
    'attempts_left', greatest(v_allowed - coalesce(v_progress.attempts_used, 0), 0),
    'success_text',  case when v_open then v_device.success_text else null end
  );

  if not v_open then
    return v_out;
  end if;

  return v_out || jsonb_build_object(
    'threads', coalesce((
      select jsonb_agg(to_jsonb(th) order by th.sort_order, th.contact_name)
      from (
        select t.id, t.contact_name, t.contact_meta, t.sort_order,
               coalesce((
                 select jsonb_agg(jsonb_build_object(
                          'id', m.id, 'is_them', m.is_them,
                          'body', m.body, 'sent_label', m.sent_label)
                        order by m.sort_order, m.id)
                 from public.device_messages m where m.thread_id = t.id
               ), '[]'::jsonb) as messages
        from public.device_threads t where t.device_id = v_device.id
      ) th
    ), '[]'::jsonb),

    'calls', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'contact_name', c.contact_name,
               'contact_meta', c.contact_meta, 'direction', c.direction,
               'duration_label', c.duration_label, 'called_label', c.called_label)
             order by c.sort_order, c.id)
      from public.device_calls c where c.device_id = v_device.id
    ), '[]'::jsonb),

    'emails', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'from_name', e.from_name, 'from_addr', e.from_addr,
               'to_addr', e.to_addr, 'subject', e.subject, 'body', e.body,
               'sent_label', e.sent_label, 'unread', e.unread)
             order by e.sort_order, e.id)
      from public.device_emails e where e.device_id = v_device.id
    ), '[]'::jsonb),

    'files', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', f.id, 'folder', f.folder, 'name', f.name, 'kind', f.kind,
               'body', f.body, 'image_url', f.image_url, 'size_label', f.size_label)
             order by f.folder, f.sort_order, f.name)
      from public.device_files f where f.device_id = v_device.id
    ), '[]'::jsonb)
  );
end;
$$;

grant execute on function public.open_device(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- unlock_device() — the sign-in screen
--
-- The same shape as try_lock(): spends an attempt, says how many are left,
-- and returns neither the password nor the contents. The caller re-reads the
-- device with open_device() once this says yes.
-- ---------------------------------------------------------------------------

create or replace function public.unlock_device(p_device_id uuid, p_guess text)
returns table (
  correct       boolean,
  attempts_left integer,
  message       text
)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me       uuid := public.current_player_id();
  v_device   public.devices;
  v_progress public.player_device_progress;
  v_allowed  integer;
  v_match    boolean;
  v_guess    text := coalesce(trim(p_guess), '');
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  select * into v_device from public.devices d where d.id = p_device_id;
  if v_device.id is null then
    raise exception 'No such device.';
  end if;

  if not (public.is_admin() or exists (
    select 1 from public.session_device_access sa
    where sa.device_id = v_device.id
      and sa.session_id = public.current_session_id()
  )) then
    raise exception 'This device has not been released to you.';
  end if;

  if v_device.password is null then
    return query select true, 0, 'This device is not locked.'::text;
    return;
  end if;

  insert into public.player_device_progress (player_id, device_id)
  values (v_me, v_device.id)
  on conflict (player_id, device_id) do nothing;

  select * into v_progress
  from public.player_device_progress
  where player_id = v_me and device_id = v_device.id;

  -- Already in: say so without spending anything.
  if v_progress.unlocked then
    return query select true, 0, coalesce(v_device.success_text, 'Signed in.')::text;
    return;
  end if;

  v_allowed := v_device.max_attempts + v_progress.extra_attempts;

  if v_progress.attempts_used >= v_allowed then
    return query
      select false, 0,
             'No attempts left. You''ll have to ask for another go.'::text;
    return;
  end if;

  v_match := case
    when v_device.case_sensitive then v_guess = trim(v_device.password)
    else lower(v_guess) = lower(trim(v_device.password))
  end;

  update public.player_device_progress
  set attempts_used = attempts_used + 1,
      last_guess    = v_guess,
      unlocked      = v_match,
      unlocked_at   = case when v_match then now() else unlocked_at end,
      updated_at    = now()
  where player_id = v_me and device_id = v_device.id
  returning * into v_progress;

  if v_match then
    return query select true,
                        greatest(v_allowed - v_progress.attempts_used, 0),
                        coalesce(v_device.success_text, 'Signed in.')::text;
  else
    return query select false,
                        greatest(v_allowed - v_progress.attempts_used, 0),
                        v_device.failure_text;
  end if;
end;
$$;

grant execute on function public.unlock_device(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Hand one player more tries. Admin only, and the check is inside, because
-- the function runs as its owner.
-- ---------------------------------------------------------------------------

create or replace function public.grant_device_attempts(
  p_player_id uuid,
  p_device_id uuid,
  p_extra     integer
)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  insert into public.player_device_progress (player_id, device_id, extra_attempts)
  values (p_player_id, p_device_id, greatest(p_extra, 0))
  on conflict (player_id, device_id) do update
    set extra_attempts = public.player_device_progress.extra_attempts
                         + greatest(p_extra, 0),
        updated_at = now();
end;
$$;

grant execute on function public.grant_device_attempts(uuid, uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime — releasing a device lands it on the desk with no refresh, the
-- same way a folder does.
-- ---------------------------------------------------------------------------

alter table public.session_device_access replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.session_device_access;
exception
  when duplicate_object then null;
end $$;
