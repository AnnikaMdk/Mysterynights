-- ============================================================================
-- Mystery Nights — phase 44
--
-- Two things v41 and v43 got wrong.
--
-- ONE. Asking for an interview handed over the file as well.
--
-- v41 made a granted interview insert session_access for that person, so the
-- room would have somebody to show. But session_access is what folder_pages
-- is gated on, so it handed over the personnel file too — the service record,
-- the medical cover sheet, the personnel code — none of which a team had
-- asked for or spent anything on. The separate file request became
-- decoration.
--
-- The two things are now separated at the root:
--
--   a PICK gets you the person: their name, their room, and their questions.
--   session_access gets you the PAPER, and that is still only a file request.
--
-- TWO. The matcher answered questions nobody asked.
--
-- "how are you" came back as "Are you lying to us?" — because trigram word
-- similarity happily matched "are you" and nothing stopped it. A question
-- made entirely of common words has no content to match on, and the honest
-- answer to it is the person's own brush-off.
--
-- So a match now needs a CONTENT WORD in common: a word of four letters or
-- more that is not one of the few dozen that every question is made of. No
-- content word in common, no match, whatever the trigrams say. A very close
-- whole-string match (0.55) can still get through on its own, which is what
-- catches a near-exact rephrasing.
--
-- Run AFTER schema-v43.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. A pick is the person, not the paperwork
-- ---------------------------------------------------------------------------

-- The room needs the folder row itself — a name, a subject, a cut-out to
-- stand in the doorway. That much a pick earns. The pages do not follow:
-- folder_pages is untouched and still answers only to session_access.
drop policy if exists folders_select on public.folders;
create policy folders_select on public.folders for select
  to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.session_access sa
      where sa.folder_id = folders.id
        and sa.session_id = public.current_session_id()
    )
    or exists (
      select 1 from public.session_interview_picks p
      where p.folder_id = folders.id
        and p.session_id = public.current_session_id()
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = folders.id
        and pa.player_id = public.current_player_id()
    )
  );

-- Questions answer to the pick alone now, and still only in the round the
-- pick was made in.
drop policy if exists interview_questions_select on public.interview_questions;
create policy interview_questions_select on public.interview_questions
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.session_interview_picks p
      join public.sessions s on s.id = p.session_id
      where p.folder_id = interview_questions.folder_id
        and p.session_id = public.current_session_id()
        and p.round = s.interview_round
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = interview_questions.folder_id
        and pa.player_id = public.current_player_id()
    )
  );

-- And the grant stops releasing the file.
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
    if v_refusal is not null then
      return query select false, false, v_refusal;
      return;
    end if;
    -- NO session_access here. The pick is the room; the file is a file.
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
-- 2. The roster shows anybody they have been given, by either route
-- ---------------------------------------------------------------------------

drop function if exists public.interview_roster();

create or replace function public.interview_roster()
returns table (
  folder_id   uuid,
  state       text,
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
  -- Anybody with an interview whose file they hold, OR whom they have been
  -- granted a room with. Either is reason enough to be on the list.
  known as (
    select distinct f.id, f.interview_summary
    from public.folders f, me
    where exists (select 1 from public.interview_questions q where q.folder_id = f.id)
      and (
        exists (
          select 1 from public.session_access sa
          where sa.folder_id = f.id and sa.session_id = me.session_id
        )
        or exists (
          select 1 from public.session_interview_picks p
          where p.folder_id = f.id and p.session_id = me.session_id
        )
      )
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
  from known r
  cross join me
  left join public.session_interview_picks p
    on p.session_id = me.session_id and p.folder_id = r.id;
$$;

grant execute on function public.interview_roster() to authenticated;


-- ---------------------------------------------------------------------------
-- 3. The matcher needs something to match on
-- ---------------------------------------------------------------------------

create or replace function public.ask_interview(
  p_folder_id uuid,
  p_text      text
)
returns table (
  matched     boolean,
  question_id uuid,
  question    text,
  answer      text,
  tell        text,
  score       real
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
  v_ok      boolean;
  v_said    text := coalesce(trim(p_text), '');
  v_best    record;
  v_words   text[];
  -- Everything a question is made of. A sentence containing only these has
  -- nothing in it to match against.
  v_stop    text[] := array[
    'what','when','where','which','whose','that','this','there','they','them',
    'then','than','with','your','yours','you','about','have','has','had','did',
    'does','do','are','is','was','were','will','would','could','should','can',
    'tell','told','say','said','know','think','just','like','from','into','for',
    'and','but','not','the','him','her','his','she','and','any','all','how',
    'why','who','me','us','we','it','a','an','of','on','in','to','be','been'
  ];
begin
  if length(v_said) < 2 then
    raise exception 'Ask them something.';
  end if;

  select * into v_session from public.sessions where id = public.current_session_id();

  -- Same test the policy makes: this team holds the room, in this round.
  v_ok := public.is_admin() or exists (
    select 1
    from public.session_interview_picks p
    where p.folder_id = p_folder_id
      and p.session_id = v_session.id
      and p.round = v_session.interview_round
  );

  if not v_ok then
    raise exception 'You are not in that room.';
  end if;

  -- The content of what they said: words of four letters or more that are
  -- not furniture.
  select array_agg(w) into v_words
  from (
    select distinct lower(w) as w
    from regexp_split_to_table(lower(v_said), '[^a-z0-9]+') as w
    where length(w) >= 4 and not (w = any(v_stop))
  ) s;

  select q.id, q.question, q.answer, q.tell,
         greatest(
           similarity(v_said, q.question),
           word_similarity(v_said, q.question)
         ) as s,
         -- Does this question share any of their words?
         (v_words is not null and exists (
           select 1 from unnest(v_words) w
           where q.question ilike '%' || w || '%'
              or q.answer   ilike '%' || w || '%'
         )) as shares
    into v_best
  from public.interview_questions q
  where q.folder_id = p_folder_id
  order by shares desc, s desc, q.sort_order
  limit 1;

  -- A content word in common, or a near-exact rephrasing. Nothing else gets
  -- through: "how are you" is all furniture, and is answered by the person
  -- rather than by the nearest question that happens to contain "are you".
  if v_best.id is null
     or (not v_best.shares and v_best.s < 0.55)
     or v_best.s < 0.18 then
    return query
      select false, null::uuid, null::text,
             coalesce(
               (select f.interview_decline from public.folders f where f.id = p_folder_id),
               'They look at you and say nothing.'),
             null::text,
             coalesce(v_best.s, 0)::real;
    return;
  end if;

  return query select true, v_best.id, v_best.question, v_best.answer,
                      v_best.tell, v_best.s::real;
end;
$$;

grant execute on function public.ask_interview(uuid, text) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- Ask for an interview, then as that player:
--   select * from public.folder_pages where folder_id = '<them>';  -> nothing
--   select * from public.interview_questions where folder_id = '<them>'; -> rows
-- select * from public.ask_interview('<them>', 'how are you');  -> not matched
-- select * from public.ask_interview('<reed>', 'what happened thursday night');
--   -> the raid.
