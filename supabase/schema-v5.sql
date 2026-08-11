-- ============================================================================
-- Mystery Nights — phase 5
--
-- The Blackout Room floor plan: a searchable scene with hidden hotspots.
--
--   * floor_plans mirrors folders — belongs to a storyline, released to a
--     session (the group) or a player (a personal override), same as files.
--   * floor_plan_hotspots holds which spot is correct and what each spot
--     says back. That is never sent to a player's browser directly — a
--     client that could read is_correct in the network tab could read the
--     answer before ever clicking. Two things enforce that:
--       - floor_plan_hotspots itself has no player SELECT policy at all.
--         Only the admin can read it directly.
--       - floor_plan_hotspots_public is a view with the correctness and
--         response columns dropped, for drawing the clickable regions.
--       - search_hotspot() is SECURITY DEFINER: it looks up the real row
--         itself, decides right/wrong, records the attempt, and returns
--         only the response text and a boolean. That's the only path a
--         player has to find out what a hotspot says.
--   * player_hotspot_attempts is the log this reads from, and what backs
--     the manager's "who found it" view — pacing stays a manual call, this
--     table never unlocks anything by itself.
--
-- Run AFTER schema-v3.sql, schema-v3b.sql and schema-v4.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Floor plans
-- ---------------------------------------------------------------------------

create table if not exists public.floor_plans (
  id           uuid primary key default gen_random_uuid(),
  storyline_id uuid references public.storylines (id) on delete cascade,
  title        text not null default 'Untitled scene',
  description  text,
  image_url    text,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists floor_plans_storyline_idx on public.floor_plans (storyline_id, sort_order);

-- Group release, same shape as session_access.
create table if not exists public.session_floor_plan_access (
  session_id    uuid not null references public.sessions (id) on delete cascade,
  floor_plan_id uuid not null references public.floor_plans (id) on delete cascade,
  granted_at    timestamptz not null default now(),
  primary key (session_id, floor_plan_id)
);

-- Personal override, same shape as player_access.
create table if not exists public.player_floor_plan_access (
  player_id     uuid not null references public.players (id) on delete cascade,
  floor_plan_id uuid not null references public.floor_plans (id) on delete cascade,
  granted_at    timestamptz not null default now(),
  primary key (player_id, floor_plan_id)
);

-- ---------------------------------------------------------------------------
-- 2. Hotspots — the answer key. Never selectable by a player directly.
-- ---------------------------------------------------------------------------

create table if not exists public.floor_plan_hotspots (
  id            uuid primary key default gen_random_uuid(),
  floor_plan_id uuid not null references public.floor_plans (id) on delete cascade,
  label         text not null default 'Untitled spot',
  -- Percentages of the image, 0-100, so the region scales with the image
  -- instead of being pinned to one pixel size.
  x             double precision not null default 50,
  y             double precision not null default 50,
  w             double precision not null default 10,
  h             double precision not null default 10,
  is_correct    boolean not null default false,
  response_text text not null default 'Nothing here.',
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists floor_plan_hotspots_plan_idx
  on public.floor_plan_hotspots (floor_plan_id, sort_order);

-- At most one correct hotspot per scene — a puzzle with two right answers by
-- accident is a bug, not a design choice.
create unique index if not exists floor_plan_hotspots_one_correct_idx
  on public.floor_plan_hotspots (floor_plan_id)
  where is_correct;

-- What a player sees: the clickable regions, none of the answer.
create or replace view public.floor_plan_hotspots_public as
  select id, floor_plan_id, label, x, y, w, h, sort_order
  from public.floor_plan_hotspots;

-- ---------------------------------------------------------------------------
-- 3. The attempt log
-- ---------------------------------------------------------------------------

create table if not exists public.player_hotspot_attempts (
  id            uuid primary key default gen_random_uuid(),
  player_id     uuid not null references public.players (id) on delete cascade,
  session_id    uuid references public.sessions (id) on delete set null,
  floor_plan_id uuid not null references public.floor_plans (id) on delete cascade,
  hotspot_id    uuid not null references public.floor_plan_hotspots (id) on delete cascade,
  was_correct   boolean not null,
  created_at    timestamptz not null default now()
);

create index if not exists player_hotspot_attempts_player_idx
  on public.player_hotspot_attempts (player_id, floor_plan_id);
create index if not exists player_hotspot_attempts_plan_idx
  on public.player_hotspot_attempts (floor_plan_id);

-- ---------------------------------------------------------------------------
-- 4. search_hotspot() — the only way a player learns what a spot says
-- ---------------------------------------------------------------------------

create or replace function public.search_hotspot(p_hotspot_id uuid)
returns table (is_correct boolean, response_text text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me    uuid := public.current_player_id();
  v_spot  public.floor_plan_hotspots;
  v_ok    boolean;
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  select * into v_spot
  from public.floor_plan_hotspots h
  where h.id = p_hotspot_id;

  if v_spot.id is null then
    raise exception 'No such hotspot.';
  end if;

  -- The scene has to actually be released to this player, the same rule
  -- floor_plans_select enforces for reading the scene at all. Checked again
  -- here because this function runs as its owner and bypasses RLS.
  v_ok := public.is_admin() or exists (
    select 1 from public.session_floor_plan_access sa
    where sa.floor_plan_id = v_spot.floor_plan_id
      and sa.session_id = public.current_session_id()
  ) or exists (
    select 1 from public.player_floor_plan_access pa
    where pa.floor_plan_id = v_spot.floor_plan_id
      and pa.player_id = v_me
  );

  if not v_ok then
    raise exception 'This scene has not been released to you.';
  end if;

  insert into public.player_hotspot_attempts
    (player_id, session_id, floor_plan_id, hotspot_id, was_correct)
  values
    (v_me, public.current_session_id(), v_spot.floor_plan_id, v_spot.id, v_spot.is_correct);

  return query select v_spot.is_correct, v_spot.response_text;
end;
$$;

grant execute on function public.search_hotspot(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. RLS
-- ---------------------------------------------------------------------------

alter table public.floor_plans                 enable row level security;
alter table public.session_floor_plan_access    enable row level security;
alter table public.player_floor_plan_access     enable row level security;
alter table public.floor_plan_hotspots          enable row level security;
alter table public.player_hotspot_attempts      enable row level security;

-- floor_plans: released to you (group or personal), or you're the admin
drop policy if exists floor_plans_select on public.floor_plans;
drop policy if exists floor_plans_write  on public.floor_plans;
create policy floor_plans_select on public.floor_plans for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_floor_plan_access sa
      where sa.floor_plan_id = floor_plans.id
        and sa.session_id = public.current_session_id()
    )
    or exists (
      select 1 from public.player_floor_plan_access pa
      where pa.floor_plan_id = floor_plans.id
        and pa.player_id = public.current_player_id()
    )
  );
create policy floor_plans_write on public.floor_plans for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists session_floor_plan_access_select on public.session_floor_plan_access;
drop policy if exists session_floor_plan_access_write  on public.session_floor_plan_access;
create policy session_floor_plan_access_select on public.session_floor_plan_access for select
  to authenticated using (
    public.is_admin() or session_id = public.current_session_id()
  );
create policy session_floor_plan_access_write on public.session_floor_plan_access for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists player_floor_plan_access_select on public.player_floor_plan_access;
drop policy if exists player_floor_plan_access_write  on public.player_floor_plan_access;
create policy player_floor_plan_access_select on public.player_floor_plan_access for select
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );
create policy player_floor_plan_access_write on public.player_floor_plan_access for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- floor_plan_hotspots: admin only. Players read floor_plan_hotspots_public
-- instead, and PostgREST honours the base table's RLS for views owned by the
-- same role, so the view needs its own grant rather than a policy.
drop policy if exists floor_plan_hotspots_select on public.floor_plan_hotspots;
drop policy if exists floor_plan_hotspots_write  on public.floor_plan_hotspots;
create policy floor_plan_hotspots_select on public.floor_plan_hotspots for select
  to authenticated using (public.is_admin());
create policy floor_plan_hotspots_write on public.floor_plan_hotspots for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

alter view public.floor_plan_hotspots_public set (security_invoker = on);
grant select on public.floor_plan_hotspots_public to authenticated;

-- player_hotspot_attempts: you see your own, admin sees all. Nobody but the
-- SECURITY DEFINER function writes here.
drop policy if exists player_hotspot_attempts_select on public.player_hotspot_attempts;
create policy player_hotspot_attempts_select on public.player_hotspot_attempts for select
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );

