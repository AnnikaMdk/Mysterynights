-- ============================================================================
-- Mystery Nights — phase 9
--
-- A case that runs itself.
--
-- Until now every folder, scene and lock reached a desk because a game manager
-- flipped a switch, and the narration between them was read aloud by a person
-- in the room. This puts both of those in the storyline, so a group on a call
-- with nobody spare can play the whole thing.
--
-- A storyline gets an ordered list of BEATS. Each beat is a moment in the
-- night: some words to read, and the things that arrive with them. A beat
-- fires when its trigger is met —
--
--   start                 the moment the case opens
--   elapsed               N minutes after the case opened
--   lock_solved           when anyone on the case opens a given lock
--   accusation_revealed   when the answers go on the table
--
-- and firing it releases whatever is attached to it, to the whole case.
--
-- Two rules this file keeps:
--
-- Nothing here can be triggered from a browser. advance_session() decides for
-- itself whether a trigger is met, by reading the clock and the lock progress;
-- a client may only ask it to look. Calling it early, often, or from three
-- tabs at once changes nothing — every beat fires once per case, ever.
--
-- And a case only runs itself if it was started that way. sessions.auto_run
-- is off by default, so every existing manager-run case carries on exactly as
-- it is and the Control Room switches still work.
--
-- Run AFTER schema-v7.sql (and v8 if you needed it). Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Does this case run itself?
-- ---------------------------------------------------------------------------

alter table public.sessions
  add column if not exists auto_run boolean not null default false;

comment on column public.sessions.auto_run is
  'The case releases its own beats and needs no game manager.';

-- ---------------------------------------------------------------------------
-- 2. The beats
-- ---------------------------------------------------------------------------

create table if not exists public.storyline_beats (
  id           uuid primary key default gen_random_uuid(),
  storyline_id uuid not null references public.storylines (id) on delete cascade,
  sort_order   integer not null default 0,

  -- What the players read when it lands. This is the slide.
  title        text not null default '',
  narration    text not null default '',

  trigger_kind text not null default 'elapsed'
    check (trigger_kind in ('start', 'elapsed', 'lock_solved', 'accusation_revealed')),
  -- for 'elapsed': minutes since the case opened
  trigger_minutes integer,
  -- for 'lock_solved': which lock
  trigger_lock_id uuid references public.locks (id) on delete cascade,

  -- Beats can also move the ending along.
  opens_accusation boolean not null default false,

  -- A way out of a dead end. Without a manager there is nobody to open a lock
  -- by hand for a group that has run out of attempts, so a case can pair a
  -- lock_solved beat with a later timed one that hands over the same material
  -- in defeat. Whichever fires first marks the other as spent, so the night
  -- never delivers both.
  supersedes_beat_id uuid references public.storyline_beats (id) on delete set null,

  created_at   timestamptz not null default now()
);

create index if not exists storyline_beats_order_idx
  on public.storyline_beats (storyline_id, sort_order);

-- What arrives with a beat. Three tables rather than one polymorphic column,
-- so each keeps a real foreign key.
create table if not exists public.beat_folder_releases (
  beat_id   uuid not null references public.storyline_beats (id) on delete cascade,
  folder_id uuid not null references public.folders (id) on delete cascade,
  primary key (beat_id, folder_id)
);

create table if not exists public.beat_plan_releases (
  beat_id       uuid not null references public.storyline_beats (id) on delete cascade,
  floor_plan_id uuid not null references public.floor_plans (id) on delete cascade,
  primary key (beat_id, floor_plan_id)
);

create table if not exists public.beat_lock_releases (
  beat_id uuid not null references public.storyline_beats (id) on delete cascade,
  lock_id uuid not null references public.locks (id) on delete cascade,
  primary key (beat_id, lock_id)
);

-- Which beats a case has already had. Also the record of when, which is what
-- the players' screens read to know there is something new to show them.
create table if not exists public.session_beats (
  session_id uuid not null references public.sessions (id) on delete cascade,
  beat_id    uuid not null references public.storyline_beats (id) on delete cascade,
  fired_at   timestamptz not null default now(),
  primary key (session_id, beat_id)
);

create index if not exists session_beats_fired_idx
  on public.session_beats (session_id, fired_at);

-- ---------------------------------------------------------------------------
-- 3. Advancing a case
--
-- Safe to call from anywhere, by anyone on the case, as often as you like.
-- ---------------------------------------------------------------------------

