-- ============================================================================
-- Mystery Nights — phase 29
--
-- The request desk.
--
-- Until now a case only ever handed things to a team: a beat fires and a
-- folder lands. This is the other direction. A team can go and ASK for
-- something — a medical record pulled, a suspension looked into, a warrant
-- against a locker — and the Agency answers yes or no.
--
-- Everything they can ask for is written in advance. There is no free text
-- and nothing is adjudicated at the table: the author sets out the menu, says
-- which entries are granted, writes the answer each one gets, and attaches to
-- a granted entry whatever it releases. A refusal is as authored as a grant,
-- because a refusal is content — it tells a team the question was a real one
-- and the Agency would rather not.
--
-- Two rules carried over from the rest of the case:
--
--   NOTHING IS READABLE BEFORE IT IS ASKED. storyline_requests holds the
--   answers, so it has no player SELECT policy at all. A team sees the menu
--   through request_menu(), which returns labels and nothing else until a
--   request has actually been made. Otherwise the dropdown would quietly
--   contain the solution to arc five.
--
--   THE ANSWER IS PER TEAM, not per player. One player asking answers it for
--   the room, exactly like a lock or an interview.
--
-- Run AFTER schema-v28.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The menu
-- ---------------------------------------------------------------------------

create table if not exists public.storyline_requests (
  id           uuid primary key default gen_random_uuid(),
  storyline_id uuid not null references public.storylines (id) on delete cascade,
  -- What the dropdown says. Written as a team would say it out loud.
  label        text not null,
  -- Whether the Agency does it.
  is_granted   boolean not null default false,
  -- What comes back, either way. On a grant this is the finding; on a refusal
  -- it is the reason, and it is the only thing they get.
  response     text not null default '',
  -- Entries that make no sense yet stay off the menu until their beat has
  -- fired. Null means the request is on the menu from the first minute.
  available_from_beat_id uuid references public.storyline_beats (id) on delete set null,
  -- A follow-up: off the menu until the request it depends on has been made.
  -- Asking for the logs from a night only makes sense once somebody has been
  -- told there was anything wrong with it.
  requires_request_id uuid references public.storyline_requests (id) on delete set null,
  sort_order   integer not null default 0
);

create index if not exists storyline_requests_storyline_idx
  on public.storyline_requests (storyline_id, sort_order);

comment on table public.storyline_requests is
  'The preset things a team may ask the Agency for. Holds the answers, so it '
  'is never readable by a player: request_menu() is the only way in.';

-- What a granted request hands over. Same three shapes a beat can release.
create table if not exists public.request_folder_releases (
  request_id uuid not null references public.storyline_requests (id) on delete cascade,
  folder_id  uuid not null references public.folders (id) on delete cascade,
  primary key (request_id, folder_id)
);

create table if not exists public.request_lock_releases (
  request_id uuid not null references public.storyline_requests (id) on delete cascade,
  lock_id    uuid not null references public.locks (id) on delete cascade,
  primary key (request_id, lock_id)
);

create table if not exists public.request_device_releases (
  request_id uuid not null references public.storyline_requests (id) on delete cascade,
  device_id  uuid not null references public.devices (id) on delete cascade,
  primary key (request_id, device_id)
);


-- ---------------------------------------------------------------------------
-- 2. What a team has asked
-- ---------------------------------------------------------------------------

create table if not exists public.session_requests (
  session_id   uuid not null references public.sessions (id) on delete cascade,
  request_id   uuid not null references public.storyline_requests (id) on delete cascade,
  asked_by     uuid references public.players (id) on delete set null,
  asked_at     timestamptz not null default now(),
  -- Copied at the moment of asking. A case can be re-authored mid-night; what
  -- a team was told should not change under them afterwards.
  was_granted  boolean not null,
  response     text not null,
  primary key (session_id, request_id)
);

create index if not exists session_requests_session_idx
  on public.session_requests (session_id, asked_at);


-- ---------------------------------------------------------------------------
-- 3. Row security
--
-- The menu and its releases are the game manager's. The log is the team's,
-- and only through the functions below does anything move between them.
-- ---------------------------------------------------------------------------

alter table public.storyline_requests      enable row level security;
alter table public.request_folder_releases enable row level security;
alter table public.request_lock_releases   enable row level security;
alter table public.request_device_releases enable row level security;
alter table public.session_requests        enable row level security;

drop policy if exists storyline_requests_manager_all on public.storyline_requests;
create policy storyline_requests_manager_all on public.storyline_requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists request_folder_releases_manager_all on public.request_folder_releases;
create policy request_folder_releases_manager_all on public.request_folder_releases
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists request_lock_releases_manager_all on public.request_lock_releases;
create policy request_lock_releases_manager_all on public.request_lock_releases
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists request_device_releases_manager_all on public.request_device_releases;
create policy request_device_releases_manager_all on public.request_device_releases
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- A team may read its own log, and that is all. There is deliberately no
-- insert policy: submit_request() writes it.
drop policy if exists session_requests_read on public.session_requests;
create policy session_requests_read on public.session_requests
  for select to authenticated
  using (public.is_admin() or session_id = public.current_session_id());


