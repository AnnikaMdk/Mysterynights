-- ============================================================================
-- Mystery Nights — phase 30
--
-- An interview is something you ask for.
--
-- v28 gave a team one interview per arc and let them spend it by clicking a
-- face on the roster. This moves the door: the roster still shows who exists
-- and holds the rooms a team has earned, but the only way into a new one is
-- to put in a request at the desk, like everything else in arc five.
--
-- The cap is unchanged, and it is still the database that keeps it:
--
--   One person per arc. Nobody twice, ever. The next arc buys a different
--   name, and the one before is a page of notes from then on.
--
-- Two things are new.
--
--   A REQUEST CAN BE AN INTERVIEW. storyline_requests.interview_folder_id
--   names the person. Asking for them spends the arc's interview, and the
--   authored response is what the Agency says when it lets them in.
--
--   AN ARC CAN BE WORTH MORE THAN ONE. The number now rides on the beat that
--   opens the arc, because that is where the author already says the arc has
--   turned. Arc 4 is worth two; everything else is worth one.
--
-- A refusal that comes from the cap is NOT written to the request log. A team
-- who asks for a second name in one arc is told no and keeps the entry on
-- their menu — the Agency declining to arrange something today is not the
-- same as having asked and been answered.
--
-- Run AFTER schema-v29.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------

alter table public.storyline_requests
  add column if not exists interview_folder_id uuid
    references public.folders (id) on delete cascade;

comment on column public.storyline_requests.interview_folder_id is
  'Set when this request is an interview. Asking for it spends the arc''s one '
  'interview on that person; the response is what the desk says on the way in.';

-- What the arc this beat opens is worth. Null falls back to the storyline.
-- The deck already writes it: `- **Interviews:** 2` on the slide that opens
-- the arc, which the case builder emits into this column.
alter table public.storyline_beats
  add column if not exists grants_interviews integer
    check (grants_interviews >= 0);

-- What the arc the case is in now is worth, carried from the beat that opened
-- it so that nothing has to go looking backwards through the deck.
alter table public.sessions
  add column if not exists interview_picks_allowed integer not null default 1
    check (interview_picks_allowed >= 0);


-- ---------------------------------------------------------------------------
-- 2. Turning the arc also sets what it is worth
--
-- Extends the trigger from v28.
-- ---------------------------------------------------------------------------

create or replace function public.release_beat_devices()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_beat public.storyline_beats;
  v_per  integer;
begin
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
$$;


-- ---------------------------------------------------------------------------
-- 3. The roster, counting against the arc rather than the storyline
--
-- Same four states as v28. 'available' now means "you have an interview left
-- in this arc", and the way to use it is the request desk, not this page.
-- ---------------------------------------------------------------------------

drop function if exists public.interview_roster();

create or replace function public.interview_roster()
returns table (
  folder_id   uuid,
  state       text,     -- 'open' | 'closed' | 'available' | 'unavailable'
  round       integer,
  picks_left  integer,
  summary     text
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select s.id as session_id, s.interview_round, s.interview_picks_allowed
    from public.sessions s
    where s.id = public.current_session_id()
  ),
  used as (
    select count(*)::integer as n
    from public.session_interview_picks p, me
    where p.session_id = me.session_id
      and p.round = me.interview_round
      and p.picked_by is not null
  ),
  released as (
    select distinct f.id, f.interview_summary
    from public.folders f
    join public.session_access sa on sa.folder_id = f.id
    join me on sa.session_id = me.session_id
    where exists (select 1 from public.interview_questions q where q.folder_id = f.id)
  )
  select r.id,
         case
           when p.folder_id is not null and p.round = me.interview_round then 'open'
           when p.folder_id is not null then 'closed'
           when me.interview_picks_allowed - (select n from used) > 0 then 'available'
           else 'unavailable'
         end,
         p.round,
         greatest(me.interview_picks_allowed - (select n from used), 0),
         case when p.folder_id is not null and p.round <> me.interview_round
              then r.interview_summary end
  from released r
  cross join me
  left join public.session_interview_picks p
    on p.session_id = me.session_id and p.folder_id = r.id;
$$;

grant execute on function public.interview_roster() to authenticated;


-- ---------------------------------------------------------------------------
-- 4. Spending the arc's interview, from inside a request
--
-- Returns the reason it could not be spent, or null when it was. Kept
-- separate from submit_request() so the rule lives in one place and reads
-- the same as the roster above.
-- ---------------------------------------------------------------------------

create or replace function public.spend_interview(
  p_session_id uuid,
  p_folder_id  uuid,
  p_player_id  uuid
)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session  public.sessions;
  v_existing public.session_interview_picks;
  v_used     integer;
begin
  select * into v_session from public.sessions where id = p_session_id;

  select * into v_existing
  from public.session_interview_picks
  where session_id = p_session_id and folder_id = p_folder_id;

  if v_existing.folder_id is not null then
    if v_existing.round = v_session.interview_round then
      return null;  -- already in that room; asking again changes nothing
    end if;
    return 'Your team has already questioned them. That room is closed, and '
        || 'what they told you is in your notes.';
  end if;

  -- Two teammates asking at the same moment must not spend two.
  perform pg_advisory_xact_lock(hashtext('pick:' || p_session_id::text));

  select count(*) into v_used
  from public.session_interview_picks
  where session_id = p_session_id
    and round = v_session.interview_round
    and picked_by is not null;

  if v_used >= coalesce(v_session.interview_picks_allowed, 1) then
    return 'You have used your interview for this stage of the case. The '
        || 'rooms are not free again until the investigation moves on.';
  end if;

  insert into public.session_interview_picks
    (session_id, folder_id, picked_by, round)
  values (p_session_id, p_folder_id, p_player_id, v_session.interview_round)
  on conflict do nothing;

  return null;
end;
$$;


-- ---------------------------------------------------------------------------
-- 5. Asking, with interviews folded in
--
-- submit_request() from v29. Everything about an ordinary request is
-- unchanged; an interview request is turned away before anything is written
-- when the arc has nothing left to spend.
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
  v_refusal text;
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
    return query select true, v_prev.was_granted, v_prev.response;
    return;
  end if;

  -- An interview. The person has to be somebody this case has released, and
  -- the arc has to have an interview left in it.
  if v_req.interview_folder_id is not null then
    if not exists (
      select 1 from public.session_access
      where session_id = v_session.id and folder_id = v_req.interview_folder_id
    ) then
      raise exception 'That is not something you can ask for yet.';
    end if;

    v_refusal := public.spend_interview(
      v_session.id, v_req.interview_folder_id, v_me
    );

    -- Nothing is logged: they have not had an answer, they have been told
    -- the desk cannot arrange it, and the name stays on their menu.
    if v_refusal is not null then
      return query select false, false, v_refusal;
      return;
    end if;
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
-- 6. Putting a case back to the top
--
-- restart_session() from v29, with what an arc is worth put back to one.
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
     set interview_round = 1,
         interview_picks_allowed = 1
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
-- select label, interview_folder_id from public.storyline_requests
--  where interview_folder_id is not null order by sort_order;
-- select name, interview_round, interview_picks_allowed from public.sessions;
-- As a player: select * from public.request_menu();
-- As a player: select * from public.interview_roster();
