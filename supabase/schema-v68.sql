-- ============================================================================
-- Mystery Nights — phase 68
--
-- Phase 3: events and rules.
-- See docs/architecture/05-phase-2-8-plan.md, phase 3.
--
-- What moves a story was written into four functions: when a slide lands
-- (advance_session), what it releases (the slide release tables, and a
-- trigger for devices and the interview arc), and what a granted request
-- releases (submit_request). It is now data: story_rules, WHEN an event,
-- IF conditions, THEN actions, from a closed list. Nothing in a rule is code.
--
--   * session_events        what happened in a room, in order
--   * session_flags         a room's flags, or one player's
--   * story_rules           the rules
--   * session_rules_fired   which rules have fired in a room
--   * emit_event()          something happened: log it and run its rules
--
-- Falling Star's slides and requests become rules through rules_from_story(),
-- and stay in step through triggers: change a slide and its rules follow.
--
-- advance_session() keeps its name and arguments. app_settings says which
-- engine it runs: 'rules' (this file) or 'v1' (the old body, kept whole as
-- advance_session_v1). Going back is one line:
--
--   update public.app_settings set progression_engine = 'v1';
--
-- The golden run plays the whole night under both and both must match.
--
-- Run AFTER schema-v67.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The tables
-- ---------------------------------------------------------------------------

-- What happened in a room, in order. Written by the engine, read by the
-- Control Room to answer "why did that slide not fire".
create table if not exists public.session_events (
  id         bigserial primary key,
  session_id uuid not null references public.sessions (id) on delete cascade,
  type       text not null,
  payload    jsonb not null default '{}'::jsonb,
  player_id  uuid references public.players (id) on delete set null,
  at         timestamptz not null default now()
);
create index if not exists session_events_room on public.session_events (session_id, id);

-- A room's flags, or one player's. A power in a fantasy story belongs to one
-- player, so player_id is here from the start; null means the whole room.
create table if not exists public.session_flags (
  session_id uuid not null references public.sessions (id) on delete cascade,
  player_id  uuid references public.players (id) on delete cascade,
  key        text not null check (key ~ '^[a-z][a-z0-9_]{0,62}$'),
  value      jsonb not null,
  set_at     timestamptz not null default now()
);
create unique index if not exists session_flags_one
  on public.session_flags (session_id, coalesce(player_id, '00000000-0000-0000-0000-000000000000'::uuid), key);

-- WHEN on_event (and its payload contains `match`), IF conditions, THEN actions.
-- `source` is 'converted' for rules made from a story's slides and requests
-- by rules_from_story(), which keeps them in step; 'author' for the rest.
create table if not exists public.story_rules (
  id         uuid primary key default gen_random_uuid(),
  story_id   uuid not null references public.storylines (id) on delete cascade,
  name       text not null,
  sort_order integer not null default 0,
  on_event   text not null,
  match      jsonb not null default '{}'::jsonb,
  conditions jsonb not null default '{}'::jsonb,
  actions    jsonb not null default '[]'::jsonb,
  once       boolean not null default true,
  enabled    boolean not null default true,
  source     text not null default 'author' check (source in ('author', 'converted'))
);
create index if not exists story_rules_lookup
  on public.story_rules (story_id, on_event, sort_order) where enabled;

create table if not exists public.session_rules_fired (
  session_id uuid not null references public.sessions (id) on delete cascade,
  rule_id    uuid not null references public.story_rules (id) on delete cascade,
  fired_at   timestamptz not null default now(),
  primary key (session_id, rule_id)
);

-- Which engine moves the story. 'rules' is this file; 'v1' is advance_session
-- as it was before it, kept whole as advance_session_v1(). Going back is one
-- update, not a migration.
alter table public.app_settings
  add column if not exists progression_engine text not null default 'rules';
alter table public.app_settings drop constraint if exists app_settings_progression_engine_check;
alter table public.app_settings
  add constraint app_settings_progression_engine_check
  check (progression_engine in ('rules', 'v1'));

create or replace function public.progression_engine()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select progression_engine from public.app_settings limit 1), 'rules');
$$;


-- ---------------------------------------------------------------------------
-- 2. The closed vocabulary
--
-- A rule is data, never code. Every condition and action is one of the
-- shapes below, checked when a rule is saved and again when it runs. There
-- is no eval, no dynamic SQL built from a rule, and no way to name a table.
--
-- Conditions (an object with one key; {} is always true):
--   all: [c, ...]   any: [c, ...]   not: c
--   lock_solved: <lock id>          somebody in the room has opened it
--   item_released: <item id>        the room has it
--   slide_shown: <slide id>         it has landed
--   slides_before_landed: <slide>   every slide before this one has landed
--   minutes_since_start: n
--   round_at_least: n               the interview arc
--   accusation_stage_in: [stage, ...]
--   room_ready: true                everyone pressed READY, or the manager
--                                   pressed NEXT; spent when the rule fires
--   flag: {key, equals?, player?}   set (and equal to `equals`, if given);
--                                   player: true reads the player's own
--
-- Actions (an array of objects with one key each):
--   show_slide: <slide id>          lands it; emits slide.shown
--   mark_slide_spent: <slide id>    records it as landed, emits nothing
--   release: [<item id>, ...]       revoke: [<item id>, ...]
--   open_accusation: true
--   interviews_next_round: {count?} the next arc, with `count` interviews
--   set_flag: {key, value, player?}
--   emit: {type, payload?}          another event, one level deeper
-- ---------------------------------------------------------------------------