-- ---------------------------------------------------------------------------
-- 4. The menu, as a team sees it
--
-- Labels only, until a thing has been asked. An entry whose beat has not
-- fired is not on the list at all.
-- ---------------------------------------------------------------------------

drop function if exists public.request_menu();

create or replace function public.request_menu()
returns table (
  request_id uuid,
  label      text,
  answered   boolean,
  granted    boolean,  -- null until answered
  response   text,     -- null until answered
  asked_at   timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select s.id as session_id, s.storyline_id
    from public.sessions s
    where s.id = public.current_session_id()
  )
  select r.id,
         r.label,
         sr.request_id is not null,
         sr.was_granted,
         sr.response,
         sr.asked_at
  from public.storyline_requests r
  join me on r.storyline_id = me.storyline_id
  left join public.session_requests sr
    on sr.request_id = r.id and sr.session_id = me.session_id
  where (
      r.available_from_beat_id is null
      or exists (
        select 1 from public.session_beats sb
        where sb.session_id = me.session_id
          and sb.beat_id = r.available_from_beat_id
      )
    )
    and (
      r.requires_request_id is null
      or exists (
        select 1 from public.session_requests prev
        where prev.session_id = me.session_id
          and prev.request_id = r.requires_request_id
      )
    )
  order by r.sort_order, r.label;
$$;

grant execute on function public.request_menu() to authenticated;


-- ---------------------------------------------------------------------------
-- 5. Asking
-- ---------------------------------------------------------------------------

create or replace function public.submit_request(p_request_id uuid)
returns table (ok boolean, granted boolean, message text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me      uuid := public.current_player_id();
  v_session public.sessions;
  v_req     public.storyline_requests;
  v_prev    public.session_requests;
begin
  select * into v_session from public.sessions where id = public.current_session_id();
  if v_me is null or v_session.id is null then
    raise exception 'You are not on a case.';
  end if;

  select * into v_req from public.storyline_requests where id = p_request_id;
  if not found or v_req.storyline_id is distinct from v_session.storyline_id then
    raise exception 'No such request.';
  end if;

  -- An entry whose beat has not fired is not on the menu, so it cannot be
  -- asked for by guessing an id either.
  if v_req.available_from_beat_id is not null and not exists (
    select 1 from public.session_beats sb
    where sb.session_id = v_session.id
      and sb.beat_id = v_req.available_from_beat_id
  ) then
    raise exception 'That is not something you can ask for yet.';
  end if;

  if v_req.requires_request_id is not null and not exists (
    select 1 from public.session_requests prev
    where prev.session_id = v_session.id
      and prev.request_id = v_req.requires_request_id
  ) then
    raise exception 'That is not something you can ask for yet.';
  end if;

  -- Asking twice is not an error. It returns what they were told the first
  -- time, which is also what the page shows in their log.
  select * into v_prev
  from public.session_requests
  where session_id = v_session.id and request_id = p_request_id;

  if found then
    return query select true, v_prev.was_granted, v_prev.response;
    return;
  end if;

  insert into public.session_requests
    (session_id, request_id, asked_by, was_granted, response)
  values (v_session.id, p_request_id, v_me, v_req.is_granted, v_req.response)
  on conflict do nothing;

  if v_req.is_granted then
    insert into public.session_access (session_id, folder_id)
    select v_session.id, fr.folder_id
    from public.request_folder_releases fr
    where fr.request_id = p_request_id
    on conflict do nothing;

    insert into public.session_lock_access (session_id, lock_id)
    select v_session.id, lr.lock_id
    from public.request_lock_releases lr
    where lr.request_id = p_request_id
    on conflict do nothing;

    insert into public.session_device_access (session_id, device_id)
    select v_session.id, dr.device_id
    from public.request_device_releases dr
    where dr.request_id = p_request_id
    on conflict do nothing;
  end if;

  return query select true, v_req.is_granted, v_req.response;
end;
$$;

grant execute on function public.submit_request(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 6. Putting a case back to the top clears what was asked
--
-- restart_session() from v28, with the request log added.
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
  update public.sessions
     set interview_round = 1, interview_picks_this_round = null
   where id = p_session_id;

  delete from public.player_lock_progress
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );
  delete from public.player_lock_attempts
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );
  delete from public.player_hotspot_attempts
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );
  delete from public.player_device_progress
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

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
-- Check it worked
-- ---------------------------------------------------------------------------
-- select label, is_granted from public.storyline_requests order by sort_order;
-- As a player: select * from public.request_menu();
-- As a player: select * from public.submit_request('<id>');
