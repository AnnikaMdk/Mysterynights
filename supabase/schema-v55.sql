-- ============================================================================
-- Mystery Nights — phase 55
--
-- The interview room, written once.
--
-- ask_interview() had been patched five times (v43, v44, v50, v52, v53, v54),
-- each on top of the last, and the result stopped making sense. Played for
-- real it did this:
--
--   "how do you know the president" -> the answer about Friday
--   "what friday?"                   -> "I already told you that. Sorry."
--
-- Four faults, compounding:
--
--   1. IT SCORED THE ANSWERS. Cole's answer about the President mentions
--      Friday in passing, so "what friday?" landed on a question about the
--      President. A question is about what it ASKS, not every word somebody
--      happens to say in reply.
--   2. THE MEMORY FIRED ON THE WRONG MATCH, and told a player they had
--      already been told something they had never asked.
--   3. IT MATCHED INSIDE WORDS. "fri" was found in "friend" and "afraid";
--      "director" sat in the President's group, so every "Director Carter"
--      looked like the President.
--   4. THE FOLLOW-UPS WERE HANDED OVER WHOLE. Every follow-up line came back
--      WITH its answer, all at once, the moment a question was asked — the
--      prepared list again, through the back door, including the replies to
--      held questions.
--
-- This file replaces all of that. It does not depend on v50-v54 having run,
-- in any order, and it can be re-run on top of any of them.
--
-- HOW THE ROOM WORKS NOW
--
--   What they type is compared with the QUESTIONS written for that person —
--   the question text only, whole words only, with the synonym groups from
--   v52 so "evening" finds "night".
--
--   Follow-ups are real follow-ups. Once a question has been answered, the
--   lines written under it become things the player can say next, in their
--   own words: "did you eat anything that night?" after Cole's suspension
--   gets the coffee. A follow-up is never found cold, so "which night?" asked
--   out of nowhere does not answer a question nobody put.
--
--   Held questions need aiming: two things in common with what was typed, or
--   near-exact wording. One shared word is not asking.
--
--   They remember. A real question asked twice gets that person's own "I
--   already told you" line, unless something they have not said yet fits just
--   as well. Small talk ("hello", "how are you") just repeats, as it should.
--
--   Nothing they have not said yet reaches the browser. The follow-up lines
--   are only offered as suggestions when the game manager has switched the
--   prepared questions on for that room, and even then without their answers.
--
-- Nothing is generated. Every line is one an author wrote, or that person's
-- own refusal.
--
-- Run AFTER schema-v49.sql. Idempotent: safe to re-run, and safe to run last.
-- ============================================================================

create extension if not exists pg_trgm;


-- ---------------------------------------------------------------------------
-- 0. Everything this function reads, created if it is missing
--
-- So that the order these files were run in stops mattering.
-- ---------------------------------------------------------------------------

alter table public.interview_questions
  add column if not exists hidden  boolean not null default false;
alter table public.interview_questions
  add column if not exists guarded boolean not null default false;
alter table public.folders
  add column if not exists interview_decline text;
alter table public.folders
  add column if not exists interview_repeat  text;
alter table public.sessions
  add column if not exists show_interview_questions boolean not null default false;

create table if not exists public.match_synonyms (
  id    integer primary key,
  words text[] not null
);
alter table public.match_synonyms enable row level security;

-- The guarded questions.
--
-- Not the same list as the held ones. A question is HELD when it should not
-- be on the prepared list; it is GUARDED when its own wording states
-- something a team has not earned, so that even the "TAKEN AS" line would
-- give it away. Of the six held questions only three do that:
--
--   Reed     "A Tier III round was recovered."      the round, before forensics
--   Cole     "You texted the President at 1:44"     the text, before the phone
--   Carter   "Thursday's raid came out of your office." the raid's origin
--
-- The other three are held but harmless to reach by asking: Morgan on where
-- Carter went ("Ask Daniel. It was his trip."), Morgan on Blake, and Cole on
-- his screen ("Work."). Guarding those turned away the most natural
-- questions in the room — "where was Carter?", "tell me about Blake" —
-- because a name is only ever one thing in common.
update public.interview_questions
   set guarded = (question in (
     'A Tier III round was recovered. Where are your Tier III weapons right now?',
     'You texted the President at 1:44 Friday morning.',
     $g$Thursday's raid came out of your office.$g$
   ))
 where guarded is distinct from (question in (
     'A Tier III round was recovered. Where are your Tier III weapons right now?',
     'You texted the President at 1:44 Friday morning.',
     $g$Thursday's raid came out of your office.$g$
   ));

