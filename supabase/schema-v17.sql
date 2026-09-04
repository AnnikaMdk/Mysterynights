-- ============================================================================
-- Mystery Nights — phase 17
--
-- A room that starts together, and can be stopped.
--
-- Written for a hosted event: one sitting, several tables, a fixed break in
-- the middle. Three things it needs that the app did not have.
--
--   Everybody begins at once. Joining a case used to put you straight on the
--   desk, so the first person in was reading slide one while the last was
--   still typing the code. A session now opens in 'waiting', and the game
--   manager starts it for the whole table.
--
--   The manager can see the table is actually seated. session_members grows
--   a seated_at, which is the player saying "I am here" in the waiting room.
--   It is deliberately NOT session_ready: that one is per round and is wiped
--   every time a beat fires, so attendance would both vanish and — worse —
--   count towards advancing the story before it had begun.
--
--   The night can be paused. 'paused' stops the case advancing at all, for
--   the twenty minutes the room is at break and for the fire alarm nobody
--   planned. Rejoining is still allowed while paused: a browser that died
--   during the break should be able to come back.
--
-- Run AFTER schema-v16.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The two new states
-- ---------------------------------------------------------------------------

alter table public.sessions
  drop constraint if exists sessions_status_check;

alter table public.sessions
  add constraint sessions_status_check
  check (status in ('waiting', 'open', 'paused', 'closed'));

comment on column public.sessions.status is
  'waiting: everyone is arriving, nothing has begun. open: in play. '
  'paused: in play but frozen, nothing advances. closed: over, no new joins.';

-- ---------------------------------------------------------------------------
-- 2. Attendance
-- ---------------------------------------------------------------------------

alter table public.session_members
  add column if not exists seated_at timestamptz;

comment on column public.session_members.seated_at is
  'When this player said they were seated in the waiting room. Cleared when '
  'the case is put back to the top, so a replay starts from an empty room.';

create or replace function public.mark_seated(p_seated boolean default true)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me      uuid := public.current_player_id();
  v_session uuid := public.current_session_id();
begin
  if v_me is null or v_session is null then
    raise exception 'You are not on a case.';
  end if;

  update public.session_members
     set seated_at = case when p_seated then now() else null end
   where session_id = v_session
     and player_id = v_me;
end;
$$;

revoke all on function public.mark_seated(boolean) from public, anon;
grant execute on function public.mark_seated(boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Starting, pausing, and closing
--
-- The manager's, and it re-states is_admin() because SECURITY DEFINER steps
-- around the policy that would otherwise say so.
-- ---------------------------------------------------------------------------

create or replace function public.set_case_status(
  p_session_id uuid,
  p_status     text
)
returns public.sessions
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  if p_status not in ('waiting', 'open', 'paused', 'closed') then
    raise exception 'Unknown status: %', p_status;
  end if;

  update public.sessions
     set status = p_status
   where id = p_session_id
  returning * into v_session;

  if v_session.id is null then
    raise exception 'No such case.';
  end if;

  return v_session;
end;
$$;

revoke all on function public.set_case_status(uuid, text) from public, anon;
grant execute on function public.set_case_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. A new case waits before it plays
-- ---------------------------------------------------------------------------

alter table public.sessions
  alter column status set default 'waiting';

-- ---------------------------------------------------------------------------
-- 5. Joining
--
-- join_session() refused anything that was not 'open', which now means it
-- would refuse the very waiting room it is meant to fill. Only a closed case
-- turns people away.
-- ---------------------------------------------------------------------------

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

  -- Waiting and paused both let people in: the first is the point of the
  -- waiting room, and the second is how somebody whose browser died during
  -- the break gets back to their table.
  if v_target.status = 'closed' then
    raise exception 'That case is closed.';
  end if;

  insert into public.session_members (session_id, player_id)
  values (v_target.id, v_me)
  on conflict do nothing;

  update public.players set current_session_id = v_target.id where id = v_me;

  return v_target;
end;
$$;

grant execute on function public.join_session(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Nothing advances unless the case is open
--
-- The whole of advance_session() from schema-v10, with one guard added near
-- the top. It is reproduced rather than patched because Postgres has no way
-- to add a line to an existing function body.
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
  v_ready   integer;
  v_filed   integer;
  -- One 'ready' beat per round of readiness, and no more.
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

  if not v_session.auto_run then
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
        not v_spent_ready and v_players > 0 and v_ready >= v_players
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

    -- Spend the round. Everyone says they're done again for the next one.
    if v_beat.trigger_kind = 'ready' then
      delete from public.session_ready where session_id = p_session_id;
      v_ready := 0;
      v_spent_ready := true;
    end if;

    v_fired := v_fired + 1;
  end loop;

  -- A lock beat firing on its own also clears the room's hands, so nobody is
  -- left marked ready for a moment that has already passed.
  if v_fired > 0 and not v_spent_ready then
    delete from public.session_ready where session_id = p_session_id;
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
$$;

grant execute on function public.advance_session(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Putting a case back to the top clears attendance too
--
-- restart_case() in schema-v11 unwinds the things the triggers read. The
-- waiting room is now one of them: a replayed case should start from an empty
-- room rather than one where everybody is already seated.
-- ---------------------------------------------------------------------------

create or replace function public.clear_seating(p_session_id uuid)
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

  update public.session_members
     set seated_at = null
   where session_id = p_session_id;
end;
$$;

revoke all on function public.clear_seating(uuid) from public, anon;
grant execute on function public.clear_seating(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select status, count(*) from public.sessions group by status;
--   select proname from pg_proc
--    where proname in ('mark_seated', 'set_case_status', 'clear_seating');
-- ---------------------------------------------------------------------------
