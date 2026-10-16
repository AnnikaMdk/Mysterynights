-- ============================================================================
-- Mystery Nights — phase 37
--
-- The slides are a deck each player clicks through.
--
-- Every player reads on their own laptop, at their own pace: START opens the
-- deck at slide 1, NEXT and BACK move through it. When a player presses NEXT
-- on the last slide that has landed and the slide after it waits on 'ready',
-- that press is what fires it — for the room, so the other player finds it
-- waiting at the end of their own deck. One player is enough.
--
-- Two things make that safe:
--
--   1. A 'ready' slide never fires past an earlier slide that has not landed.
--      advance_session() skips slides that are not due rather than stopping,
--      so before this a NEXT at the end of slide 6 would have landed slide 11
--      over the top of the unsolved trace.
--
--   2. next_slide() says which slide the player pressed NEXT on. If that is no
--      longer the last one that landed — their partner pressed first — it
--      does nothing, so two people pressing at once move the room one slide,
--      not two.
--
-- Run after v36. Idempotent.
-- ============================================================================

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
$$;

grant execute on function public.advance_session(uuid, boolean) to authenticated;


-- ---------------------------------------------------------------------------
-- NEXT on the last slide
--
-- Returns how many slides landed: 0 means there is nothing more yet — the
-- next slide waits on a lock, or the deck is finished.
-- ---------------------------------------------------------------------------

create or replace function public.next_slide(
  p_session_id uuid,
  p_after_beat uuid
)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
  v_last    uuid;
  v_next    public.storyline_beats;
begin
  if p_session_id is distinct from public.current_session_id() then
    raise exception 'That is not your case.';
  end if;

  -- Held for the rest of the call, so a partner pressing at the same instant
  -- waits and then sees the slide this press landed.
  select * into v_session
  from public.sessions where id = p_session_id
  for update;

  if v_session.status is distinct from 'open' then
    return 0;
  end if;

  -- The last slide that has landed for this room.
  select b.id into v_last
  from public.session_beats sb
  join public.storyline_beats b on b.id = sb.beat_id
  where sb.session_id = p_session_id
  order by b.sort_order desc, b.created_at desc
  limit 1;

  if v_last is distinct from p_after_beat then
    return 0;
  end if;

  -- The next one that has not.
  select b.* into v_next
  from public.storyline_beats b
  where b.storyline_id = v_session.storyline_id
    and not exists (
      select 1 from public.session_beats sb
      where sb.session_id = p_session_id and sb.beat_id = b.id
    )
  order by b.sort_order, b.created_at
  limit 1;

  if v_next.id is null or v_next.trigger_kind <> 'ready' then
    return 0;
  end if;

  update public.sessions
     set beats_released = beats_released + 1
   where id = p_session_id;

  return public.advance_session(p_session_id, true);
end;
$$;

revoke all on function public.next_slide(uuid, uuid) from public, anon;
grant execute on function public.next_slide(uuid, uuid) to authenticated;
