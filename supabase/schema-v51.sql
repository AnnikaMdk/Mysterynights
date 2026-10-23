-- ============================================================================
-- Mystery Nights — phase 51
--
-- You may ask for somebody again — and you get to read the answer.
--
-- One line in request_menu() was doing two jobs, and both were wrong.
--
--   * THE APPROVAL WAS NEVER SEEN. Granting an interview writes the pick,
--     and the menu dropped any interview with a pick against it. So the row
--     left the menu in the same instant it was answered, and the response —
--     the room number, and PLEASE PROCEED TO THE INTERVIEW DESK — was never
--     shown to anybody. A team was told nothing and sent nowhere.
--
--   * NOBODY TWICE WAS FOREVER. Having spoken to Morgan in arc four, a team
--     could never ask for her again, however much the case had changed
--     underneath them. That was never the intent: the cost of an interview
--     is the arc's allowance, not a permanent ban on a person.
--
-- Now: an interview picked in THIS round reads as answered, so its approval
-- sits on the case file where they can read it. Once the arc turns it
-- returns to the menu, and asking again spends one of the new arc's
-- interviews like any other name. Nobody gets a second conversation free.
--
-- spend_interview() has to update rather than do nothing on conflict, or a
-- re-pick would silently leave the old round on the row and the roster would
-- call the room closed. See schema-v49.sql for the other half of that.
--
-- Run AFTER schema-v45.sql and schema-v49.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. A re-pick moves the round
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
  v_session public.sessions;
  v_used    integer;
begin
  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    return 'You are not on a case.';
  end if;

  -- Already theirs, this round: asking again changes nothing and costs
  -- nothing. The room is open and they should walk into it.
  if exists (
    select 1 from public.session_interview_picks
    where session_id = p_session_id
      and folder_id = p_folder_id
      and round = v_session.interview_round
  ) then
    return null;
  end if;

  select count(*) into v_used
  from public.session_interview_picks
  where session_id = p_session_id
    and round = v_session.interview_round
    and picked_by is not null;

  if v_used >= coalesce(v_session.interview_picks_allowed, 1) then
    return 'You have used your interviews for this stage of the case. The '
        || 'rooms are not free again until the investigation moves on.';
  end if;

  -- A person spoken to in an earlier arc keeps one row, moved forward. The
  -- old round is not worth keeping: what it recorded was that the room was
  -- open then, and it is open now.
  insert into public.session_interview_picks
    (session_id, folder_id, picked_by, round)
  values (p_session_id, p_folder_id, p_player_id, v_session.interview_round)
  on conflict (session_id, folder_id) do update
    set picked_by = excluded.picked_by,
        round     = excluded.round;

  return null;
end;
$$;

revoke all on function public.spend_interview(uuid, uuid, uuid) from public, anon;
grant execute on function public.spend_interview(uuid, uuid, uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 2. The menu shows an approval, and lets them ask again next arc
--
-- v41's function. The only change is the interview clause at the foot: it
-- used to drop an interview with any pick against it, and now it reports one
-- picked THIS round as answered and leaves everybody else askable.
-- ---------------------------------------------------------------------------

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
    select s.id as session_id, s.storyline_id, s.interview_round
    from public.sessions s
    where s.id = public.current_session_id()
  )
  select r.id,
         r.label,
         -- An ordinary request is answered once it has been asked. An
         -- interview is answered only while the room is still open to them;
         -- after the arc turns it is a name they may ask for again.
         case
           when r.interview_folder_id is null then sr.request_id is not null
           else exists (
             select 1 from public.session_interview_picks p
             where p.session_id = me.session_id
               and p.folder_id = r.interview_folder_id
               and p.round = me.interview_round
           )
         end,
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
  order by r.sort_order, r.label;
$$;

revoke all on function public.request_menu() from public, anon;
grant execute on function public.request_menu() to authenticated;


-- ---------------------------------------------------------------------------
-- 3. Asking again actually asks again
--
-- v45's submit_request short-circuits on "already asked" and hands back what
-- they were told before, free. That is right for a file and wrong for an
-- interview in a later arc, where the whole point is to spend a new
-- allowance on an old name. Interviews now fall through to spend_interview(),
-- which decides whether they can afford it.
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

revoke all on function public.submit_request(uuid) from public, anon;
grant execute on function public.submit_request(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it
--
--   select label, answered, granted, left(response, 40) from public.request_menu()
--   where label ilike '%interview%';
--
-- Right after a grant: answered true, with the room number in response.
-- After the arc turns: answered false, and asking again spends one.
-- ---------------------------------------------------------------------------
