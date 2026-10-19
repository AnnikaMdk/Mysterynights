-- ============================================================================
-- Mystery Nights — phase 45
--
-- One personnel file at a time.
--
-- Paper was free: a team could pull all eight files in the first minute of
-- arc two and read the case from the inside out. Asking for a person costs
-- them the arc; asking for everything about everybody cost nothing, which
-- made the cheapest move the best one.
--
-- So a request can now be RATIONED BY KIND. storyline_requests.counts_as
-- names a kind — 'file' for the personnel records — and a kind has an
-- allowance per arc, the same arc the interviews are counted in. Anything
-- with no kind on it stays free: the console logs, the armory book, the
-- refusals.
--
-- The count is per team and per arc, like everything else a room shares, and
-- a request already answered never costs twice: asking again returns what
-- they were told the first time.
--
-- Run AFTER schema-v44.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------

alter table public.storyline_requests
  add column if not exists counts_as text;

comment on column public.storyline_requests.counts_as is
  'A rationed kind, counted per arc. Null means free. "file" is the '
  'personnel records: one an arc, so pulling one is a choice about who.';

alter table public.storylines
  add column if not exists file_picks_per_round integer not null default 1
    check (file_picks_per_round >= 0);

-- Which arc a request was made in, so the ration can be counted. Existing
-- rows land in round 1, which is where they were made.
alter table public.session_requests
  add column if not exists round integer not null default 1;


-- ---------------------------------------------------------------------------
-- 2. The ration
--
-- v44's submit_request, with one gate added before anything is written.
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
  v_allowed integer;
  v_used    integer;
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

  -- Already asked: they get what they were told, and it costs nothing again.
  select * into v_prev
  from public.session_requests
  where session_id = v_session.id and request_id = p_request_id;

  if found then
    return query select true, v_prev.was_granted, v_prev.response;
    return;
  end if;

  -- A rationed kind. Interviews are counted elsewhere, by spend_interview.
  if v_req.counts_as is not null and v_req.interview_folder_id is null then
    -- Two teammates asking at the same moment must not spend two.
    perform pg_advisory_xact_lock(hashtext('ration:' || v_session.id::text));

    select case v_req.counts_as
             when 'file' then st.file_picks_per_round
             else 999
           end
      into v_allowed
    from public.storylines st where st.id = v_session.storyline_id;

    select count(*) into v_used
    from public.session_requests sr
    join public.storyline_requests r on r.id = sr.request_id
    where sr.session_id = v_session.id
      and sr.round = v_session.interview_round
      and r.counts_as = v_req.counts_as;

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
    -- The pick is the room. The file is still a file.
  end if;

  insert into public.session_requests
    (session_id, request_id, asked_by, was_granted, response, round)
  values (v_session.id, p_request_id, v_me, v_req.is_granted, v_req.response,
          v_session.interview_round)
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
-- select label, counts_as from public.storyline_requests where counts_as is not null;
-- As a player: pull one personnel file, then try a second in the same arc.
--   -> refused, and the entry stays on the menu for the next one.
