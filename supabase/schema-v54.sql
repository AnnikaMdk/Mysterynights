-- ============================================================================
-- Mystery Nights — phase 54
--
-- A held question has to be named, not stumbled on.
--
-- Some questions are held: they are off the prepared list because they state
-- a fact a team has not necessarily earned. Reed's Tier III round. Cole's
-- text to the President at 1:44. The raid that came out of Carter's office.
-- Typing is the only way to them, and that is deliberate — a team that HAS
-- the forensics should be able to ask about the round and get the answer.
--
-- The hold was being lost at the matcher. "How do you know the President"
-- names nothing, but it shares the word President with Cole's held question
-- about the 1:44 text — one concept in common was enough to win, and the
-- answer handed over the hour, the phone, and the fact that he called twice.
-- A team learned the shape of the whole night from a throwaway question.
--
-- So the search now runs twice: once over the questions anybody can see, and
-- once over the held ones. A held question needs TWO things in common with
-- what was typed, or near-exact wording, and it still has to beat the open
-- answer. One shared word gets the open question or a refusal, as it should.
--
-- Nothing is hidden that was not hidden before, and nothing new is refused:
-- a team that names the round still gets the round.
--
-- Run AFTER schema-v53.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 0. What v53 added, repeated here
--
-- Only so this file can be run on a database that has not seen v53 yet. The
-- function below asks a person for their repeat line, and a missing column is
-- a fault on screen in the middle of an interview rather than an error in a
-- migration log. Both statements are no-ops once v53 has run.
-- ---------------------------------------------------------------------------

alter table public.folders
  add column if not exists interview_repeat text;

comment on column public.folders.interview_repeat is
  'What this person says when asked something they have already answered and '
  'there are no follow-up lines left. Distinct from interview_decline.';

update public.folders f
   set interview_repeat = v.line
  from (values
  ('Reed, Marcus', 'I have answered that.'),
  ('Morgan, Victoria', 'You have that answer already.'),
  ('Carter, Daniel', 'I did say. Shall we move on?'),
  ('Cole, Ethan', 'I already told you that. Sorry.'),
  ('Blake, Adrian', 'I told you already.'),
  ('Ward, Naomi', 'That is in what I have given you.'),
  ('Menon, Ravi', 'Asked and answered, as they say.'),
  ('Ruiz, Hector', 'Already said, sir.')
       ) as v (title, line)
 where f.title = v.title
   and f.interview_repeat is distinct from v.line;


-- ---------------------------------------------------------------------------
-- 1. Which questions are guarded
--
-- NOT the same as hidden. `hidden` keeps a question off the prepared list,
-- and most hidden questions are small talk — hello, how are you, what were
-- you doing today — which must stay as easy to hit as possible.
--
-- These six are the ones that state something a team may not have earned.
-- They stay reachable by typing; they just have to be aimed at.
--
-- Set by text rather than by id so the list reads as what it is. The seed
-- upsert does not name this column, so a reseed leaves these flags alone.
-- ---------------------------------------------------------------------------

alter table public.interview_questions
  add column if not exists guarded boolean not null default false;

comment on column public.interview_questions.guarded is
  'States a fact a team may not have earned. Reachable by typing, but only '
  'when the player clearly names its subject. See schema-v54.sql.';

update public.interview_questions set guarded = true
 where question in (
   'Where was Director Carter traveling?',
   'How well do you know Adrian Blake?',
   'A Tier III round was recovered. Where are your Tier III weapons right now?',
   $g$Thursday's raid came out of your office.$g$,
   'What was on your screen Wednesday night?',
   'You texted the President at 1:44 Friday morning.'
 )
   and not guarded;


