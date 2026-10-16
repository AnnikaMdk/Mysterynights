-- ============================================================================
-- Mystery Nights — phase 33
--
-- The manager presses run.
--
-- A 'ready' beat used to wait for the whole room: advance_session() counted
-- everyone with current_session_id set against everyone who had pressed READY,
-- and fired only when the two matched. In a hall of seventy that gate never
-- opens. One person who shuts a laptop without leaving the case is still
-- counted and will never press again, so the story stops for sixty-nine people
-- and nothing on screen says why — and there is no way to find out who.
--
-- So the hands stop being the trigger. A 'ready' beat now fires when the
-- manager presses run, and sessions.beats_released counts the presses.
-- READY stays on the desk as a signal: it tells the manager how much of the
-- room says it has finished reading, which is what they want to know before
-- they press. It just no longer decides anything on its own.
--
-- Nothing else about a beat changes. Folder, plan and lock releases happen in
-- the same loop, and devices and interview rounds still ride on the trigger
-- over session_beats, so a beat fired by a press lands exactly like one fired
-- by a clock.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. The presses, banked on the session
-- ---------------------------------------------------------------------------

alter table public.sessions
  add column if not exists beats_released integer not null default 0
    check (beats_released >= 0);

comment on column public.sessions.beats_released is
  'How many times the manager has pressed run for this room. A ''ready'' beat '
  'fires when a press has been banked that no beat has claimed yet.';


-- ---------------------------------------------------------------------------
-- 2. advance_session(), with the gate moved
--
-- The whole of the function from schema-v17, reproduced because Postgres has
-- no way to patch a body. Four changes, all of them about the 'ready' gate:
-- the signature takes p_force so a manager's press reaches a room with
-- auto_run off; the gate reads beats_released instead of a head count; firing
-- a 'ready' beat spends a press instead of ending the round; and the ready
-- list is cleared once at the end for either kind of fire.
--
-- The old one-argument signature is dropped first: a defaulted second
-- argument would otherwise sit alongside it as an overload, and
-- advance_session(uuid) would be ambiguous.
-- ---------------------------------------------------------------------------

drop function if exists public.advance_session(uuid);

create or replace function public.advance_session(
  p_session_id uuid,
  p_force      boolean default false
)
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
  -- How many manager presses this room has already spent. A 'ready' beat is
  -- due when the manager has banked a press that nothing has claimed yet.
  v_ready_used  integer := 0;
  -- Whether any 'ready' beat fired on this pass, so the ready list is cleared
  -- once at the end rather than per beat.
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

  -- Presses already answered by a beat that has fired. Counted from the
  -- record rather than kept on the session, so a restart that clears
  -- session_beats hands the room its presses back without extra bookkeeping.
  --
  -- A beat recorded only to mark it spent does not count. A 'ready' beat can
  -- be the loser of a supersedes pair — case-01's "The clerk got there first"
  -- is written into session_beats the moment the lock version fires — and
  -- counting that as a press answered would eat a press nobody spent: the
  -- manager would push RUN NEXT and watch nothing happen. Same test as
  -- release_beat_devices() in schema-v30.
  select count(*) into v_ready_used
  from public.session_beats sb
  join public.storyline_beats b on b.id = sb.beat_id
  where sb.session_id = p_session_id
    and b.trigger_kind = 'ready'
    and not exists (
      select 1
      from public.storyline_beats winner
      join public.session_beats wsb
        on wsb.beat_id = winner.id and wsb.session_id = p_session_id
      where winner.supersedes_beat_id = sb.beat_id
    );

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
      when 'ready' then v_ready_used < v_session.beats_released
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
      v_ready_used  := v_ready_used + 1;
      v_spent_ready := true;
    end if;

    v_fired := v_fired + 1;
  end loop;

  -- A lock beat firing on its own also clears the room's hands, so nobody is
  -- left marked ready for a moment that has already passed.
  if v_fired > 0 then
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

grant execute on function public.advance_session(uuid, boolean) to authenticated;


-- ---------------------------------------------------------------------------
-- 3. The press itself
--
-- Banks one press and fires at once, so the manager sees the slide land
-- rather than waiting out somebody's poll. Admin only: a player calling this
-- would be running the night.
-- ---------------------------------------------------------------------------

create or replace function public.release_next_beat(p_session_id uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_fired integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  update public.sessions
     set beats_released = beats_released + 1
   where id = p_session_id;

  if not found then
    raise exception 'No such case.';
  end if;

  v_fired := public.advance_session(p_session_id, true);

  -- A press that fired nothing is a press that is still banked, and it will
  -- be claimed by the next 'ready' beat to come up. That is deliberate: the
  -- manager pressing run before the room has reached a slide that waits
  -- should not be swallowed. Hand back the count so the panel can say so.
  return v_fired;
end;
$$;

revoke all on function public.release_next_beat(uuid) from public, anon;
grant execute on function public.release_next_beat(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 4. A restart hands the presses back
--
-- restart_case() clears session_beats, so the count of spent presses falls to
-- zero on its own. beats_released has to come down with it, or a replayed
-- room starts with every press of the last run still banked and runs its
-- waiting slides off without anybody pressing anything.
-- ---------------------------------------------------------------------------

create or replace function public.clear_beat_presses(p_session_id uuid)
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

  update public.sessions set beats_released = 0 where id = p_session_id;
end;
$$;

revoke all on function public.clear_beat_presses(uuid) from public, anon;
grant execute on function public.clear_beat_presses(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select name, beats_released from public.sessions;
--
--   -- how many waiting slides this room has left to be pressed through:
--   select count(*) from public.storyline_beats b
--    where b.trigger_kind = 'ready'
--      and not exists (select 1 from public.session_beats sb
--                       where sb.beat_id = b.id and sb.session_id = '<id>');
-- ---------------------------------------------------------------------------