-- What each person says when asked something they have already answered.
update public.folders f
   set interview_repeat = v.line
  from (values
    ('Reed, Marcus',     'I have answered that.'),
    ('Morgan, Victoria', 'You have that answer already.'),
    ('Carter, Daniel',   'I did say. Shall we move on?'),
    ('Cole, Ethan',      'I already told you that. Sorry.'),
    ('Blake, Adrian',    'I told you already.'),
    ('Ward, Naomi',      'That is in what I have given you.'),
    ('Menon, Ravi',      'Asked and answered, as they say.'),
    ('Ruiz, Hector',     'Already said, sir.')
  ) as v (title, line)
 where f.title = v.title
   and f.interview_repeat is distinct from v.line;

-- A room is where it happened. Ward's answers are all about "that room";
-- players ask about "the house" and "the scene".
update public.match_synonyms
   set words = words || array['room', 'rooms', 'scene']
 where 'house' = any(words) and not ('scene' = any(words));

-- "What did you find?" and "what happened?" are the same question to a
-- forensic examiner.
insert into public.match_synonyms (id, words) values
  (45, array['find', 'found', 'discover', 'discovered', 'happen', 'happened',
             'happening', 'evidence'])
on conflict (id) do update set words = excluded.words;

-- "director" and "chief" are not the President: there are four Directors and
-- a Chief Scientist in this building. Taken out of his group.
update public.match_synonyms
   set words = array['president', 'hale', 'richard', 'boss']
 where 'president' = any(words)
   and words is distinct from array['president', 'hale', 'richard', 'boss'];


-- ---------------------------------------------------------------------------
-- 1. The room
-- ---------------------------------------------------------------------------

drop function if exists public.ask_interview(uuid, text);

