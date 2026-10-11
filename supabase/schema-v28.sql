-- ============================================================================
-- Mystery Nights — phase 28
--
-- One person per arc (two, where the deck says so).
--
-- v26 gave a case "choose two of these four", counted once for the whole
-- night. This replaces it with something simpler to explain and harder to
-- play: the interview room is always open, and in each arc of the story a
-- team may question ONE person. When the arc's lock comes open, the round
-- turns over: that interview closes, a new pick is available, and the person
-- they used cannot be chosen again.
--
-- An arc is a RUN of slides, not a slide. The beat that opens one is marked
-- advances_interview_round, and grants_interviews on that same beat says how
-- many interviews the arc is worth — two, for the arc where the heads are
-- brought in; one everywhere else.
--
-- A closed interview is not taken away. It leaves a short recap — written by
-- the author, one per person — so a team that misread a line still knows who
-- they spoke to and roughly what came of it. What they lose is the ability to
-- ask anything else.
--
-- Three decisions worth keeping:
--
--   The ROUND lives on the session, and is turned by a beat. The deck already
--   knows when an arc ends, because that is when its beat fires; marking that
--   beat is one column, and it keeps the pacing in the story rather than in a
--   second place that can disagree with it.
--
--   The PICK is per team, not per player, like everything else a case shares.
--
--   The POLICY is what enforces it. interview_questions is how an interview
--   reaches a browser, so its read policy decides who may be questioned and
--   when. Nothing in the app is trusted to keep the count.
--
-- v26's interview GROUPS are left in place and ignored. A storyline that
-- wants the old behaviour can still set them; nothing reads them now.
--
-- Run AFTER schema-v27.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------

alter table public.sessions
  add column if not exists interview_round integer not null default 1;

comment on column public.sessions.interview_round is
  'Which arc this case is in. Turned by a beat marked advances_interview_round.';

alter table public.storylines
  add column if not exists interview_picks_per_round integer not null default 1
    check (interview_picks_per_round >= 0);

alter table public.storyline_beats
  add column if not exists advances_interview_round boolean not null default false;

-- How many interviews the arc this beat opens is worth. Null means the
-- storyline's own number. Arc 4 of case 02 is worth two; the rest are one.
alter table public.storyline_beats
  add column if not exists grants_interviews integer
    check (grants_interviews is null or grants_interviews >= 0);

alter table public.sessions
  add column if not exists interview_picks_this_round integer;

comment on column public.sessions.interview_picks_this_round is
  'The arc''s allowance, set by the beat that opened it. Null falls back to '
  'storylines.interview_picks_per_round.';

alter table public.folders
  add column if not exists interview_summary text;

comment on column public.folders.interview_summary is
  'Shown in place of the interview once the round has turned. A few lines: '
  'who they were and what came of it. Never the questions themselves.';

alter table public.session_interview_picks
  add column if not exists round integer not null default 1;


-- ---------------------------------------------------------------------------
-- 2. The round turns when the arc does
--
-- Extends the trigger from v26, which already runs on every beat a case has
-- and already knows how to recognise the spent half of a supersedes pair.
-- ---------------------------------------------------------------------------

create or replace function public.release_beat_devices()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_beat public.storyline_beats;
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
    update public.sessions s
       set interview_round = s.interview_round + 1,
           interview_picks_this_round = coalesce(
             v_beat.grants_interviews,
             (select st.interview_picks_per_round
                from public.storylines st where st.id = s.storyline_id),
             1)
     where s.id = new.session_id;
  end if;

  return new;
end;
$$;


-- ---------------------------------------------------------------------------
-- 3. Who may be questioned, and when
--
-- Open: picked in the round the case is in now.
-- Closed: picked in an earlier round — the questions stop resolving, and the
--         room shows folders.interview_summary instead.
-- ---------------------------------------------------------------------------

drop policy if exists interview_questions_select on public.interview_questions;
create policy interview_questions_select on public.interview_questions
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.session_access sa
      join public.sessions s on s.id = sa.session_id
      join public.session_interview_picks p
        on p.session_id = sa.session_id and p.folder_id = sa.folder_id
      where sa.folder_id = interview_questions.folder_id
        and sa.session_id = public.current_session_id()
        and p.round = s.interview_round
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = interview_questions.folder_id
        and pa.player_id = public.current_player_id()
    )
  );


