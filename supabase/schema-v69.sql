-- ============================================================================
-- Mystery Nights — phase 69
--
-- Phase 4: points as rows.
-- See docs/architecture/05-phase-2-8-plan.md, phase 4.
--
-- The standings were one fixed sum, worked out every time they were read:
-- lock points + scenes x 5 + named right x 25 + the manager's adjustment.
-- Now every point is a row in session_points, with what earned it in words a
-- team can read. The numbers are the story's own, in storylines.scoring.
-- Falling Star gets exactly the numbers it had, so no score moves.
--
-- A lock's points depend on every try anybody in the room made at it, so the
-- row is worked out again whenever a try lands, a lock opens, the analyst
-- lets a room past, or the manager grants more tries. A scene's and an
-- accusation's rows the same. score_room() is the one place that does it.
--
-- One difference, on purpose: before, a player moved to another room took
-- their opened locks with them, because the sum was read from where each
-- player sits now. Now the points stay with the room that earned them.
--
-- leaderboard() keeps its name and columns. app_settings.scoring_engine
-- chooses: 'ledger' (this file) or 'v1' (the old sum, kept whole as
-- leaderboard_v1). Going back is one line:
--
--   update public.app_settings set scoring_engine = 'v1';
--
-- Run AFTER schema-v68.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. The ledger, and the story's numbers
-- ---------------------------------------------------------------------------

create table if not exists public.session_points (
  id         bigserial primary key,
  session_id uuid not null references public.sessions (id) on delete cascade,
  player_id  uuid references public.players (id) on delete set null,
  -- 'locks', 'scenes', 'accusation', or later a module's own id.
  source     text not null,
  -- The lock, hotspot or accusation that earned it.
  ref_id     uuid not null,
  points     integer not null,
  -- Shown to the team, so written the way a player would say it.
  reason     text not null,
  at         timestamptz not null default now(),
  -- Paying twice for one thing is a bug, not a feature.
  unique (session_id, source, ref_id)
);
create index if not exists session_points_room on public.session_points (session_id);

alter table public.session_points enable row level security;
drop policy if exists session_points_select on public.session_points;
create policy session_points_select on public.session_points for select
  to authenticated using (
    public.is_admin() or session_id = (select public.current_session_id())
  );
grant select on public.session_points to authenticated;

alter table public.storylines
  add column if not exists scoring jsonb not null default '{}'::jsonb;

comment on column public.storylines.scoring is
  'The case''s own points. {"lock": {"first": 10, "last": 5}, "scene": 5, '
  '"accusation": 25, "passed_lock": 0}. Anything missing takes that default.';

-- Falling Star, with the numbers it always had.
update public.storylines
   set scoring = '{"lock": {"first": 10, "last": 5}, "scene": 5, "accusation": 25, "passed_lock": 0}'::jsonb
 where id = '0c2a0001-0000-4000-8000-000000000001'::uuid
   and scoring = '{}'::jsonb;

alter table public.app_settings
  add column if not exists scoring_engine text not null default 'ledger';
alter table public.app_settings drop constraint if exists app_settings_scoring_engine_check;
alter table public.app_settings
  add constraint app_settings_scoring_engine_check
  check (scoring_engine in ('ledger', 'v1'));