-- ---------------------------------------------------------------------------
-- 6. Realtime — a release should land on the desk the same way a folder does
-- ---------------------------------------------------------------------------

alter table public.session_floor_plan_access replica identity full;
alter table public.player_floor_plan_access   replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.session_floor_plan_access;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.player_floor_plan_access;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 7. Dummy scene — five hotspots, one correct, so there's something to click
--    before the real art and copy go in.
-- ---------------------------------------------------------------------------

do $$
declare
  v_story_id uuid;
  v_plan_id  uuid;
begin
  select id into v_story_id from public.storylines order by sort_order limit 1;
  if v_story_id is null then
    return; -- nothing to attach the dummy scene to yet
  end if;

  select id into v_plan_id from public.floor_plans where title = 'The Blackout Room';
  if v_plan_id is null then
    insert into public.floor_plans (storyline_id, title, description, sort_order)
    values (
      v_story_id,
      'The Blackout Room',
      'A hand-drawn floor plan of the club, back when it still had a stage.',
      1
    )
    returning id into v_plan_id;

    insert into public.floor_plan_hotspots
      (floor_plan_id, label, x, y, w, h, is_correct, response_text, sort_order)
    values
      (v_plan_id, 'Bar counter',   18, 70, 22, 16, false,
       'You search behind the bar... nothing but empty bottles.', 1),
      (v_plan_id, 'Storage room',  78, 22, 18, 20, false,
       'Crates of glassware. Dust everywhere. No notebook.', 2),
      (v_plan_id, 'Backstage',     50, 15, 20, 16, false,
       'Old costumes, a broken mic stand. Somebody left in a hurry.', 3),
      (v_plan_id, 'Dot''s office', 78, 68, 20, 18, true,
       'Taped under the bottom drawer — a notebook, water-stained but legible.', 4),
      (v_plan_id, 'Alley door',    15, 20, 16, 14, false,
       'Just a door. Cold air and a dead cigarette on the step.', 5);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 8. Check it worked
-- ---------------------------------------------------------------------------

-- select title from public.floor_plans;
-- select label, is_correct from public.floor_plan_hotspots order by sort_order;
-- select p.name, fp.title, a.was_correct, a.created_at
--   from public.player_hotspot_attempts a
--   join public.players p on p.id = a.player_id
--   join public.floor_plans fp on fp.id = a.floor_plan_id
--   order by a.created_at desc;
