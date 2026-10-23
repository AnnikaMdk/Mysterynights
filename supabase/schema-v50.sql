-- ============================================================================
-- Mystery Nights — phase 50
--
-- A room that listens properly.
--
-- Four things were wrong with ask_interview(), and all four made a person
-- who had an answer written for them look like a person who did not.
--
--   1. ONE WORD WAS ENOUGH. The matcher sorted on a yes/no — does this
--      question share any content word at all — and then fell back to sort
--      order. So a question sharing one word beat a question sharing five,
--      and "what were you doing on Thursday night" landed on whichever
--      Thursday question happened to be written first. It now counts the
--      words in common and ranks on that.
--
--   2. POLITENESS COST THEM. "Can you tell me where you were on Thursday"
--      scored worse than "where were you on Thursday", because the opening
--      diluted every similarity score. People type the polite form. The
--      opening is now stripped before anything is scored.
--
--   3. THE ANSWERS WERE NEVER SCORED. A question's answer was searched for
--      shared words but never scored for similarity, so asking in the words
--      of the answer — which is what a team does when they are quoting a
--      file back at somebody — barely registered.
--
--   4. SEVENTY WRITTEN REPLIES WERE UNREACHABLE. Every question has
--      follow-up lines: what the player says next, and what the person says
--      back. The typed path returned the answer and stopped. Since v48 took
--      the prepared list off the screen, the typed path is the only path,
--      and those seventy lines had become unreachable. They come back with
--      the answer now, as the rows an author wrote.
--
-- What has NOT changed: nothing is generated, ever. The function still
-- returns a row somebody wrote or that person's own refusal, the access test
-- is untouched, and no answer reaches a browser that has not earned it.
--
-- Run AFTER schema-v44.sql. Idempotent: safe to re-run.
-- ============================================================================

drop function if exists public.ask_interview(uuid, text);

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
  score       real,
  replies     jsonb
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
  v_clean   text;
  v_best    record;
  v_words   text[];
  v_stop    text[] := array[
    'what','when','where','which','whose','that','this','there','they','them',
    'then','than','with','your','yours','you','about','have','has','had','did',
    'does','do','are','is','was','were','will','would','could','should','can',
    'tell','told','say','said','know','think','just','like','from','into','for',
    'and','but','not','the','him','her','his','she','and','any','all','how',
    'why','who','me','us','we','it','a','an','of','on','in','to','be','been',
    'please','want','asking','ask','question','answer','really','actually'
  ];
begin
  if length(v_said) < 2 then
    raise exception 'Ask them something.';
  end if;

  select * into v_session from public.sessions where id = public.current_session_id();

  -- Unchanged: this team holds the room, in this round.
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

  -- (2) Strip the way people actually open a question. Applied twice, because
  -- "could you please tell me" is two of these stacked.
  v_clean := lower(v_said);
  for i in 1..2 loop
    v_clean := regexp_replace(
      v_clean,
      '^\s*(so|ok|okay|right|now|and|but|hey|hi|hello)\b[\s,]*',
      '', 'i');
    v_clean := regexp_replace(
      v_clean,
      '^\s*(can|could|would|will|do|did|may)\s+(you|u|we|i)\s*', '', 'i');
    v_clean := regexp_replace(
      v_clean,
      '^\s*(please\s+)?(tell|told|say|explain|describe|remind)\s+(me|us)?\s*', '', 'i');
    v_clean := regexp_replace(
      v_clean,
      '^\s*(i\s+(want|need|would like)\s+to\s+(ask|know)|i\s+wanted\s+to\s+ask)\s*',
      '', 'i');
    v_clean := regexp_replace(v_clean, '^\s*(about|regarding)\s+', '', 'i');
  end loop;
  v_clean := trim(v_clean);
  if length(v_clean) < 2 then
    v_clean := lower(v_said);      -- they said nothing but politeness
  end if;

  -- The content of what they said.
  select array_agg(w) into v_words
  from (
    select distinct lower(w) as w
    from regexp_split_to_table(v_clean, '[^a-z0-9]+') as w
    where length(w) >= 4 and not (w = any(v_stop))
  ) s;

  -- (1) and (3): rank on how many of their words this question or its answer
  -- actually carries, then on how close the wording is — the answer scored
  -- too, at a slight discount, since a question is the better thing to match.
  select q.id, q.question, q.answer, q.tell,
         greatest(
           similarity(v_clean, q.question),
           word_similarity(v_clean, q.question),
           word_similarity(v_clean, q.answer) * 0.9
         ) as s,
         (
           select count(*)
           from unnest(coalesce(v_words, array[]::text[])) w
           where q.question ilike '%' || w || '%'
              or q.answer   ilike '%' || w || '%'
         ) as hits
    into v_best
  from public.interview_questions q
  where q.folder_id = p_folder_id
  order by hits desc, s desc, q.sort_order
  limit 1;

  -- Same bar as before, expressed against the count: a word in common, or a
  -- near-exact rephrasing. Anything else gets this person's own refusal.
  if v_best.id is null
     or (v_best.hits = 0 and v_best.s < 0.55)
     or v_best.s < 0.18 then
    return query
      select false, null::uuid, null::text,
             coalesce(
               (select f.interview_decline from public.folders f where f.id = p_folder_id),
               'I can''t answer that.'
             ),
             null::text, coalesce(v_best.s, 0)::real, '[]'::jsonb;
    return;
  end if;

  -- (4) The follow-up lines, with the answer. Rows an author wrote, read here
  -- rather than by the browser, so hiding the prepared list cannot hide them.
  return query
    select true, v_best.id, v_best.question, v_best.answer, v_best.tell,
           v_best.s::real,
           coalesce((
             select jsonb_agg(to_jsonb(r) order by r.sort_order)
             from (
               select ir.id, ir.question_id, ir.sort_order,
                      ir.reply, ir.response, ir.tell
               from public.interview_replies ir
               -- Qualified: this function RETURNS a column called
               -- question_id, so the bare name is ambiguous in here.
               where ir.question_id = v_best.id
               order by ir.sort_order
             ) r
           ), '[]'::jsonb);
end;
$$;

revoke all on function public.ask_interview(uuid, text) from public, anon;
grant execute on function public.ask_interview(uuid, text) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it
--
--   select matched, question, score, jsonb_array_length(replies)
--   from public.ask_interview('<folder>', 'can you tell me what you were
--                              doing on thursday night');
--
-- Should land on the Thursday question, not merely on a question with the
-- word Thursday in it, and should come back with its follow-up lines.
-- ---------------------------------------------------------------------------
