-- ============================================================================
-- Mystery Nights — phase 41
--
-- Interviews open at the first lock, and a request is what releases a person.
--
-- v38 made an interview wait on that person's personnel file, which was right
-- while files arrived with the slides. It is wrong now: a team must pull a
-- file before they can ask for a room, and the one thing players most want to
-- do sits behind two gates and a slide they have not reached.
--
-- From here: anybody in the case can be asked for as soon as their request is
-- on the menu, which is the first lock. Asking is still the whole cost — one
-- person per arc, two in the arc slide 11 opens, and nobody twice.
--
-- The release goes the other way round as well. A granted interview now
-- GRANTS access to that person's folder instead of demanding it, so the first
-- thing a team learns about somebody can be the person rather than the paper.
-- Pulling their file is still worth doing: the file is the only place the
-- medical record and the personnel code live.
--
-- Two columns come in for the typed-question work in v43:
--
--   interview_questions.hidden   a question that is never listed on screen
--                                and is only reachable by typing.
--   folders.interview_decline    what this person says to something nobody
--                                wrote an answer for, in their own voice.
--
-- Run AFTER schema-v38.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------

alter table public.interview_questions
  add column if not exists hidden boolean not null default false;

comment on column public.interview_questions.hidden is
  'Never listed on screen. Reachable only by a player typing something close '
  'to it, so an ordinary human question gets an answer in this person''s '
  'voice instead of a shrug.';

alter table public.folders
  add column if not exists interview_decline text;

comment on column public.folders.interview_decline is
  'What this person says when nothing matches. In their voice, and giving '
  'away nothing that is not already in their file.';


-- ---------------------------------------------------------------------------
-- 2. The menu stops asking for the file first
--
-- v38's version, with the interview clause removed.
-- ---------------------------------------------------------------------------

drop function if exists public.request_menu();

create or replace function public.request_menu()
returns table (
  request_id uuid,
  label      text,
  answered   boolean,
  granted    boolean,
  response   text,
  asked_at   timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select s.id as session_id, s.storyline_id
    from public.sessions s
    where s.id = public.current_session_id()
  )
  select r.id,
         r.label,
         sr.request_id is not null,
         sr.was_granted,
         sr.response,
         sr.asked_at
  from public.storyline_requests r
  join me on r.storyline_id = me.storyline_id
  left join public.session_requests sr
    on sr.request_id = r.id and sr.session_id = me.session_id
  where (
      r.available_from_beat_id is null
      or exists (
        select 1 from public.session_beats sb
        where sb.session_id = me.session_id
          and sb.beat_id = r.available_from_beat_id
      )
    )
    and (
      r.requires_request_id is null
      or exists (
        select 1 from public.session_requests prev
        where prev.session_id = me.session_id
          and prev.request_id = r.requires_request_id
      )
    )
    -- An interview a team has already taken leaves the menu, because the
    -- answer to asking again is always no. Everyone else stays.
    and (
      r.interview_folder_id is null
      or not exists (
        select 1 from public.session_interview_picks p
        where p.session_id = me.session_id
          and p.folder_id = r.interview_folder_id
      )
    )
  order by r.sort_order, r.label;
$$;

grant execute on function public.request_menu() to authenticated;


-- ---------------------------------------------------------------------------
-- 3. Asking for a person releases them
--
-- v30's submit_request, with the interview branch turned around: it used to
-- refuse anybody not already released, and now it releases them.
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

  if v_req.interview_folder_id is not null then
    v_refusal := public.spend_interview(
      v_session.id, v_req.interview_folder_id, v_me
    );

    -- Nothing is logged: they have not had an answer, they have been told
    -- the desk cannot arrange it, and the name stays on their menu.
    if v_refusal is not null then
      return query select false, false, v_refusal;
      return;
    end if;

    -- Granting the room is what puts the person in the case.
    insert into public.session_access (session_id, folder_id)
    values (v_session.id, v_req.interview_folder_id)
    on conflict do nothing;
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
-- Check it worked
-- ---------------------------------------------------------------------------
-- As a player, with the trace open and no files pulled:
--   select * from public.request_menu();  -> the interviews are all there
-- Ask for one, then: select * from public.interview_roster();
--   -> that person is on it, and nobody else was needed first.