create or replace function public.rule_condition_ok(c jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  k text;
  v jsonb;
  uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if c is null or jsonb_typeof(c) <> 'object' then return false; end if;
  if c = '{}'::jsonb then return true; end if;
  if (select count(*) from jsonb_object_keys(c)) <> 1 then return false; end if;
  select key, value into k, v from jsonb_each(c);

  case k
    when 'all', 'any' then
      return jsonb_typeof(v) = 'array'
         and not exists (select 1 from jsonb_array_elements(v) e
                          where not public.rule_condition_ok(e));
    when 'not' then
      return public.rule_condition_ok(v);
    when 'lock_solved', 'item_released', 'slide_shown', 'slides_before_landed' then
      return jsonb_typeof(v) = 'string' and v #>> '{}' ~ uuid_re;
    when 'minutes_since_start', 'round_at_least' then
      return jsonb_typeof(v) = 'number' and (v #>> '{}')::numeric >= 0;
    when 'accusation_stage_in' then
      return jsonb_typeof(v) = 'array'
         and not exists (select 1 from jsonb_array_elements_text(v) s
                          where s not in ('closed', 'open', 'revealed', 'settled'));
    when 'room_ready' then
      return v = 'true'::jsonb;
    when 'flag' then
      return jsonb_typeof(v) = 'object'
         and v ->> 'key' ~ '^[a-z][a-z0-9_]{0,62}$'
         and not exists (select 1 from jsonb_object_keys(v) x
                          where x not in ('key', 'equals', 'player'))
         and coalesce(jsonb_typeof(v -> 'player'), 'boolean') = 'boolean';
    else
      return false;
  end case;
end;
$$;

create or replace function public.rule_actions_ok(a jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  e jsonb;
  k text;
  v jsonb;
  uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if a is null or jsonb_typeof(a) <> 'array' then return false; end if;
  for e in select * from jsonb_array_elements(a) loop
    if jsonb_typeof(e) <> 'object' or (select count(*) from jsonb_object_keys(e)) <> 1 then
      return false;
    end if;
    select key, value into k, v from jsonb_each(e);
    case k
      when 'show_slide', 'mark_slide_spent' then
        if not (jsonb_typeof(v) = 'string' and v #>> '{}' ~ uuid_re) then return false; end if;
      when 'release', 'revoke' then
        if jsonb_typeof(v) <> 'array' or exists (
             select 1 from jsonb_array_elements(v) x
              where jsonb_typeof(x) <> 'string' or not (x #>> '{}' ~ uuid_re)) then
          return false;
        end if;
      when 'open_accusation' then
        if v <> 'true'::jsonb then return false; end if;
      when 'interviews_next_round' then
        if jsonb_typeof(v) <> 'object'
           or exists (select 1 from jsonb_object_keys(v) x where x <> 'count')
           or coalesce(jsonb_typeof(v -> 'count'), 'number') not in ('number', 'null') then
          return false;
        end if;
      when 'set_flag' then
        if jsonb_typeof(v) <> 'object'
           or not (v ->> 'key' ~ '^[a-z][a-z0-9_]{0,62}$')
           or not (v ? 'value')
           or exists (select 1 from jsonb_object_keys(v) x where x not in ('key', 'value', 'player'))
           or coalesce(jsonb_typeof(v -> 'player'), 'boolean') <> 'boolean' then
          return false;
        end if;
      when 'emit' then
        if jsonb_typeof(v) <> 'object'
           or not (v ->> 'type' ~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)*$')
           or exists (select 1 from jsonb_object_keys(v) x where x not in ('type', 'payload'))
           or coalesce(jsonb_typeof(v -> 'payload'), 'object') <> 'object' then
          return false;
        end if;
      else
        return false;
    end case;
  end loop;
  return true;
end;
$$;

alter table public.story_rules drop constraint if exists story_rules_valid;
alter table public.story_rules add constraint story_rules_valid check (
  on_event ~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)*$'
  and jsonb_typeof(match) = 'object'
  and public.rule_condition_ok(conditions)
  and public.rule_actions_ok(actions)
);


-- ---------------------------------------------------------------------------
-- 3. Who may read them
-- ---------------------------------------------------------------------------

alter table public.session_events      enable row level security;
alter table public.session_flags       enable row level security;
alter table public.story_rules         enable row level security;
alter table public.session_rules_fired enable row level security;

-- The rules give the story away, and the log says what is coming: the game
-- manager's alone. Written only by the engine.
drop policy if exists story_rules_admin on public.story_rules;
create policy story_rules_admin on public.story_rules for all
  to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists session_events_admin on public.session_events;
create policy session_events_admin on public.session_events for select
  to authenticated using (public.is_admin());
drop policy if exists session_rules_fired_admin on public.session_rules_fired;
create policy session_rules_fired_admin on public.session_rules_fired for select
  to authenticated using (public.is_admin());

-- A player reads their room's flags and their own, never a partner's.
drop policy if exists session_flags_select on public.session_flags;
create policy session_flags_select on public.session_flags for select
  to authenticated using (
    public.is_admin()
    or (session_id = (select public.current_session_id())
        and (player_id is null or player_id = (select public.current_player_id())))
  );

grant select on public.session_events, public.session_flags, public.session_rules_fired
  to authenticated;
grant all on public.story_rules to authenticated;


-- ---------------------------------------------------------------------------
-- 4. Conditions and actions
-- ---------------------------------------------------------------------------

create or replace function public.rule_condition(
  p_session uuid, p_player uuid, c jsonb, p_ready boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  k text;
  v jsonb;
  s public.sessions;
  f jsonb;
begin
  if c = '{}'::jsonb then return true; end if;
  select key, value into k, v from jsonb_each(c);
  select * into s from public.sessions where id = p_session;

  case k
    when 'all' then
      return not exists (select 1 from jsonb_array_elements(v) e
                          where not public.rule_condition(p_session, p_player, e, p_ready));
    when 'any' then
      return exists (select 1 from jsonb_array_elements(v) e
                      where public.rule_condition(p_session, p_player, e, p_ready));
    when 'not' then
      return not public.rule_condition(p_session, p_player, v, p_ready);
    when 'lock_solved' then
      return exists (select 1 from public.player_lock_progress g
                       join public.players p on p.id = g.player_id
                      where g.lock_id = (v #>> '{}')::uuid and g.solved
                        and p.current_session_id = p_session);
    when 'item_released' then
      return exists (select 1 from public.session_item_access a
                      where a.session_id = p_session and a.item_id = (v #>> '{}')::uuid);
    when 'slide_shown' then
      return exists (select 1 from public.session_beats sb
                      where sb.session_id = p_session and sb.beat_id = (v #>> '{}')::uuid);
    when 'slides_before_landed' then
      return not exists (
        select 1 from public.storyline_beats e
          join public.storyline_beats me on me.id = (v #>> '{}')::uuid
         where e.storyline_id = me.storyline_id
           and (e.sort_order, e.created_at) < (me.sort_order, me.created_at)
           and not exists (select 1 from public.session_beats sb
                            where sb.session_id = p_session and sb.beat_id = e.id));
    when 'minutes_since_start' then
      return extract(epoch from (now() - s.created_at)) / 60.0 >= (v #>> '{}')::numeric;
    when 'round_at_least' then
      return s.interview_round >= (v #>> '{}')::numeric;
    when 'accusation_stage_in' then
      return s.accusation_stage in (select jsonb_array_elements_text(v));
    when 'room_ready' then
      return coalesce(p_ready, false);
    when 'flag' then
      select fl.value into f from public.session_flags fl
       where fl.session_id = p_session and fl.key = v ->> 'key'
         and fl.player_id is not distinct from
             case when coalesce((v ->> 'player')::boolean, false) then p_player end;
      return f is not null and (not v ? 'equals' or f = v -> 'equals');
    else
      return false;
  end case;
end;
$$;

-- Puts an item in a room through the old access tables, which stay the
-- truth until they are retired; schema-v65's triggers copy it across.
create or replace function public.rule_release(p_session uuid, p_item uuid, p_give boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m text;
begin
  select module_id into m from public.story_items where id = p_item;
  if p_give then
    case m
      when 'files'   then insert into public.session_access (session_id, folder_id) values (p_session, p_item) on conflict do nothing;
      when 'locks'   then insert into public.session_lock_access (session_id, lock_id) values (p_session, p_item) on conflict do nothing;
      when 'devices' then insert into public.session_device_access (session_id, device_id) values (p_session, p_item) on conflict do nothing;
      when 'scenes'  then insert into public.session_floor_plan_access (session_id, floor_plan_id) values (p_session, p_item) on conflict do nothing;
      else null;
    end case;
  else
    case m
      when 'files'   then delete from public.session_access where session_id = p_session and folder_id = p_item;
      when 'locks'   then delete from public.session_lock_access where session_id = p_session and lock_id = p_item;
      when 'devices' then delete from public.session_device_access where session_id = p_session and device_id = p_item;
      when 'scenes'  then delete from public.session_floor_plan_access where session_id = p_session and floor_plan_id = p_item;
      else null;
    end case;
  end if;
end;
$$;

create or replace function public.rule_actions(
  p_session uuid, p_player uuid, p_actions jsonb, p_depth integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  e jsonb;
  k text;
  v jsonb;
  x jsonb;
  n integer;
  landed boolean;
begin
  for e in select * from jsonb_array_elements(p_actions) loop
    select key, value into k, v from jsonb_each(e);
    case k
      when 'show_slide' then
        insert into public.session_beats (session_id, beat_id)
        values (p_session, (v #>> '{}')::uuid)
        on conflict do nothing
        returning true into landed;
        if landed then
          perform public.emit_event(p_session, 'slide.shown',
            jsonb_build_object('slide', v), p_player, p_depth + 1);
        end if;
      when 'mark_slide_spent' then
        insert into public.session_beats (session_id, beat_id)
        values (p_session, (v #>> '{}')::uuid)
        on conflict do nothing;
      when 'release', 'revoke' then
        for x in select * from jsonb_array_elements(v) loop
          perform public.rule_release(p_session, (x #>> '{}')::uuid, k = 'release');
        end loop;
      when 'open_accusation' then
        update public.sessions set accusation_stage = 'open'
         where id = p_session and accusation_stage = 'closed';
      when 'interviews_next_round' then
        select coalesce((v ->> 'count')::integer, st.interview_picks_per_round, 1)
          into n
          from public.sessions s join public.storylines st on st.id = s.storyline_id
         where s.id = p_session;
        update public.sessions
           set interview_round = interview_round + 1,
               interview_picks_allowed = coalesce(n, 1)
         where id = p_session;
      when 'set_flag' then
        delete from public.session_flags f
         where f.session_id = p_session and f.key = v ->> 'key'
           and f.player_id is not distinct from
               case when coalesce((v ->> 'player')::boolean, false) then p_player end;
        insert into public.session_flags (session_id, player_id, key, value)
        values (p_session,
                case when coalesce((v ->> 'player')::boolean, false) then p_player end,
                v ->> 'key', v -> 'value');
      when 'emit' then
        perform public.emit_event(p_session, v ->> 'type',
          coalesce(v -> 'payload', '{}'::jsonb), p_player, p_depth + 1);
      else
        raise exception 'Unknown rule action %.', k;
    end case;
  end loop;
end;
$$;


-- ---------------------------------------------------------------------------
-- 5. The runner
-- ---------------------------------------------------------------------------

-- Every rule of the room's story waiting on this event, in order.
create or replace function public.run_rules(
  p_session uuid, p_event bigint, p_type text, p_payload jsonb,
  p_player uuid, p_depth integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.story_rules;
  v_story uuid;
  v_fired integer := 0;
begin
  if p_depth > 5 then
    insert into public.session_events (session_id, type, payload, player_id)
    values (p_session, 'rule.depth_exceeded',
            jsonb_build_object('event', p_event, 'type', p_type), p_player);
    return 0;
  end if;

  select storyline_id into v_story from public.sessions where id = p_session;

  for r in
    select * from public.story_rules sr
     where sr.story_id = v_story and sr.enabled and sr.on_event = p_type
       and p_payload @> sr.match
     order by sr.sort_order, sr.name, sr.id
  loop
    continue when r.once and exists (
      select 1 from public.session_rules_fired f
       where f.session_id = p_session and f.rule_id = r.id);
    -- Checked again here: a rule put in by hand, past the check on the table,
    -- still runs only if it is made of the closed vocabulary.
    continue when not (public.rule_condition_ok(r.conditions) and public.rule_actions_ok(r.actions));
    continue when not public.rule_condition(p_session, p_player, r.conditions, false);

    if r.once then
      insert into public.session_rules_fired (session_id, rule_id) values (p_session, r.id)
      on conflict do nothing;
    end if;
    insert into public.session_events (session_id, type, payload, player_id)
    values (p_session, 'rule.fired',
            jsonb_build_object('rule', r.id, 'name', r.name, 'because', p_event), p_player);
    perform public.rule_actions(p_session, p_player, r.actions, p_depth);
    v_fired := v_fired + 1;
  end loop;

  return v_fired;
end;
$$;

-- Something happened in a room. Logged, then every rule waiting on it runs.
create or replace function public.emit_event(
  p_session uuid, p_type text, p_payload jsonb default '{}'::jsonb,
  p_player uuid default null, p_depth integer default 0)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id bigint;
begin
  insert into public.session_events (session_id, type, payload, player_id)
  values (p_session, p_type, coalesce(p_payload, '{}'::jsonb), p_player)
  returning id into v_id;
  perform public.run_rules(p_session, v_id, p_type, coalesce(p_payload, '{}'::jsonb), p_player, p_depth);
  return v_id;
end;
$$;

-- Internal: called only by the engine's own functions, never by a browser.
revoke all on function public.emit_event(uuid, text, jsonb, uuid, integer) from public, anon, authenticated;
revoke all on function public.run_rules(uuid, bigint, text, jsonb, uuid, integer) from public, anon, authenticated;
revoke all on function public.rule_actions(uuid, uuid, jsonb, integer) from public, anon, authenticated;
revoke all on function public.rule_release(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.rule_condition(uuid, uuid, jsonb, boolean) from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- 6. A pass: what advance_session() does under the rules engine
--
-- advance_session_v1() below, line for line, with its loop over slides
-- replaced by a loop over the story's session.advance rules. Everything
-- around the loop is the same: the gates, READY and NEXT, the ending.
-- ---------------------------------------------------------------------------

create or replace function public.advance_session_rules(p_session_id uuid, p_force boolean default false)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
  v_rule    public.story_rules;
  v_fired   integer := 0;
  v_players integer;
  v_filed   integer;
  v_ready   integer;
  v_room_ready  boolean := false;
  v_ready_used  integer := 0;
  v_pays    boolean;
begin
  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    return 0;
  end if;

  if v_session.status is distinct from 'open' then
    return 0;
  end if;

  if not public.is_admin()
     and v_session.id is distinct from public.current_session_id() then
    raise exception 'That is not your case.';
  end if;

  if not v_session.auto_run and not p_force then
    return 0;
  end if;

  select count(*) into v_players
  from public.players where current_session_id = p_session_id;

  select count(*) into v_ready
  from public.session_ready sr
  join public.players p on p.id = sr.player_id
  where sr.session_id = p_session_id
    and p.current_session_id = p_session_id;

  v_room_ready := v_players > 0 and v_ready >= v_players;
  v_ready_used := v_session.beats_released_used;

  -- The rules waiting on a pass, less those whose slide has already landed:
  -- the same set the old loop walked, read once at the start as it was.
  for v_rule in
    select sr.*
    from public.story_rules sr
    where sr.story_id = v_session.storyline_id
      and sr.enabled and sr.on_event = 'session.advance'
      and not exists (
        select 1 from jsonb_array_elements(sr.actions) a
          join public.session_beats sb
            on sb.session_id = p_session_id
           and sb.beat_id = (a ->> 'show_slide')::uuid
         where a ? 'show_slide')
      and not (sr.once and exists (
        select 1 from public.session_rules_fired f
         where f.session_id = p_session_id and f.rule_id = sr.id))
    order by sr.sort_order, sr.name, sr.id
  loop
    continue when not (public.rule_condition_ok(v_rule.conditions) and public.rule_actions_ok(v_rule.actions));
    continue when not public.rule_condition(
      p_session_id, null, v_rule.conditions,
      v_room_ready or v_ready_used < v_session.beats_released);

    if v_rule.once then
      insert into public.session_rules_fired (session_id, rule_id) values (p_session_id, v_rule.id)
      on conflict do nothing;
    end if;
    insert into public.session_events (session_id, type, payload)
    values (p_session_id, 'rule.fired', jsonb_build_object('rule', v_rule.id, 'name', v_rule.name));
    perform public.rule_actions(p_session_id, null, v_rule.actions, 0);

    -- A rule that waited on READY spends what paid for it: the room's hands
    -- if they are up, a manager's press otherwise.
    v_pays := jsonb_path_exists(v_rule.conditions, 'strict $.**.room_ready');
    if v_pays then
      if v_room_ready then
        v_room_ready := false;
      else
        v_ready_used := v_ready_used + 1;
      end if;
    end if;

    v_fired := v_fired + 1;
  end loop;

  select * into v_session from public.sessions where id = p_session_id;

  if v_fired > 0 then
    delete from public.session_ready where session_id = p_session_id;
  end if;

  if v_ready_used <> v_session.beats_released_used then
    update public.sessions
       set beats_released_used = v_ready_used
     where id = p_session_id;
  end if;

  if v_session.accusation_stage = 'open' then
    select count(*) into v_filed
    from public.accusations where session_id = p_session_id;

    if v_players > 0 and v_filed >= v_players then
      update public.sessions set accusation_stage = 'revealed'
      where id = p_session_id;
      v_session.accusation_stage := 'revealed';
    end if;
  end if;

  -- Settle once every lock the story's slides release is open, as before.
  if v_session.accusation_stage = 'revealed'
     and not exists (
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

revoke all on function public.advance_session_rules(uuid, boolean) from public, anon;
grant execute on function public.advance_session_rules(uuid, boolean) to authenticated;


-- ---------------------------------------------------------------------------
-- 7. Today's slides and requests, as rules
--
-- One rule per slide for when it lands, one per slide for what it releases,
-- one per request for what it releases. The ids come from the slide's or
-- request's own id, so making them again never forgets what has fired.
-- ---------------------------------------------------------------------------

create or replace function public.rules_from_story(p_story uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  -- Nothing to do for a story that is being deleted.
  if not exists (select 1 from public.storylines where id = p_story) then
    return 0;
  end if;

  if to_regclass('pg_temp._rules') is null then
    create temporary table _rules (like public.story_rules) on commit drop;
  end if;
  delete from _rules;

  -- When each slide lands.
  insert into _rules (id, story_id, name, sort_order, on_event, match, conditions, actions, once, enabled, source)
  select md5('slide:' || b.id)::uuid, p_story,
         'Slide ' || b.sort_order || ': ' || b.title,
         row_number() over (order by b.sort_order, b.created_at) * 10,
         'session.advance', '{}'::jsonb,
         case b.trigger_kind
           when 'start'   then '{}'::jsonb
           when 'elapsed' then jsonb_build_object('minutes_since_start', coalesce(b.trigger_minutes, 0))
           when 'ready'   then jsonb_build_object('all', jsonb_build_array(
                                 jsonb_build_object('room_ready', true),
                                 jsonb_build_object('slides_before_landed', b.id)))
           when 'lock_solved' then
             case when b.trigger_lock_id is null then jsonb_build_object('not', '{}'::jsonb)
                  else jsonb_build_object('lock_solved', b.trigger_lock_id) end
           when 'accusation_revealed' then
             jsonb_build_object('accusation_stage_in', jsonb_build_array('revealed', 'settled'))
           else jsonb_build_object('not', '{}'::jsonb)
         end,
         jsonb_build_array(jsonb_build_object('show_slide', b.id))
           || case when b.opens_accusation
                   then jsonb_build_array(jsonb_build_object('open_accusation', true))
                   else '[]'::jsonb end
           || case when b.supersedes_beat_id is not null
                   then jsonb_build_array(jsonb_build_object('mark_slide_spent', b.supersedes_beat_id))
                   else '[]'::jsonb end,
         false, true, 'converted'
  from public.storyline_beats b
  where b.storyline_id = p_story;

  -- What each slide releases, and whether it turns the interview arc.
  insert into _rules (id, story_id, name, sort_order, on_event, match, conditions, actions, once, enabled, source)
  select md5('slide-shown:' || b.id)::uuid, p_story,
         'When slide ' || b.sort_order || ' lands',
         row_number() over (order by b.sort_order, b.created_at) * 10,
         'slide.shown', jsonb_build_object('slide', b.id), '{}'::jsonb,
         case when rel.items is not null
              then jsonb_build_array(jsonb_build_object('release', rel.items))
              else '[]'::jsonb end
         || case when b.advances_interview_round
                 then jsonb_build_array(jsonb_build_object('interviews_next_round',
                        case when b.grants_interviews is null then '{}'::jsonb
                             else jsonb_build_object('count', b.grants_interviews) end))
                 else '[]'::jsonb end,
         false, true, 'converted'
  from public.storyline_beats b
  left join lateral (
    select jsonb_agg(to_jsonb(x.id) order by x.kind, x.id) as items from (
      select folder_id as id, 1 as kind from public.beat_folder_releases where beat_id = b.id
      union all select floor_plan_id, 2 from public.beat_plan_releases where beat_id = b.id
      union all select lock_id, 3 from public.beat_lock_releases where beat_id = b.id
      union all select device_id, 4 from public.beat_device_releases where beat_id = b.id
    ) x
  ) rel on true
  where b.storyline_id = p_story
    and (rel.items is not null or b.advances_interview_round);

  -- What each granted request releases.
  insert into _rules (id, story_id, name, sort_order, on_event, match, conditions, actions, once, enabled, source)
  select md5('request:' || q.id)::uuid, p_story,
         'When "' || q.label || '" is granted',
         row_number() over (order by q.sort_order, q.id) * 10,
         'request.granted', jsonb_build_object('request', q.id), '{}'::jsonb,
         jsonb_build_array(jsonb_build_object('release', rel.items)),
         false, true, 'converted'
  from public.storyline_requests q
  join lateral (
    select jsonb_agg(to_jsonb(x.id) order by x.kind, x.id) as items from (
      select folder_id as id, 1 as kind from public.request_folder_releases where request_id = q.id
      union all select lock_id, 3 from public.request_lock_releases where request_id = q.id
      union all select device_id, 4 from public.request_device_releases where request_id = q.id
    ) x
  ) rel on rel.items is not null
  where q.storyline_id = p_story;

  insert into public.story_rules as s
    (id, story_id, name, sort_order, on_event, match, conditions, actions, once, enabled, source)
  select * from _rules
  on conflict (id) do update set
    story_id = excluded.story_id, name = excluded.name, sort_order = excluded.sort_order,
    on_event = excluded.on_event, match = excluded.match, conditions = excluded.conditions,
    actions = excluded.actions, once = excluded.once, source = excluded.source
  where (s.story_id, s.name, s.sort_order, s.on_event, s.match, s.conditions, s.actions, s.once)
        is distinct from
        (excluded.story_id, excluded.name, excluded.sort_order, excluded.on_event,
         excluded.match, excluded.conditions, excluded.actions, excluded.once);

  -- Converted rules whose slide or request is gone.
  delete from public.story_rules s
   where s.story_id = p_story and s.source = 'converted'
     and not exists (select 1 from _rules t where t.id = s.id);

  select count(*) into v_count from _rules;
  return v_count;
end;
$$;

revoke all on function public.rules_from_story(uuid) from public, anon;
grant execute on function public.rules_from_story(uuid) to authenticated;

-- Keep them in step: any change to a story's slides, requests or what they
-- release makes that story's rules again.
create or replace function public.rules_resync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  j jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_story uuid;
begin
  v_story := case
    when tg_table_name in ('storyline_beats', 'storyline_requests') then (j ->> 'storyline_id')::uuid
    when j ? 'beat_id'    then (select storyline_id from public.storyline_beats where id = (j ->> 'beat_id')::uuid)
    when j ? 'request_id' then (select storyline_id from public.storyline_requests where id = (j ->> 'request_id')::uuid)
  end;
  if v_story is not null then
    perform public.rules_from_story(v_story);
  end if;
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'storyline_beats', 'beat_folder_releases', 'beat_plan_releases', 'beat_lock_releases',
    'beat_device_releases', 'storyline_requests', 'request_folder_releases',
    'request_lock_releases', 'request_device_releases'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_rules_resync', t);
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function public.rules_resync()', t || '_rules_resync', t);
  end loop;
end $$;

-- Every story that exists now.
do $$ begin perform public.rules_from_story(id) from public.storylines; end $$;

-- ---------------------------------------------------------------------------
-- 8. advance_session() chooses the engine
-- ---------------------------------------------------------------------------

-- The old engine, exactly as schema-v56 left it, under a new name.
CREATE OR REPLACE FUNCTION public.advance_session_v1(p_session_id uuid, p_force boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_session public.sessions;
  v_beat    public.storyline_beats;
  v_minutes numeric;
  v_fired   integer := 0;
  v_due     boolean;
  v_players integer;
  v_filed   integer;
  v_ready   integer;
  -- Every player still on the case has pressed READY. Spent by the first
  -- 'ready' beat it fires, so one round of hands moves the story one slide.
  v_room_ready  boolean := false;
  -- Manager presses already spent, read from the session and written back.
  v_ready_used  integer := 0;
  -- Whether any 'ready' beat fired on this pass.
  v_spent_ready boolean := false;
begin
  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    return 0;
  end if;

  -- A case that has not been started, or that the manager has paused, does
  -- not move. Added in schema-v17: without it the story presses on while the
  -- room is at break, and they come back to a stack of slides that fired
  -- into an empty room.
  if v_session.status is distinct from 'open' then
    return 0;
  end if;


  if not public.is_admin()
     and v_session.id is distinct from public.current_session_id() then
    raise exception 'That is not your case.';
  end if;

  -- A room the manager drives has auto_run off. The press itself is the
  -- authority, so p_force comes past this gate; a browser's poll does not.
  if not v_session.auto_run and not p_force then
    return 0;
  end if;

  v_minutes := extract(epoch from (now() - v_session.created_at)) / 60.0;

  select count(*) into v_players
  from public.players where current_session_id = p_session_id;

  select count(*) into v_ready
  from public.session_ready sr
  join public.players p on p.id = sr.player_id
  where sr.session_id = p_session_id
    -- Only people still on the case count, either way round.
    and p.current_session_id = p_session_id;

  v_room_ready := v_players > 0 and v_ready >= v_players;

  -- Kept on the session rather than counted from session_beats: a 'ready'
  -- beat can now fire on the room's hands without costing a press, so the
  -- fired beats no longer say how many presses were spent.
  v_ready_used := v_session.beats_released_used;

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
      when 'ready' then
        (v_room_ready or v_ready_used < v_session.beats_released)
        -- Never past an earlier slide that has not landed. Without this a
        -- NEXT pressed at the end of slide 6 skips the lock slides and lands
        -- slide 11 before the trace is solved.
        and not exists (
          select 1
          from public.storyline_beats e
          where e.storyline_id = v_session.storyline_id
            and (e.sort_order, e.created_at) < (v_beat.sort_order, v_beat.created_at)
            and not exists (
              select 1 from public.session_beats esb
              where esb.session_id = p_session_id and esb.beat_id = e.id
            )
        )
      when 'lock_solved' then exists (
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

    -- Skip, don't stop. Order is presentation only: what a beat depends on is
    -- enforced by its trigger, since a lock cannot be solved before an earlier
    -- beat releases it.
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
      update public.sessions set accusation_stage = 'open' where id = p_session_id;
      v_session.accusation_stage := 'open';
    end if;

    insert into public.session_beats (session_id, beat_id)
    values (p_session_id, v_beat.id)
    on conflict do nothing;

    if v_beat.supersedes_beat_id is not null then
      insert into public.session_beats (session_id, beat_id)
      values (p_session_id, v_beat.supersedes_beat_id)
      on conflict do nothing;
    end if;

    -- Spend whatever paid for it: the room's hands if both are up, a
    -- manager's press otherwise. Hands first, so a press made for a room
    -- that was about to move on its own stays banked for when it is stuck.
    if v_beat.trigger_kind = 'ready' then
      if v_room_ready then
        v_room_ready := false;
      else
        v_ready_used := v_ready_used + 1;
      end if;
      v_spent_ready := true;
    end if;

    v_fired := v_fired + 1;
  end loop;

  -- A lock beat firing on its own also clears the room's hands, so nobody is
  -- left marked ready for a moment that has already passed.
  if v_fired > 0 then
    delete from public.session_ready where session_id = p_session_id;
  end if;

  if v_ready_used <> v_session.beats_released_used then
    update public.sessions
       set beats_released_used = v_ready_used
     where id = p_session_id;
  end if;

  -- The ending, with nobody in the room to call it.
  if v_session.accusation_stage = 'open' then
    select count(*) into v_filed
    from public.accusations where session_id = p_session_id;

    if v_players > 0 and v_filed >= v_players then
      update public.sessions set accusation_stage = 'revealed'
      where id = p_session_id;
      v_session.accusation_stage := 'revealed';
    end if;
  end if;

  if v_session.accusation_stage = 'revealed'
     and not exists (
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
$function$;

revoke all on function public.advance_session_v1(uuid, boolean) from public, anon;
grant execute on function public.advance_session_v1(uuid, boolean) to authenticated;

create or replace function public.advance_session(p_session_id uuid, p_force boolean default false)
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.progression_engine() = 'v1' then
    return public.advance_session_v1(p_session_id, p_force);
  end if;
  return public.advance_session_rules(p_session_id, p_force);
end;
$$;


-- ---------------------------------------------------------------------------
-- 9. The functions that hand over to the rules
--
-- Each is the live function with only the marked lines added.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.release_beat_devices()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_beat public.storyline_beats;
  v_per  integer;
begin
  -- Under the rules engine, the slide's own slide.shown rules release its
  -- devices and turn the arc. Doing it here as well would turn it twice.
  if public.progression_engine() = 'rules' then
    return new;
  end if;

  -- A beat recorded only to mark it spent releases nothing and turns nothing.
  if exists (
    select 1
    from public.storyline_beats winner
    join public.session_beats sb
      on sb.beat_id = winner.id and sb.session_id = new.session_id
    where winner.supersedes_beat_id = new.beat_id
  ) then
    return new;
  end if;

  insert into public.session_device_access (session_id, device_id)
  select new.session_id, r.device_id
  from public.beat_device_releases r
  where r.beat_id = new.beat_id
  on conflict do nothing;

  select * into v_beat from public.storyline_beats where id = new.beat_id;

  if coalesce(v_beat.advances_interview_round, false) then
    select coalesce(
             v_beat.grants_interviews,
             st.interview_picks_per_round,
             1
           )
      into v_per
      from public.sessions s
      join public.storylines st on st.id = s.storyline_id
     where s.id = new.session_id;

    update public.sessions
       set interview_round = interview_round + 1,
           interview_picks_allowed = coalesce(v_per, 1)
     where id = new.session_id;
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.advance_on_lock_solved()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_session_id uuid;
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  -- Only the moment it opens. An update that touches attempts_used or
  -- last_guess on an already-open lock has nothing to announce.
  if not new.solved then
    return new;
  end if;

  if tg_op = 'UPDATE' and coalesce(old.solved, false) then
    return new;
  end if;

  select current_session_id into v_session_id
  from public.players where id = new.player_id;

  if v_session_id is null then
    return new;
  end if;

  -- p_force, because a room the manager paces has auto_run off and its
  -- lock slides should still land when the lock opens. advance_session()
  -- still refuses a case that is not 'open', so a lock solved during a
  -- break fires nothing until the room carries on — which is the point of
  -- a break.
  -- Under the rules engine, the moment is an event first, so a story's
  -- own rules can wait on it.
  if public.progression_engine() = 'rules' then
    perform public.emit_event(v_session_id, 'lock.solved',
      jsonb_build_object('lock', new.lock_id), new.player_id);
  end if;

  perform public.advance_session(v_session_id, true);

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.submit_request(p_request_id uuid)
 RETURNS TABLE(ok boolean, granted boolean, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_me      uuid := public.current_player_id();
  v_session public.sessions;
  v_req     public.storyline_requests;
  v_prev    public.session_requests;
  v_refusal text;
  v_allowed integer;
  v_used    integer;
  v_open    boolean;
begin
  select * into v_session from public.sessions where id = public.current_session_id();
  if v_me is null or v_session.id is null then
    raise exception 'You are not on a case.';
  end if;

  select * into v_req from public.storyline_requests where id = p_request_id;
  if not found or v_req.storyline_id is distinct from v_session.storyline_id then
    raise exception 'No such request.';
  end if;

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

  select * into v_prev
  from public.session_requests
  where session_id = v_session.id and request_id = p_request_id;

  if found then
    if v_req.interview_folder_id is null then
      -- Already asked: they get what they were told, and it costs nothing.
      return query select true, v_prev.was_granted, v_prev.response;
      return;
    end if;

    -- An interview they already hold this round: same answer, no cost.
    select exists (
      select 1 from public.session_interview_picks p
      where p.session_id = v_session.id
        and p.folder_id = v_req.interview_folder_id
        and p.round = v_session.interview_round
    ) into v_open;

    if v_open then
      return query select true, v_prev.was_granted, v_prev.response;
      return;
    end if;
    -- Otherwise fall through and let them spend a new arc's interview on an
    -- old name.
  end if;

  if v_req.counts_as is not null and v_req.interview_folder_id is null then
    perform pg_advisory_xact_lock(hashtext('ration:' || v_session.id::text));

    select case v_req.counts_as
             when 'file' then st.file_picks_per_round
             else 999
           end
      into v_allowed
    from public.storylines st
    where st.id = v_session.storyline_id;

    select count(*) into v_used
    from public.session_requests sr
    join public.storyline_requests rr on rr.id = sr.request_id
    where sr.session_id = v_session.id
      and sr.round = v_session.interview_round
      and rr.counts_as = v_req.counts_as;

    if v_used >= coalesce(v_allowed, 1) then
      return query select false, false,
        ('Records will pull one file at a time. You have had yours for this '
         || 'stage of the case; ask again when the investigation moves on.')::text;
      return;
    end if;
  end if;

  if v_req.interview_folder_id is not null then
    v_refusal := public.spend_interview(
      v_session.id, v_req.interview_folder_id, v_me
    );
    if v_refusal is not null then
      return query select false, false, v_refusal;
      return;
    end if;
  end if;

  insert into public.session_requests
    (session_id, request_id, asked_by, was_granted, response, round)
  values (v_session.id, p_request_id, v_me, v_req.is_granted, v_req.response,
          v_session.interview_round)
  on conflict (session_id, request_id) do update
    set asked_by    = excluded.asked_by,
        was_granted = excluded.was_granted,
        response    = excluded.response,
        round       = excluded.round,
        asked_at    = now();

  -- Under the rules engine, what a request releases is its rule's business.
  if v_req.is_granted and public.progression_engine() = 'rules' then
    perform public.emit_event(v_session.id, 'request.granted',
      jsonb_build_object('request', p_request_id), v_me);
  elsif v_req.is_granted then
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
$function$;

CREATE OR REPLACE FUNCTION public.restart_session(p_session_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  -- What the rules remember about the room.
  delete from public.session_rules_fired       where session_id = p_session_id;
  delete from public.session_flags             where session_id = p_session_id;
  delete from public.session_events            where session_id = p_session_id;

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
$function$;