create function public.ask_interview(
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
volatile
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_session  public.sessions;
  v_me       uuid := public.current_player_id();
  v_said     text := coalesce(trim(p_text), '');
  v_clean    text;
  v_words    text[];
  v_concepts jsonb;
  v_last     uuid;
  v_hints    boolean;
  v_best     record;
  v_alt      record;
  v_stop     text[] := array[
    'what','when','where','which','whose','that','this','there','they','them',
    'then','than','with','your','yours','you','about','have','has','had','did',
    'does','do','are','is','was','were','will','would','could','should','can',
    'tell','told','say','said','know','think','just','like','from','into','for',
    'and','but','not','the','him','her','his','she','any','all','how','why',
    'who','me','us','we','it','a','an','of','on','in','to','be','been','its',
    'please','want','asking','ask','question','answer','really','actually',
    'get','got','very','much','more','some','one','out','off','too','also',
    'yes','yeah','okay','right','sure','well','then','now','here','there'
  ];
begin
  if length(v_said) < 2 then
    raise exception 'Ask them something.';
  end if;

  select * into v_session from public.sessions where id = public.current_session_id();

  -- This team holds the room, in this round. Unchanged since v44.
  if not (public.is_admin() or exists (
    select 1
    from public.session_interview_picks p
    where p.folder_id = p_folder_id
      and p.session_id = v_session.id
      and p.round = v_session.interview_round
  )) then
    raise exception 'You are not in that room.';
  end if;

  v_hints := coalesce(v_session.show_interview_questions, false);

  -- How people actually open a question, taken off before anything is
  -- compared. Twice, because "so could you please tell me" stacks them.
  v_clean := lower(v_said);
  for i in 1..2 loop
    v_clean := regexp_replace(v_clean,
      '^\s*(so|ok|okay|right|now|and|but|hey|hi|hello|well)\M[\s,]*', '', 'i');
    v_clean := regexp_replace(v_clean,
      '^\s*(can|could|would|will|do|did|may)\s+(you|u|we|i)\s*', '', 'i');
    v_clean := regexp_replace(v_clean,
      '^\s*(please\s+)?(tell|say|explain|describe|remind)(\s+(me|us))?\s*', '', 'i');
    v_clean := regexp_replace(v_clean,
      '^\s*(i\s+(want|need|would\s+like)\s+to\s+(ask|know)|i\s+wanted\s+to\s+ask)\s*', '', 'i');
    v_clean := regexp_replace(v_clean, '^\s*(about|regarding)\s+', '', 'i');
  end loop;
  v_clean := trim(v_clean);
  if length(v_clean) < 2 then
    v_clean := lower(v_said);          -- it was nothing but politeness
  end if;

  -- The words that carry meaning.
  select array_agg(w) into v_words
  from (
    select distinct w
    from regexp_split_to_table(v_clean, '[^a-z0-9]+') as w
    where length(w) >= 3 and not (w = any(v_stop))
  ) s;

  -- Each word becomes a concept: every word that means the same thing here.
  select jsonb_agg(forms) into v_concepts
  from (
    select distinct on (w) to_jsonb(coalesce(g.words, array[w])) as forms
    from unnest(coalesce(v_words, array[]::text[])) w
    left join public.match_synonyms g on w = any(g.words)
    order by w, g.id
  ) s;
  v_concepts := coalesce(v_concepts, '[]'::jsonb);

  -- The thread they are in: the last question this player was answered by
  -- this person. A follow-up that belongs to it wins a tie.
  if v_me is not null then
    select a.question_id into v_last
    from public.interview_asked a
    join public.interview_questions q on q.id = a.question_id
    where a.player_id = v_me and q.folder_id = p_folder_id
    order by a.asked_at desc
    limit 1;
  end if;

  -- Everything they could be answered with, scored.
  --
  --   a question               always a candidate (held ones need aiming)
  --   a follow-up line         only once its question has been answered
  drop table if exists ask_candidates;
  create temp table ask_candidates on commit drop as
  with cand as (
    select 'q'::text as kind, q.id as qid, null::uuid as rid,
           q.question as line, q.answer as reply, q.tell,
           q.guarded,
           -- Greetings may be repeated; everything else is remembered. The
           -- same eight lines are written for every person in the case.
           (q.question in ('Hello', 'Hi', 'How are you?', 'Who are you?',
                           'What is your name?', 'Do you know why you are here?',
                           'Would you like some water?', 'Thank you for coming in.'))
             as small_talk,
           q.sort_order as so1, 0 as so2
    from public.interview_questions q
    where q.folder_id = p_folder_id
    union all
    select 'r', q.id, r.id,
           r.reply, r.response, r.tell,
           false, false,
           q.sort_order, r.sort_order
    from public.interview_replies r
    join public.interview_questions q on q.id = r.question_id
    where q.folder_id = p_folder_id
      and v_me is not null
      and exists (
        select 1 from public.interview_asked a
        where a.player_id = v_me and a.question_id = q.id
      )
  )
  select c.*,
         -- Concepts found in the line, as whole words (a plural allowed).
         (
           select count(*)
           from jsonb_array_elements(v_concepts) cc
           where exists (
             select 1 from jsonb_array_elements_text(cc) f
             where c.line ~* ('\m' || f || '(s|es)?\M')
           )
         )::int as hits,
         greatest(similarity(v_clean, c.line),
                  word_similarity(v_clean, c.line))::real as s,
         -- Whole-sentence likeness. word_similarity above is good for
         -- ranking but generous: one shared word in a short question scores
         -- it 0.5 ("which night?" against "...that night?"). Every decision
         -- of the form "is this the same question" uses this one instead.
         similarity(v_clean, c.line)::real as sim,
         case
           when v_me is null then false
           when c.kind = 'q' then exists (
             select 1 from public.interview_asked a
             where a.player_id = v_me and a.question_id = c.qid)
           else exists (
             select 1 from public.interview_replies_seen x
             where x.player_id = v_me and x.reply_id = c.rid)
         end as heard,
         (c.kind = 'r' and c.qid = v_last) as in_thread
  from cand c;

  -- A held question has to be aimed at.
  delete from ask_candidates
   where guarded and not (hits >= 2 or sim >= 0.60);

  -- The best fit.
  -- Most concepts in common first. Then a near-exact sentence. Then, on a
  -- tie, a QUESTION over a follow-up line: a general question deserves a
  -- general answer, and a short follow-up line ("The President's traffic?")
  -- should not win just because it shares a single word with what was typed.
  -- A follow-up wins when it is genuinely what they said.
  select * into v_best
  from ask_candidates
  order by hits desc,
           (sim >= 0.50) desc,
           (kind = 'q') desc,
           s desc,
           in_thread desc,
           so1, so2
  limit 1;

  -- Nothing in common and nothing close: their own refusal.
  if v_best.qid is null or (v_best.hits = 0 and v_best.sim < 0.50) then
    return query
      select false, null::uuid, null::text,
             coalesce(
               (select f.interview_decline from public.folders f where f.id = p_folder_id),
               'I can''t answer that.'),
             null::text, coalesce(v_best.s, 0)::real, '[]'::jsonb;
    return;
  end if;

  -- They have said that already.
  if v_best.heard and not v_best.small_talk then
    -- Something they have NOT said yet that fits just as well wins instead.
    select * into v_alt
    from ask_candidates
    where not heard and hits = v_best.hits and hits >= 1
      -- Another question, or a follow-up that is near-exactly what was
      -- typed. Not a stray follow-up line that shares one word with it.
      and (kind = 'q' or sim >= 0.50)
    order by (sim >= 0.50) desc, (kind = 'q') desc, s desc, in_thread desc, so1, so2
    limit 1;

    if v_alt.qid is not null then
      v_best := v_alt;
    else
      return query
        select true, v_best.qid, v_best.line,
               coalesce(
                 (select f.interview_repeat from public.folders f where f.id = p_folder_id),
                 'I have already told you that.'),
               null::text, v_best.s, '[]'::jsonb;
      return;
    end if;
  end if;

  -- Write down what they were told.
  if v_me is not null then
    insert into public.interview_asked (player_id, question_id)
    values (v_me, v_best.qid)
    on conflict (player_id, question_id) do update set asked_at = now();

    if v_best.kind = 'r' then
      insert into public.interview_replies_seen (player_id, reply_id)
      values (v_me, v_best.rid)
      on conflict do nothing;
    end if;
  end if;

  -- The answer, and — only if the manager has handed this room the prepared
  -- lines — what they could ask next. The LINES only: never the answers to
  -- them, which are earned by asking.
  return query
    select true, v_best.qid, v_best.line, v_best.reply, v_best.tell, v_best.s,
           case when not v_hints then '[]'::jsonb else coalesce((
             select jsonb_agg(jsonb_build_object('id', ir.id, 'reply', ir.reply)
                              order by ir.sort_order)
             from public.interview_replies ir
             where ir.question_id = v_best.qid
               and (v_me is null or not exists (
                 select 1 from public.interview_replies_seen x
                 where x.player_id = v_me and x.reply_id = ir.id))
           ), '[]'::jsonb) end;
end;
$$;

revoke all on function public.ask_interview(uuid, text) from public, anon;
grant execute on function public.ask_interview(uuid, text) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it
--
--   select prosrc like '%ask_candidates%' as v55_live
--   from pg_proc where proname = 'ask_interview';
--
-- To hear one person from the top again:
--   delete from public.interview_asked a using public.interview_questions q
--    where q.id = a.question_id and q.folder_id = '<folder>' and a.player_id = '<you>';
--   delete from public.interview_replies_seen x using public.interview_replies r,
--          public.interview_questions q
--    where r.id = x.reply_id and q.id = r.question_id
--      and q.folder_id = '<folder>' and x.player_id = '<you>';
-- ---------------------------------------------------------------------------