-- ---------------------------------------------------------------------------
-- 4. The roster
--
-- Everyone released who has an interview, and where each of them stands with
-- this team. The page is always open; this is what fills it.
-- ---------------------------------------------------------------------------

drop function if exists public.interview_roster();

create or replace function public.interview_roster()
returns table (
  folder_id   uuid,
  state       text,     -- 'open' | 'closed' | 'available' | 'unavailable'
  round       integer,  -- the round they were picked in, when they were
  picks_left  integer,  -- what the team has left in the round it is in now
  summary     text      -- only for 'closed'
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select s.id as session_id, s.interview_round, s.storyline_id,
           s.interview_picks_this_round
    from public.sessions s
    where s.id = public.current_session_id()
  ),
  allowed as (
    select coalesce(me.interview_picks_this_round,
                    st.interview_picks_per_round, 1) as per_round
    from me join public.storylines st on st.id = me.storyline_id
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
           when (select per_round from allowed) - (select n from used) > 0 then 'available'
           else 'unavailable'
         end,
         p.round,
         greatest((select per_round from allowed) - (select n from used), 0),
         case when p.folder_id is not null and p.round <> me.interview_round
              then r.interview_summary end
  from released r
  cross join me
  left join public.session_interview_picks p
    on p.session_id = me.session_id and p.folder_id = r.id;
$$;

grant execute on function public.interview_roster() to authenticated;


-- ---------------------------------------------------------------------------
-- 5. Choosing, once per round
-- ---------------------------------------------------------------------------

create or replace function public.pick_interview(p_folder_id uuid)
returns table (ok boolean, message text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me       uuid := public.current_player_id();
  v_session  public.sessions;
  v_per      integer;
  v_used     integer;
  v_existing public.session_interview_picks;
begin
  select * into v_session from public.sessions where id = public.current_session_id();
  if v_me is null or v_session.id is null then
    raise exception 'You are not on a case.';
  end if;

  if not exists (
    select 1 from public.session_access
    where session_id = v_session.id and folder_id = p_folder_id
  ) then
    raise exception 'That person has not been released to your case.';
  end if;

  select * into v_existing
  from public.session_interview_picks
  where session_id = v_session.id and folder_id = p_folder_id;

  if v_existing.folder_id is not null then
    if v_existing.round = v_session.interview_round then
      return query select true, 'Already chosen.'::text;
    else
      return query select false,
        'Your team has already spoken to them. That one is closed.'::text;
    end if;
    return;
  end if;

  -- Two teammates pressing at the same moment must not spend two picks.
  perform pg_advisory_xact_lock(hashtext('pick:' || v_session.id::text));

  select coalesce(v_session.interview_picks_this_round,
                  st.interview_picks_per_round, 1) into v_per
  from public.storylines st where st.id = v_session.storyline_id;

  select count(*) into v_used
  from public.session_interview_picks
  where session_id = v_session.id
    and round = v_session.interview_round
    and picked_by is not null;

  if v_used >= coalesce(v_per, 1) then
    return query select false,
      'You have used every interview this stage of the case allows.'::text;
    return;
  end if;

  insert into public.session_interview_picks (session_id, folder_id, picked_by, round)
  values (v_session.id, p_folder_id, v_me, v_session.interview_round)
  on conflict do nothing;

  return query select true, 'Chosen.'::text;
end;
$$;

grant execute on function public.pick_interview(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 6. Putting a case back to the top resets the round
-- ---------------------------------------------------------------------------

create or replace function public.reset_interview_rounds(p_session_id uuid)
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
  update public.sessions
     set interview_round = 1, interview_picks_this_round = null
   where id = p_session_id;
  delete from public.session_interview_picks where session_id = p_session_id;
end;
$$;

grant execute on function public.reset_interview_rounds(uuid) to authenticated;

-- restart_session() from v26, with the round put back to 1.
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
  update public.sessions
     set interview_round = 1, interview_picks_this_round = null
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
-- select name, interview_round from public.sessions;
-- select title, advances_interview_round from public.storyline_beats
--  where advances_interview_round order by sort_order;
-- As a player: select * from public.interview_roster();