-- A story's numbers, with the defaults filled in.
create or replace function public.story_scoring(p_story uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select '{"lock": {"first": 10, "last": 5}, "scene": 5, "accusation": 25, "passed_lock": 0}'::jsonb
         || coalesce((select scoring from public.storylines where id = p_story), '{}'::jsonb);
$$;

-- lock_points() with the story's top and bottom. With 10 and 5 it gives
-- exactly what lock_points() gives.
create or replace function public.lock_points_for(
  p_tries integer, p_allowance integer, p_first integer, p_last integer)
returns integer
language sql
immutable
as $$
  select case
    when p_tries is null or p_tries < 1 then 0
    when p_allowance is null or p_allowance > 20
      then greatest(p_first - (p_tries - 1), p_last)
    when p_allowance <= 1 then p_first
    else greatest(
      p_last,
      p_first - round((p_first - p_last)::numeric * (least(p_tries, p_allowance) - 1)
                      / (p_allowance - 1))::integer
    )
  end;
$$;


-- ---------------------------------------------------------------------------
-- 2. score_room(): the one place points are worked out
--
-- The same reading of the room as leaderboard_v1(), written down as rows.
-- Rows that should exist are written or brought up to date; rows that no
-- longer should are taken away. Safe to call any number of times.
-- ---------------------------------------------------------------------------

create or replace function public.score_room(p_session uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_story uuid;
  v_stage text;
  v_cfg   jsonb;
begin
  select storyline_id, accusation_stage into v_story, v_stage
  from public.sessions where id = p_session;
  if v_story is null then
    return;
  end if;
  v_cfg := public.story_scoring(v_story);

  if to_regclass('pg_temp._points') is null then
    create temporary table _points (
      player_id uuid, source text, ref_id uuid, points integer, reason text
    ) on commit drop;
  end if;
  delete from _points;

  -- Every lock somebody in the room has opened.
  insert into _points (player_id, source, ref_id, points, reason)
  select o.first_player,
         case when o.passed then 'passed' else 'locks' end,
         o.lock_id,
         case when o.passed then (v_cfg ->> 'passed_lock')::integer
              else public.lock_points_for(o.tries, o.allowance,
                     (v_cfg #>> '{lock,first}')::integer, (v_cfg #>> '{lock,last}')::integer)
         end,
         case when o.passed then 'The analyst got you past ' || o.title
              else 'Opened ' || o.title || ' in ' || o.tries
                   || case when o.tries = 1 then ' try' else ' tries' end
         end
  from (
    select g.lock_id, l.title,
           bool_and(g.passed) as passed,
           (array_agg(p.id order by g.solved_at nulls last, p.id))[1] as first_player,
           (select count(*) from public.player_lock_attempts a
              join public.players ap on ap.id = a.player_id
             where a.lock_id = g.lock_id and ap.current_session_id = p_session)::integer as tries,
           (l.max_attempts + coalesce(max(g.extra_attempts), 0))::integer as allowance
    from public.players p
    join public.player_lock_progress g on g.player_id = p.id and g.solved
    join public.locks l on l.id = g.lock_id
    where p.current_session_id = p_session
    group by g.lock_id, l.title, l.max_attempts
  ) o
  -- A lock one player opened and another was let past is opened. Only a
  -- room that was let past it everywhere is "passed".
  where not o.passed or (v_cfg ->> 'passed_lock')::integer <> 0;

  -- Every spot in a scene the room found.
  insert into _points (player_id, source, ref_id, points, reason)
  select (array_agg(a.player_id order by a.created_at))[1], 'scenes', a.hotspot_id,
         (v_cfg ->> 'scene')::integer,
         'Found ' || h.label || ' in ' || f.title
  from public.player_hotspot_attempts a
  join public.floor_plan_hotspots h on h.id = a.hotspot_id
  join public.floor_plans f on f.id = h.floor_plan_id
  where a.session_id = p_session and a.was_correct
  group by a.hotspot_id, h.label, f.title;

  -- Everyone who named the right person, once the case is settled.
  if v_stage = 'settled' then
    insert into _points (player_id, source, ref_id, points, reason)
    select ac.player_id, 'accusation', ac.id, (v_cfg ->> 'accusation')::integer,
           coalesce(p.name, 'Somebody') || ' named ' || coalesce(ac.suspect_name, 'the right person')
    from public.accusations ac
    left join public.players p on p.id = ac.player_id
    where ac.session_id = p_session and ac.was_correct is true;
  end if;

  insert into public.session_points as sp (session_id, player_id, source, ref_id, points, reason)
  select p_session, t.player_id, t.source, t.ref_id, t.points, t.reason from _points t
  on conflict (session_id, source, ref_id) do update
    set points = excluded.points, reason = excluded.reason, player_id = excluded.player_id
  where (sp.points, sp.reason, sp.player_id) is distinct from
        (excluded.points, excluded.reason, excluded.player_id);

  delete from public.session_points sp
   where sp.session_id = p_session
     and sp.source in ('locks', 'passed', 'scenes', 'accusation')
     and not exists (select 1 from _points t
                      where t.source = sp.source and t.ref_id = sp.ref_id);
end;
$$;

revoke all on function public.score_room(uuid) from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- 3. When to work it out again
-- ---------------------------------------------------------------------------

create or replace function public.score_room_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  j jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_session uuid;
begin
  v_session := case tg_table_name
    when 'sessions' then (j ->> 'id')::uuid
    when 'player_lock_progress' then
      (select current_session_id from public.players where id = (j ->> 'player_id')::uuid)
    when 'player_lock_attempts' then
      (select current_session_id from public.players where id = (j ->> 'player_id')::uuid)
    else (j ->> 'session_id')::uuid
  end;
  if v_session is not null then
    perform public.score_room(v_session);
  end if;
  return null;
end;
$$;

drop trigger if exists player_lock_attempts_score on public.player_lock_attempts;
create trigger player_lock_attempts_score
  after insert or delete on public.player_lock_attempts
  for each row execute function public.score_room_trigger();

drop trigger if exists player_lock_progress_score on public.player_lock_progress;
create trigger player_lock_progress_score
  after insert or update or delete on public.player_lock_progress
  for each row execute function public.score_room_trigger();

drop trigger if exists player_hotspot_attempts_score on public.player_hotspot_attempts;
create trigger player_hotspot_attempts_score
  after insert or delete on public.player_hotspot_attempts
  for each row execute function public.score_room_trigger();

drop trigger if exists accusations_score on public.accusations;
create trigger accusations_score
  after insert or update or delete on public.accusations
  for each row execute function public.score_room_trigger();

drop trigger if exists sessions_score on public.sessions;
create trigger sessions_score
  after update of accusation_stage on public.sessions
  for each row execute function public.score_room_trigger();

drop trigger if exists storylines_scoring_changed on public.storylines;
create or replace function public.storylines_scoring_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.score_room(s.id) from public.sessions s where s.storyline_id = new.id;
  return null;
end;
$$;
create trigger storylines_scoring_changed
  after update of scoring on public.storylines
  for each row execute function public.storylines_scoring_changed();


-- ---------------------------------------------------------------------------
-- 4. The standings
-- ---------------------------------------------------------------------------

-- The old sum, exactly as it was, under a new name.
create or replace function public.leaderboard_v1()
 returns table(session_id uuid, room text, locks_opened integer, scenes_found integer,
               named_right integer, adjustment integer, score integer, is_mine boolean)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with mine as (
    select s.storyline_id, s.id
    from public.sessions s
    where s.id = public.current_session_id()
  ),
  rooms as (
    select s.*
    from public.sessions s
    where public.is_admin()
       or s.storyline_id = (select storyline_id from mine)
  ),
  opened as (
    select
      r.id as session_id,
      g.lock_id,
      (
        select count(*)
        from public.player_lock_attempts a
        join public.players ap on ap.id = a.player_id
        where a.lock_id = g.lock_id and ap.current_session_id = r.id
      )::integer as tries,
      (
        l.max_attempts + coalesce((
          select max(gg.extra_attempts)
          from public.player_lock_progress gg
          join public.players gp on gp.id = gg.player_id
          where gg.lock_id = g.lock_id and gp.current_session_id = r.id
        ), 0)
      )::integer as allowance
    from rooms r
    join public.players p on p.current_session_id = r.id
    join public.player_lock_progress g
      on g.player_id = p.id and g.solved and not g.passed
    join public.locks l on l.id = g.lock_id
    group by r.id, g.lock_id, l.max_attempts
  ),
  tally as (
    select
      r.id,
      r.name,
      r.accusation_stage,
      (select count(*) from opened o where o.session_id = r.id)::integer
        as locks_opened,
      coalesce((
        select sum(public.lock_points(o.tries, o.allowance))
        from opened o where o.session_id = r.id
      ), 0)::integer as lock_points,
      (
        select count(distinct a.hotspot_id)
        from public.player_hotspot_attempts a
        where a.session_id = r.id and a.was_correct
      )::integer as scenes_found,
      (
        case when r.accusation_stage = 'settled' then (
          select count(*)
          from public.accusations ac
          where ac.session_id = r.id and ac.was_correct is true
        ) else 0 end
      )::integer as named_right,
      coalesce(
        (select sc.adjustment from public.session_scores sc where sc.session_id = r.id),
        0
      )::integer as adjustment
    from rooms r
  )
  select
    t.id,
    t.name,
    t.locks_opened,
    t.scenes_found,
    t.named_right,
    t.adjustment,
    (t.lock_points + t.scenes_found * 5 + t.named_right * 25 + t.adjustment)::integer,
    t.id = public.current_session_id()
  from tally t
  order by
    (t.lock_points + t.scenes_found * 5 + t.named_right * 25 + t.adjustment) desc,
    t.name asc;
$function$;

-- The ledger's sum: the same columns, read from the rows.
create or replace function public.leaderboard_ledger()
 returns table(session_id uuid, room text, locks_opened integer, scenes_found integer,
               named_right integer, adjustment integer, score integer, is_mine boolean)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with mine as (
    select s.storyline_id from public.sessions s where s.id = public.current_session_id()
  ),
  rooms as (
    select s.id, s.name from public.sessions s
    where public.is_admin() or s.storyline_id = (select storyline_id from mine)
  ),
  tally as (
    select r.id, r.name,
      count(*) filter (where p.source = 'locks')::integer as locks_opened,
      count(*) filter (where p.source = 'scenes')::integer as scenes_found,
      count(*) filter (where p.source = 'accusation')::integer as named_right,
      coalesce(sum(p.points), 0)::integer as points,
      coalesce((select sc.adjustment from public.session_scores sc where sc.session_id = r.id), 0)::integer
        as adjustment
    from rooms r
    left join public.session_points p on p.session_id = r.id
    group by r.id, r.name
  )
  select t.id, t.name, t.locks_opened, t.scenes_found, t.named_right, t.adjustment,
         (t.points + t.adjustment)::integer,
         t.id = public.current_session_id()
  from tally t
  order by (t.points + t.adjustment) desc, t.name asc;
$function$;

create or replace function public.leaderboard()
 returns table(session_id uuid, room text, locks_opened integer, scenes_found integer,
               named_right integer, adjustment integer, score integer, is_mine boolean)
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  if coalesce((select scoring_engine from public.app_settings limit 1), 'ledger') = 'v1' then
    return query select * from public.leaderboard_v1();
  else
    return query select * from public.leaderboard_ledger();
  end if;
end;
$function$;

revoke all on function public.leaderboard_v1() from public, anon;
revoke all on function public.leaderboard_ledger() from public, anon;
grant execute on function public.leaderboard_v1(), public.leaderboard_ledger(), public.leaderboard()
  to authenticated;

-- What my room has, line by line, for a team that asks why.
create or replace function public.my_points()
returns table (source text, points integer, reason text, at timestamptz)
language sql
stable
security invoker
set search_path = public
as $$
  select p.source, p.points, p.reason, p.at
  from public.session_points p
  where p.session_id = (select public.current_session_id())
  order by p.at, p.id;
$$;
grant execute on function public.my_points() to authenticated;


-- ---------------------------------------------------------------------------
-- 5. Every room that exists now, written as rows
-- ---------------------------------------------------------------------------

do $$ begin perform public.score_room(id) from public.sessions; end $$;