-- ---------------------------------------------------------------------------
-- 2. The matcher, searching twice
-- ---------------------------------------------------------------------------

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
volatile          -- it records what it told them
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
  v_concepts jsonb;
  v_me      uuid := public.current_player_id();
  v_reply   record;
  v_held    record;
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
    where length(w) >= 3 and not (w = any(v_stop))
  ) s;

  -- Each word becomes a CONCEPT carrying every word that means the same.
  -- "evening" and "night" are one concept, so a question written with either
  -- is found by a player who typed the other. A concept counts once however
  -- many of its words a question happens to use.
  select jsonb_agg(distinct forms) into v_concepts
  from (
    select distinct on (w)
           to_jsonb(coalesce(g.words, array[w])) as forms
    from unnest(coalesce(v_words, array[]::text[])) w
    left join public.match_synonyms g on w = any(g.words)
    order by w, g.id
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
           from jsonb_array_elements(coalesce(v_concepts, '[]'::jsonb)) c
           where exists (
             select 1 from jsonb_array_elements_text(c) f
             where q.question ilike '%' || f || '%'
                or q.answer   ilike '%' || f || '%'
           )
         ) as hits
    into v_best
  from public.interview_questions q
  where q.folder_id = p_folder_id
    and not coalesce(q.guarded, false)
  order by hits desc, s desc, q.sort_order
  limit 1;

  -- The same search again, over the held questions.
  --
  -- A held question is one that names a fact a team has not necessarily
  -- earned — the round in the plaster, the text at 1:44, the raid that came
  -- out of somebody's office. It is off the prepared list for that reason,
  -- and typing is the only way to it on purpose: a team that has the
  -- forensics can ask about the round and get the whole answer.
  --
  -- But it has to be ASKED, not brushed against. Sharing one word with a
  -- vague question is not asking. "How do you know the President" named
  -- nothing, found a question about a text message at 1:44 on Friday, and
  -- handed over the hour, the phone and the call — which is the hold
  -- failing in exactly the way the hold exists to prevent.
  select q.id, q.question, q.answer, q.tell,
         greatest(
           similarity(v_clean, q.question),
           word_similarity(v_clean, q.question),
           word_similarity(v_clean, q.answer) * 0.9
         ) as s,
         (
           select count(*)
           from jsonb_array_elements(coalesce(v_concepts, '[]'::jsonb)) c
           where exists (
             select 1 from jsonb_array_elements_text(c) f
             where q.question ilike '%' || f || '%'
                or q.answer   ilike '%' || f || '%'
           )
         ) as hits
    into v_held
  from public.interview_questions q
  where q.folder_id = p_folder_id
    and coalesce(q.guarded, false)
  order by hits desc, s desc, q.sort_order
  limit 1;

  -- Two things in common, or near-exact wording. One word is not enough for
  -- one of these, however little else the person has to offer.
  if v_held.id is not null
     and (v_held.hits >= 2 or v_held.s >= 0.60)
     and (
       v_best.id is null
       or v_held.hits > v_best.hits
       or (v_held.hits = v_best.hits and v_held.s > v_best.s)
     ) then
    v_best := v_held;
  end if;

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

  -- They remember saying it.
  --
  -- Ask the same thing twice and the old function read the answer out again
  -- word for word, which is the one thing a real person never does. A second
  -- pass at a question they have already answered moves them on to the next
  -- line written for it instead; when those run out they say so, in their own
  -- voice, and stop.
  --
  -- Only for a player at a desk. The manager and the preview screens have no
  -- player id and get the plain answer every time, which is what you want
  -- when you are checking the case rather than playing it.
  if v_me is not null then
    if exists (
      select 1 from public.interview_asked a
      where a.player_id = v_me and a.question_id = v_best.id
    ) then
      select r.id, r.reply, r.response, r.tell into v_reply
      from public.interview_replies r
      where r.question_id = v_best.id
        and not exists (
          select 1 from public.interview_replies_seen s
          where s.player_id = v_me and s.reply_id = r.id
        )
      order by r.sort_order
      limit 1;

      if v_reply.id is not null then
        insert into public.interview_replies_seen (player_id, reply_id)
        values (v_me, v_reply.id)
        on conflict do nothing;

        return query
          select true, v_best.id, v_reply.reply, v_reply.response, v_reply.tell,
                 v_best.s::real,
                 coalesce((
                   select jsonb_agg(to_jsonb(r2) order by r2.sort_order)
                   from (
                     select ir.id, ir.question_id, ir.sort_order,
                            ir.reply, ir.response, ir.tell
                     from public.interview_replies ir
                     where ir.question_id = v_best.id
                       and not exists (
                         select 1 from public.interview_replies_seen s2
                         where s2.player_id = v_me and s2.reply_id = ir.id
                       )
                     order by ir.sort_order
                   ) r2
                 ), '[]'::jsonb);
        return;
      end if;

      -- Nothing left to add on that one.
      return query
        select true, v_best.id, v_best.question,
               coalesce(
                 (select f.interview_repeat from public.folders f
                   where f.id = p_folder_id),
                 'I have already told you that.'
               ),
               null::text, v_best.s::real, '[]'::jsonb;
      return;
    end if;

    insert into public.interview_asked (player_id, question_id)
    values (v_me, v_best.id)
    on conflict do nothing;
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
--   select question from public.ask_interview('<cole>', 'how do you know the president');
--     -- must NOT be the 1:44 question
--   select question from public.ask_interview('<cole>', 'you texted him at 1:44 on friday');
--     -- must BE the 1:44 question
--
-- How many are held, per person:
--   select f.title, count(*) filter (where q.guarded) as guarded, count(*) as total
--   from public.interview_questions q join public.folders f on f.id = q.folder_id
--   group by f.title order by f.title;
-- ---------------------------------------------------------------------------