create or replace function public.advance_session(p_session_id uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
  v_beat    public.storyline_beats;
  v_minutes numeric;
  v_fired   integer := 0;
  v_due     boolean;
  v_players integer;
  v_filed   integer;
begin
  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    return 0;
  end if;

  -- Only the people on the case, or the manager, may move it along.
  if not public.is_admin()
     and v_session.id is distinct from public.current_session_id() then
    raise exception 'That is not your case.';
  end if;

  -- A manager-run case is the manager's to pace.
  if not v_session.auto_run then
    return 0;
  end if;

  v_minutes := extract(epoch from (now() - v_session.created_at)) / 60.0;

  for v_beat in
    select b.*
    from public.storyline_beats b
    where b.storyline_id = v_session.storyline_id
      and not exists (
        select 1 from public.session_beats sb
        where sb.session_id = p_session_id and sb.beat_id = b.id
      )
    order by b.sort_order, b.created_at
  loop
    v_due := case v_beat.trigger_kind
      when 'start' then true
      when 'elapsed' then v_minutes >= coalesce(v_beat.trigger_minutes, 0)
      when 'lock_solved' then exists (
        -- Anyone on the case opening it counts. The board is shared, so the
        -- story should not wait on each player to repeat the same work.
        select 1
        from public.player_lock_progress g
        join public.players p on p.id = g.player_id
        where g.lock_id = v_beat.trigger_lock_id
          and g.solved
          and p.current_session_id = p_session_id
      )
      when 'accusation_revealed' then
        v_session.accusation_stage in ('revealed', 'settled')
      else false
    end;

    -- Skip, don't stop. Order is presentation only: what a beat actually
    -- depends on is enforced by its trigger, since a lock cannot be solved
    -- before an earlier beat releases it. Stopping at the first beat not due
    -- would make a group who cracked a lock early sit and wait for a clock.
    continue when not v_due;

    insert into public.session_access (session_id, folder_id)
    select p_session_id, r.folder_id
    from public.beat_folder_releases r
    where r.beat_id = v_beat.id
    on conflict do nothing;

    insert into public.session_floor_plan_access (session_id, floor_plan_id)
    select p_session_id, r.floor_plan_id
    from public.beat_plan_releases r
    where r.beat_id = v_beat.id
    on conflict do nothing;

    insert into public.session_lock_access (session_id, lock_id)
    select p_session_id, r.lock_id
    from public.beat_lock_releases r
    where r.beat_id = v_beat.id
    on conflict do nothing;

    if v_beat.opens_accusation and v_session.accusation_stage = 'closed' then
      update public.sessions
      set accusation_stage = 'open'
      where id = p_session_id;
      v_session.accusation_stage := 'open';
    end if;

    insert into public.session_beats (session_id, beat_id)
    values (p_session_id, v_beat.id)
    on conflict do nothing;

    -- Spend the beat this one replaces, so the pair can never both land.
    if v_beat.supersedes_beat_id is not null then
      insert into public.session_beats (session_id, beat_id)
      values (p_session_id, v_beat.supersedes_beat_id)
      on conflict do nothing;
    end if;

    v_fired := v_fired + 1;
  end loop;

  -- The ending, with nobody in the room to call it.
  --
  -- Reveal once everybody still on the case has written something down. That
  -- is the same condition a manager waits for, and it cannot be rushed by one
  -- player because it counts the whole roster.
  if v_session.accusation_stage = 'open' then
    select count(*) into v_players
    from public.players where current_session_id = p_session_id;

    select count(*) into v_filed
    from public.accusations where session_id = p_session_id;

    if v_players > 0 and v_filed >= v_players then
      update public.sessions set accusation_stage = 'revealed'
      where id = p_session_id;
      v_session.accusation_stage := 'revealed';
    end if;
  end if;

  -- And settle once the last lock is open, which is where the manager was
  -- told to settle it by hand. Same rule, same order.
  if v_session.accusation_stage = 'revealed'
     and exists (
       select 1
       from public.storyline_beats b
       join public.player_lock_progress g on g.lock_id = b.trigger_lock_id
       join public.players p on p.id = g.player_id
       where b.storyline_id = v_session.storyline_id
         and b.trigger_kind = 'lock_solved'
         and g.solved
         and p.current_session_id = p_session_id
     )
     and not exists (
       -- every lock this storyline releases has been opened by somebody
       select 1
       from public.beat_lock_releases r
       join public.storyline_beats b on b.id = r.beat_id
       where b.storyline_id = v_session.storyline_id
         and not exists (
           select 1
           from public.player_lock_progress g
           join public.players p on p.id = g.player_id
           where g.lock_id = r.lock_id
             and g.solved
             and p.current_session_id = p_session_id
         )
     )
  then
    perform public.settle_case_auto(p_session_id);
  end if;

  return v_fired;
end;
$$;

grant execute on function public.advance_session(uuid) to authenticated;

-- settle_case() is admin-only by design. This is the same work, reachable by
-- a case that has no admin, and callable no other way — it is not granted to
-- anybody and only advance_session() ever calls it.
create or replace function public.settle_case_auto(p_session_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_culprit uuid;
begin
  select sol.culprit_folder_id into v_culprit
  from public.sessions s
  join public.storyline_solutions sol on sol.storyline_id = s.storyline_id
  where s.id = p_session_id;

  update public.accusations a
  set was_correct = case
        when v_culprit is null or a.suspect_folder_id is null then null
        else a.suspect_folder_id = v_culprit
      end,
      updated_at = now()
  where a.session_id = p_session_id;

  update public.sessions
  set accusation_stage = 'settled'
  where id = p_session_id;
end;
$$;

revoke all on function public.settle_case_auto(uuid) from public, authenticated, anon;

-- ---------------------------------------------------------------------------
-- 4. Starting a case that runs itself
-- ---------------------------------------------------------------------------

create or replace function public.start_session(
  p_storyline_id uuid,
  p_name         text default null,
  p_auto_run     boolean default false
)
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

  insert into public.sessions (storyline_id, name, join_code, created_by, auto_run)
  values (
    p_storyline_id,
    coalesce(nullif(p_name, ''), 'New case'),
    public.generate_join_code(),
    v_me,
    coalesce(p_auto_run, false)
  )
  returning * into v_fresh;

  insert into public.session_members (session_id, player_id)
  values (v_fresh.id, v_me)
  on conflict do nothing;

  update public.players set current_session_id = v_fresh.id where id = v_me;

  -- The opening beat should already be on the desk when they arrive.
  perform public.advance_session(v_fresh.id);

  return v_fresh;
end;
$$;

grant execute on function public.start_session(uuid, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. RLS
-- ---------------------------------------------------------------------------

alter table public.storyline_beats       enable row level security;
alter table public.beat_folder_releases  enable row level security;
alter table public.beat_plan_releases    enable row level security;
alter table public.beat_lock_releases    enable row level security;
alter table public.session_beats         enable row level security;

-- A beat's narration is only ever read after it has fired, so a player cannot
-- read ahead and find out what is coming.
drop policy if exists storyline_beats_select on public.storyline_beats;
create policy storyline_beats_select on public.storyline_beats for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_beats sb
      where sb.beat_id = storyline_beats.id
        and sb.session_id = public.current_session_id()
    )
  );

drop policy if exists storyline_beats_write on public.storyline_beats;
create policy storyline_beats_write on public.storyline_beats for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- The release lists are the shape of what is coming. Admin only; the player
-- learns what a beat brought by seeing it land on the desk.
drop policy if exists beat_folder_releases_all on public.beat_folder_releases;
create policy beat_folder_releases_all on public.beat_folder_releases for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists beat_plan_releases_all on public.beat_plan_releases;
create policy beat_plan_releases_all on public.beat_plan_releases for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists beat_lock_releases_all on public.beat_lock_releases;
create policy beat_lock_releases_all on public.beat_lock_releases for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- You can see which beats your own case has had.
drop policy if exists session_beats_select on public.session_beats;
create policy session_beats_select on public.session_beats for select
  to authenticated using (
    public.is_admin() or session_id = public.current_session_id()
  );

-- Only advance_session() writes here, and it is SECURITY DEFINER.
drop policy if exists session_beats_write on public.session_beats;
create policy session_beats_write on public.session_beats for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Realtime — a beat landing has to reach every desk without a refresh
-- ---------------------------------------------------------------------------

alter table public.session_beats replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.session_beats;
exception when duplicate_object then null;
end $$;
