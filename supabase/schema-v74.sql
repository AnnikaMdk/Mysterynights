-- ============================================================================
-- Mystery Nights — phase 74
--
-- Phase 8, part 2: the timeline, the first module built on the engine.
-- See docs/architecture/05-phase-2-8-plan.md, phase 8.
--
-- A team is given some moments from the case, shuffled, and puts them in
-- the order they happened. The game manager writes the moments, each with
-- its place in the true order and, if the time is to be shown, its time.
--
-- Built only from what the engine gives every module (schema-v65 to v73),
-- with no edit to any engine function:
--
--   * its things are in story_items, so the slides, requests and rules hand
--     a timeline out like anything else, and can_see_item() guards it;
--   * finishing it is an event, timeline.completed (or timeline.failed), so
--     a story's rules can wait on it;
--   * its points are rows in session_points, under source 'timeline', with
--     the number from the case's scoring ("timeline", 10 if not set);
--   * it clears its own tries when a room restarts, through restart_count.
--
-- The true order never reaches a browser. Players read the moments through
-- timeline_events_public, which has no order in it, and send their answer to
-- submit_timeline(), which says only how many are out of place.
--
-- Run AFTER schema-v73.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. The tables
-- ---------------------------------------------------------------------------

create table if not exists public.timelines (
  id           uuid primary key default gen_random_uuid(),
  storyline_id uuid references public.storylines (id) on delete cascade,
  title        text not null default 'Untitled timeline',
  prompt       text,
  -- Tries for the whole room.
  max_attempts integer not null default 3 check (max_attempts >= 1),
  -- How many moments may be out of place and still count. 0 is exact.
  tolerance    integer not null default 0 check (tolerance >= 0),
  shuffle      boolean not null default true,
  show_times   boolean not null default false,
  success_text text,
  failure_text text,
  place_id     uuid references public.places (id) on delete set null,
  carryable    boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists public.timeline_events (
  id          uuid primary key default gen_random_uuid(),
  timeline_id uuid not null references public.timelines (id) on delete cascade,
  label       text not null,
  -- "Tuesday, 9 pm". Shown only if the timeline shows times.
  time_label  text,
  -- Its place in the true order: the answer.
  rank        integer not null,
  image_url   text,
  sort_order  integer not null default 0
);
create index if not exists timeline_events_timeline on public.timeline_events (timeline_id);

create table if not exists public.session_timeline_attempts (
  id          bigserial primary key,
  session_id  uuid not null references public.sessions (id) on delete cascade,
  timeline_id uuid not null references public.timelines (id) on delete cascade,
  player_id   uuid references public.players (id) on delete set null,
  ordering    uuid[] not null,
  misplaced   integer not null,
  correct     boolean not null,
  at          timestamptz not null default now()
);
create index if not exists session_timeline_attempts_room
  on public.session_timeline_attempts (session_id, timeline_id);

-- Its things are in the case's item list, like every other kind.
drop trigger if exists timelines_story_items on public.timelines;
create trigger timelines_story_items
  after insert or update or delete on public.timelines
  for each row execute function public.story_items_sync('timeline', 'timeline');

insert into public.story_items (id, story_id, module_id, kind, title, place_id, carryable, sort_order)
select id, storyline_id, 'timeline', 'timeline', title, place_id, carryable, sort_order from public.timelines
on conflict (id) do nothing;


-- ---------------------------------------------------------------------------
-- 2. Who may read what
-- ---------------------------------------------------------------------------

alter table public.timelines                 enable row level security;
alter table public.timeline_events           enable row level security;
alter table public.session_timeline_attempts enable row level security;

drop policy if exists timelines_select on public.timelines;
create policy timelines_select on public.timelines for select
  to authenticated using (public.can_see_item(id));
drop policy if exists timelines_write on public.timelines;
create policy timelines_write on public.timelines for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- The rank is the answer: the table is the game manager's alone.
drop policy if exists timeline_events_admin on public.timeline_events;
create policy timeline_events_admin on public.timeline_events for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists session_timeline_attempts_select on public.session_timeline_attempts;
create policy session_timeline_attempts_select on public.session_timeline_attempts for select
  to authenticated using (
    public.is_admin() or session_id = (select public.current_session_id())
  );

grant select on public.timelines, public.session_timeline_attempts to authenticated;
grant all on public.timeline_events to authenticated;
grant insert, update, delete on public.timelines to authenticated;

-- What a player sees: the moments, dealt in an order that is the same for
-- everyone in the room and different from room to room. No rank, and no
-- time unless the timeline shows times.
create or replace view public.timeline_events_public
with (security_invoker = false)
as
select e.id, e.timeline_id, e.label,
       case when t.show_times then e.time_label end as time_label,
       e.image_url,
       row_number() over (
         partition by e.timeline_id
         order by case when t.shuffle
                       then md5(e.id::text || coalesce((select public.current_session_id())::text, ''))
                       else lpad(e.sort_order::text, 10, '0') end,
                  e.id
       )::integer as dealt
from public.timeline_events e
join public.timelines t on t.id = e.timeline_id
where public.can_see_item(e.timeline_id);

alter view public.timeline_events_public set (security_invoker = false);
grant select on public.timeline_events_public to authenticated;


-- ---------------------------------------------------------------------------
-- 3. Putting them in order
-- ---------------------------------------------------------------------------

create or replace function public.submit_timeline(p_timeline uuid, p_order uuid[])
returns table (correct boolean, misplaced integer, attempts_left integer)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session uuid := public.current_session_id();
  v_player  uuid := public.current_player_id();
  v_t       public.timelines;
  v_true    uuid[];
  v_used    integer;
  v_wrong   integer;
  v_ok      boolean;
  v_points  integer;
begin
  if v_session is null or v_player is null then
    raise exception 'You are not on a case.';
  end if;
  select * into v_t from public.timelines where id = p_timeline;
  if v_t.id is null or not public.item_released(p_timeline) then
    raise exception 'This has not been given to you.';
  end if;

  -- One answer at a time per room, so two players pressing together cannot
  -- both spend the last try.
  perform pg_advisory_xact_lock(hashtext('timeline:' || v_session || ':' || p_timeline));

  if exists (select 1 from public.session_timeline_attempts a
              where a.session_id = v_session and a.timeline_id = p_timeline and a.correct) then
    return query select true, 0, null::integer;
    return;
  end if;

  select count(*) into v_used from public.session_timeline_attempts a
   where a.session_id = v_session and a.timeline_id = p_timeline;
  if v_used >= v_t.max_attempts then
    return query select false, null::integer, 0;
    return;
  end if;

  select array_agg(e.id order by e.rank, e.sort_order, e.id) into v_true
  from public.timeline_events e where e.timeline_id = p_timeline;

  -- Every moment once, and nothing else.
  if coalesce(array_length(p_order, 1), 0) <> coalesce(array_length(v_true, 1), 0)
     or exists (select unnest(v_true) except select unnest(p_order))
     or (select count(distinct x) from unnest(p_order) x) <> array_length(p_order, 1) then
    raise exception 'Put every moment in the line before you send it.';
  end if;

  select count(*) into v_wrong
  from generate_subscripts(v_true, 1) i
  where v_true[i] <> p_order[i];
  v_ok := v_wrong <= v_t.tolerance;

  insert into public.session_timeline_attempts (session_id, timeline_id, player_id, ordering, misplaced, correct)
  values (v_session, p_timeline, v_player, p_order, v_wrong, v_ok);

  if v_ok then
    select coalesce((public.story_scoring(v_t.storyline_id) ->> 'timeline')::integer, 10) into v_points;
    insert into public.session_points (session_id, player_id, source, ref_id, points, reason)
    values (v_session, v_player, 'timeline', p_timeline, v_points,
            'Put ' || v_t.title || ' in order in ' || (v_used + 1)
            || case when v_used = 0 then ' try' else ' tries' end)
    on conflict (session_id, source, ref_id) do nothing;
    perform public.emit_event(v_session, 'timeline.completed',
      jsonb_build_object('timeline', p_timeline, 'tries', v_used + 1), v_player);
  elsif v_used + 1 >= v_t.max_attempts then
    perform public.emit_event(v_session, 'timeline.failed',
      jsonb_build_object('timeline', p_timeline), v_player);
  end if;

  return query select v_ok, v_wrong, greatest(v_t.max_attempts - v_used - 1, 0);
end;
$$;

revoke all on function public.submit_timeline(uuid, uuid[]) from public, anon;
grant execute on function public.submit_timeline(uuid, uuid[]) to authenticated;


-- ---------------------------------------------------------------------------
-- 4. A room that starts again starts the timeline again
-- ---------------------------------------------------------------------------

create or replace function public.timeline_restart()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.session_timeline_attempts where session_id = new.id;
  delete from public.session_points where session_id = new.id and source = 'timeline';
  return null;
end;
$$;

drop trigger if exists sessions_timeline_restart on public.sessions;
create trigger sessions_timeline_restart
  after update of restart_count on public.sessions
  for each row execute function public.timeline_restart();
