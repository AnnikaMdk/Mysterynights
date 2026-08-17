-- ============================================================================
-- Mystery Nights — phase 10
--
-- The case moves when the players are ready, not when a clock says so.
--
-- v9 paced a self-running night on elapsed minutes. That works, but it either
-- rushes a table still arguing or leaves a quick one staring at the wall, and
-- it makes the game answer to something nobody at the table can see.
--
-- So: a fifth trigger, 'ready'. Everyone still on the case says they're done
-- with what they have, and the next thing arrives. No timer, no manager.
--
-- Three rules that make it behave:
--
--   Everyone, not anyone. One person cannot pull the story out from under
--   somebody still reading. The count is against the live roster, so a player
--   the manager moves off is not waited for.
--
--   One beat per round. Readiness is cleared the moment a beat fires, so a
--   single press cannot walk through three beats at once — which matters
--   because a lock's give-up beat sits directly behind its success beat.
--
--   Locks still jump the queue. A solved lock fires its beat immediately,
--   without anybody pressing anything, exactly as before.
--
-- Run AFTER schema-v9.sql. Idempotent. Re-run case-01-beats.sql after this to
-- move that case off the clock.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The new trigger
-- ---------------------------------------------------------------------------

alter table public.storyline_beats
  drop constraint if exists storyline_beats_trigger_kind_check;

alter table public.storyline_beats
  add constraint storyline_beats_trigger_kind_check
  check (trigger_kind in ('start', 'elapsed', 'lock_solved',
                          'accusation_revealed', 'ready'));

-- ---------------------------------------------------------------------------
-- 2. Who has said they're done
--
-- Wiped every time a beat lands, so this only ever holds readiness for
-- whatever the case is sitting on right now.
-- ---------------------------------------------------------------------------

create table if not exists public.session_ready (
  session_id uuid not null references public.sessions (id) on delete cascade,
  player_id  uuid not null references public.players (id) on delete cascade,
  marked_at  timestamptz not null default now(),
  primary key (session_id, player_id)
);

alter table public.session_ready enable row level security;

drop policy if exists session_ready_select on public.session_ready;
create policy session_ready_select on public.session_ready for select
  to authenticated using (
    public.is_admin() or session_id = public.current_session_id()
  );

-- You may speak for yourself, on your own case, and nobody else.
drop policy if exists session_ready_insert on public.session_ready;
create policy session_ready_insert on public.session_ready for insert
  to authenticated with check (
    player_id = public.current_player_id()
    and session_id = public.current_session_id()
  );

drop policy if exists session_ready_delete on public.session_ready;
create policy session_ready_delete on public.session_ready for delete
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );

alter table public.session_ready replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.session_ready;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Saying so
-- ---------------------------------------------------------------------------

create or replace function public.mark_ready(
  p_session_id uuid,
  p_ready      boolean default true
)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me uuid := public.current_player_id();
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  if p_session_id is distinct from public.current_session_id() then
    raise exception 'That is not your case.';
  end if;

  if p_ready then
    insert into public.session_ready (session_id, player_id)
    values (p_session_id, v_me)
    on conflict (session_id, player_id) do nothing;
  else
    delete from public.session_ready
    where session_id = p_session_id and player_id = v_me;
  end if;

  -- Check straight away, so the last person to press sees it land.
  return public.advance_session(p_session_id);
end;
$$;

grant execute on function public.mark_ready(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Advancing, now that readiness is a trigger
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
-- 5. Check it worked
-- ---------------------------------------------------------------------------

-- Who has their hand up on a case, and how many are on it:
-- select s.name,
--        (select count(*) from public.players p
--          where p.current_session_id = s.id) as on_the_case,
--        (select count(*) from public.session_ready r
--          where r.session_id = s.id)         as ready
-- from public.sessions s where s.auto_run;
