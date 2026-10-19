-- ============================================================================
-- Mystery Nights — phase 43
--
-- Ask in your own words.
--
-- A list of questions is not an interview. A player should be able to type
-- what they actually want to ask — and get the answer the author wrote for
-- it, not an answer invented on the spot.
--
-- So this is a matcher, not a model. Postgres compares what they typed
-- against the questions already written for that person and returns the
-- closest one. Nothing is generated, ever: the function returns a row an
-- author wrote, or it returns that person's own refusal. There is no API
-- key, no rate limit, no latency and no bill, and the answers never leave
-- the server before they are earned — the same rule as every other answer
-- in this database.
--
-- Two kinds of question are matched:
--
--   The written ones, which are also listed on screen.
--   The hidden bank (interview_questions.hidden), which is never listed and
--   exists so that "where were you today" and "do you want the chair" have
--   an answer in that person's voice.
--
-- Below the threshold, folders.interview_decline is what they say. Morgan
-- declines differently from Ruiz, and neither of them invents anything.
--
-- Run AFTER schema-v41.sql. Idempotent: safe to re-run.
-- ============================================================================

create extension if not exists pg_trgm;


-- ---------------------------------------------------------------------------
-- The matcher
--
-- The access test is the one the interview_questions policy makes, repeated
-- here because this function is SECURITY DEFINER and the policy therefore
-- does not run: the person has to be released to this case, and picked in
-- the round the case is in now.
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
  -- Tuned by hand against the written questions. Low enough that a plain
  -- rephrasing lands, high enough that a stray word does not drag an
  -- unrelated answer out of somebody.
  v_floor   real := 0.30;
begin
  if length(v_said) < 2 then
    raise exception 'Ask them something.';
  end if;

  select * into v_session from public.sessions where id = public.current_session_id();

  v_ok := public.is_admin() or exists (
    select 1
    from public.session_access sa
    join public.session_interview_picks p
      on p.session_id = sa.session_id and p.folder_id = sa.folder_id
    where sa.folder_id = p_folder_id
      and sa.session_id = v_session.id
      and p.round = v_session.interview_round
  );

  if not v_ok then
    raise exception 'You are not in that room.';
  end if;

  select q.id, q.question, q.answer, q.tell,
         greatest(
           word_similarity(v_said, q.question),
           word_similarity(q.question, v_said)
         ) as s
    into v_best
  from public.interview_questions q
  where q.folder_id = p_folder_id
  order by s desc, q.sort_order
  limit 1;

  if v_best.id is null or v_best.s < v_floor then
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
-- As a player in Reed's room:
--   select * from public.ask_interview('<reed>', 'what were you doing thursday night');
--     -> matched, and the raid answer.
--   select * from public.ask_interview('<reed>', 'do you like pizza');
--     -> not matched, and his own brush-off.
