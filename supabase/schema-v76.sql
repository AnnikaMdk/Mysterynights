-- ============================================================================
-- Mystery Nights — phase 76
--
-- Interviews that open up. See docs/architecture/10-interviews-that-open-up.md.
--
-- An interview answer can now:
--
--   * WAIT for the room to hold something: interview_questions.needs, a rule
--     condition (item_released, slide_shown, flag, and the new 'asked').
--     Until it holds, the question is not a candidate at all.
--   * WIN over the cover story: interview_questions.priority. Among the
--     questions that match at all, a higher priority wins.
--   * DO something, once per room: interview_questions.actions, rule actions
--     (release items, show a slide, set a flag).
--   * MATCH on extra words: interview_questions.keywords.
--
-- A person can have several "I don't know" lines (folders.interview_declines),
-- given in turn.
--
-- Every answer and every refusal is now an event (interview.answered,
-- interview.declined) in session_events, so a rule can listen to an
-- interview and the manager can see a stuck room.
--
-- Nothing changes for a story that doesn't use these: needs '{}' is always
-- true, priority 0 is everyone's, actions '[]' does nothing, keywords '{}'
-- adds nothing. Falling Star's golden run must still match.
--
-- Players never read a gated question's row (its wording would give away
-- what they haven't earned). It reaches them only through ask_interview().
--
-- Run AFTER schema-v75.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. The columns
-- ---------------------------------------------------------------------------

alter table public.interview_questions
  add column if not exists needs    jsonb   not null default '{}'::jsonb;
alter table public.interview_questions
  add column if not exists actions  jsonb   not null default '[]'::jsonb;
alter table public.interview_questions
  add column if not exists priority integer not null default 0;
alter table public.interview_questions
  add column if not exists keywords text[]  not null default '{}';

alter table public.folders
  add column if not exists interview_declines text[] not null default '{}';


-- ---------------------------------------------------------------------------
-- 2. A rule can ask: has this room had that answer?
--
-- The two functions are v68's, whole, with one more key: 'asked', a question
-- id. True when anyone in the room has been given that answer.
-- ---------------------------------------------------------------------------

create or replace function public.rule_condition_ok(c jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  k text;
  v jsonb;
  uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if c is null or jsonb_typeof(c) <> 'object' then return false; end if;
  if c = '{}'::jsonb then return true; end if;
  if (select count(*) from jsonb_object_keys(c)) <> 1 then return false; end if;
  select key, value into k, v from jsonb_each(c);
  case k
    when 'all', 'any' then
      return jsonb_typeof(v) = 'array'
         and not exists (select 1 from jsonb_array_elements(v) e
                          where not public.rule_condition_ok(e));
    when 'not' then
      return public.rule_condition_ok(v);
    when 'lock_solved', 'item_released', 'slide_shown', 'slides_before_landed', 'asked' then
      return jsonb_typeof(v) = 'string' and v #>> '{}' ~ uuid_re;
    when 'minutes_since_start', 'round_at_least' then
      return jsonb_typeof(v) = 'number' and (v #>> '{}')::numeric >= 0;
    when 'accusation_stage_in' then
      return jsonb_typeof(v) = 'array'
         and not exists (select 1 from jsonb_array_elements_text(v) s
                          where s not in ('closed', 'open', 'revealed', 'settled'));
    when 'room_ready' then
      return v = 'true'::jsonb;
    when 'flag' then
      return jsonb_typeof(v) = 'object'
         and v ->> 'key' ~ '^[a-z][a-z0-9_]{0,62}$'
         and not exists (select 1 from jsonb_object_keys(v) x
                          where x not in ('key', 'equals', 'player'))
         and coalesce(jsonb_typeof(v -> 'player'), 'boolean') = 'boolean';
    else
      return false;
  end case;
end;
$$;

create or replace function public.rule_condition(
  p_session uuid, p_player uuid, c jsonb, p_ready boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  k text;
  v jsonb;
  s public.sessions;
  f jsonb;
begin
  if c = '{}'::jsonb then return true; end if;
  select key, value into k, v from jsonb_each(c);
  select * into s from public.sessions where id = p_session;

  case k
    when 'all' then
      return not exists (select 1 from jsonb_array_elements(v) e
                          where not public.rule_condition(p_session, p_player, e, p_ready));
    when 'any' then
      return exists (select 1 from jsonb_array_elements(v) e
                      where public.rule_condition(p_session, p_player, e, p_ready));
    when 'not' then
      return not public.rule_condition(p_session, p_player, v, p_ready);
    when 'lock_solved' then
      return exists (select 1 from public.player_lock_progress g
                       join public.players p on p.id = g.player_id
                      where g.lock_id = (v #>> '{}')::uuid and g.solved
                        and p.current_session_id = p_session);
    when 'item_released' then
      return exists (select 1 from public.session_item_access a
                      where a.session_id = p_session and a.item_id = (v #>> '{}')::uuid);
    when 'slide_shown' then
      return exists (select 1 from public.session_beats sb
                      where sb.session_id = p_session and sb.beat_id = (v #>> '{}')::uuid);
    when 'slides_before_landed' then
      return not exists (
        select 1 from public.storyline_beats e
          join public.storyline_beats me on me.id = (v #>> '{}')::uuid
         where e.storyline_id = me.storyline_id
           and (e.sort_order, e.created_at) < (me.sort_order, me.created_at)
           and not exists (select 1 from public.session_beats sb
                            where sb.session_id = p_session and sb.beat_id = e.id));
    when 'minutes_since_start' then
      return extract(epoch from (now() - s.created_at)) / 60.0 >= (v #>> '{}')::numeric;
    when 'round_at_least' then
      return s.interview_round >= (v #>> '{}')::numeric;
    when 'accusation_stage_in' then
      return s.accusation_stage in (select jsonb_array_elements_text(v));
    when 'room_ready' then
      return coalesce(p_ready, false);
    when 'flag' then
      select fl.value into f from public.session_flags fl
       where fl.session_id = p_session and fl.key = v ->> 'key'
         and fl.player_id is not distinct from
             case when coalesce((v ->> 'player')::boolean, false) then p_player end;
      return f is not null and (not v ? 'equals' or f = v -> 'equals');
    when 'asked' then
      -- Anyone in the room has been given that answer.
      return exists (select 1 from public.interview_asked a
                       join public.players p on p.id = a.player_id
                      where a.question_id = (v #>> '{}')::uuid
                        and p.current_session_id = p_session);
    else
      return false;
  end case;
end;
$$;

revoke all on function public.rule_condition(uuid, uuid, jsonb, boolean) from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- 3. The checks on the new columns: the same closed vocabulary a rule has
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'interview_questions_needs_ok') then
    alter table public.interview_questions
      add constraint interview_questions_needs_ok check (public.rule_condition_ok(needs));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'interview_questions_actions_ok') then
    alter table public.interview_questions
      add constraint interview_questions_actions_ok check (public.rule_actions_ok(actions));
  end if;
end
$$;


-- ---------------------------------------------------------------------------
-- 4. Players never read a gated question
--
-- v66's policy, plus: only rows with no needs. A gated answer reaches a
-- player only through ask_interview(), once the room has earned it.
-- interview_replies' policy reads interview_questions under this one, so a
-- gated question's follow-ups are hidden with it.
-- ---------------------------------------------------------------------------

drop policy if exists interview_questions_select on public.interview_questions;
create policy interview_questions_select on public.interview_questions for select
  to authenticated using (
    public.is_admin()
    or (
      interview_questions.needs = '{}'::jsonb
      and coalesce((select s.show_interview_questions from public.sessions s
                     where s.id = public.current_session_id()), false)
      and (
        exists (select 1 from public.session_interview_picks p
                  join public.sessions s on s.id = p.session_id
                 where p.folder_id = interview_questions.folder_id
                   and p.session_id = public.current_session_id()
                   and p.round = s.interview_round)
        or exists (select 1 from public.player_item_access pa
                    where pa.item_id = interview_questions.folder_id
                      and pa.player_id = public.current_player_id())
      )
    )
  );


-- ---------------------------------------------------------------------------
-- 5. ask_interview()
--
-- v58's function. What changed, marked [v76] below:
--   * a question whose needs aren't met is not a candidate, nor are its
--     follow-ups;
--   * keywords count as words of the line;
--   * among questions that match at all, priority comes first;
--   * the first time a room gets an answer, its actions run;
--   * every answer emits interview.answered, every refusal
--     interview.declined;
--   * refusals take turns through interview_declines.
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
  v_greet    text[];
  v_clean    text;
  v_words    text[];
  v_concepts jsonb;
  v_last     uuid;
  v_hints    boolean;
  v_best     record;
  v_alt      record;
  v_first    boolean;
  v_declines text[];
  v_turn     integer;
  v_line     text;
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

  v_greet := regexp_match(lower(v_said),
    '^\s*(hi+|hey+|hiya|yo|howdy|hello+|helo|hallo|greetings|good\s+(morning|afternoon|evening|day)|morning|afternoon|evening)\M[\s,!.]*(.*)$');
  if v_greet is not null
     and coalesce(array_length(regexp_split_to_array(
           trim(regexp_replace(v_greet[3], '[^a-z0-9]+', ' ', 'g')), '\s+'), 1), 0) <= 2
     and v_greet[3] !~ '\m(how|who|what|where|when|why|which|did|do|are|is|can|was)\M' then
    v_said := case when v_greet[1] ~ '^(hi|hey|hiya|yo|howdy)' then 'Hi' else 'Hello' end;
  end if;

  select * into v_session from public.sessions where id = public.current_session_id();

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
    v_clean := lower(v_said);
  end if;

  select array_agg(w) into v_words
  from (
    select distinct w
    from regexp_split_to_table(v_clean, '[^a-z0-9]+') as w
    where length(w) >= 3 and not (w = any(v_stop))
  ) s;

  select jsonb_agg(forms) into v_concepts
  from (
    select distinct on (w) to_jsonb(coalesce(g.words, array[w])) as forms
    from unnest(coalesce(v_words, array[]::text[])) w
    left join public.match_synonyms g on w = any(g.words)
    order by w, g.id
  ) s;
  v_concepts := coalesce(v_concepts, '[]'::jsonb);

  if v_me is not null then
    select a.question_id into v_last
    from public.interview_asked a
    join public.interview_questions q on q.id = a.question_id
    where a.player_id = v_me and q.folder_id = p_folder_id
    order by a.asked_at desc
    limit 1;
  end if;

  drop table if exists ask_candidates;
  create temp table ask_candidates on commit drop as
  with open_q as (
    -- [v76] Only the questions this room has earned. The manager, testing
    -- from outside a room, sees them all.
    select q.*
    from public.interview_questions q
    where q.folder_id = p_folder_id
      and (v_session.id is null
           or q.needs = '{}'::jsonb
           or public.rule_condition(v_session.id, v_me, q.needs, false))
  ),
  cand as (
    select 'q'::text as kind, q.id as qid, null::uuid as rid,
           q.question as line,
           -- [v76] Keywords count as words of the line.
           q.question || ' ' || array_to_string(q.keywords, ' ') as match_line,
           q.answer as reply, q.tell,
           q.guarded,
           (q.question in ('Hello', 'Hi', 'How are you?', 'Who are you?',
                           'What is your name?', 'Do you know why you are here?',
                           'Would you like some water?', 'Thank you for coming in.'))
             as small_talk,
           q.priority,
           q.sort_order as so1, 0 as so2
    from open_q q
    union all
    select 'r', q.id, r.id,
           r.reply, r.reply,
           r.response, r.tell,
           false, false,
           q.priority,
           q.sort_order, r.sort_order
    from public.interview_replies r
    join open_q q on q.id = r.question_id
    where v_me is not null
      and exists (
        select 1 from public.interview_asked a
        where a.player_id = v_me and a.question_id = q.id
      )
  )
  select c.*,
         (
           select count(*)
           from jsonb_array_elements(v_concepts) cc
           where exists (
             select 1 from jsonb_array_elements_text(cc) f
             where c.match_line ~* ('\m' || f || '(s|es)?\M')
                or (length(f) >= 5 and word_similarity(f, c.match_line) >= 0.72)
           )
         )::int as hits,
         greatest(similarity(v_clean, c.line),
                  word_similarity(v_clean, c.line))::real as s,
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

  delete from ask_candidates
   where guarded and not (hits >= 2 or sim >= 0.60);

  -- [v76] Among the lines that match at all, priority first. With every
  -- priority 0 this is exactly v58's order: a line with a hit, or a near-
  -- exact sentence, always beat one with neither.
  select * into v_best
  from ask_candidates
  order by (hits > 0 or sim >= 0.50) desc,
           priority desc,
           hits desc,
           (sim >= 0.50) desc,
           (kind = 'q') desc,
           s desc,
           in_thread desc,
           so1, so2
  limit 1;

  -- Nothing in common and nothing close: their own refusal, in turn.
  if v_best.qid is null or (v_best.hits = 0 and v_best.sim < 0.50) then
    select f.interview_declines into v_declines
    from public.folders f where f.id = p_folder_id;

    if coalesce(array_length(v_declines, 1), 0) > 0 then
      select count(*) into v_turn
      from public.session_events e
      where e.session_id = v_session.id
        and e.type = 'interview.declined'
        and e.player_id is not distinct from v_me
        and e.payload ->> 'folder_id' = p_folder_id::text;
      v_line := v_declines[(v_turn % array_length(v_declines, 1)) + 1];
    else
      v_line := coalesce(
        (select f.interview_decline from public.folders f where f.id = p_folder_id),
        'I can''t answer that.');
    end if;

    if v_session.id is not null then
      perform public.emit_event(v_session.id, 'interview.declined',
        jsonb_build_object('folder_id', p_folder_id), v_me);
    end if;

    return query
      select false, null::uuid, null::text, v_line,
             null::text, coalesce(v_best.s, 0)::real, '[]'::jsonb;
    return;
  end if;

  if v_best.heard and not v_best.small_talk then
    select * into v_alt
    from ask_candidates
    where not heard and hits = v_best.hits and hits >= 1
      and (kind = 'q' or sim >= 0.50)
    order by priority desc, (sim >= 0.50) desc, (kind = 'q') desc, s desc, in_thread desc, so1, so2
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

  -- [v76] Is this the first time anyone in the room has had this answer?
  -- Checked before it is written down, so its actions run once per room.
  v_first := v_best.kind = 'q' and v_session.id is not null and not exists (
    select 1 from public.interview_asked a
      join public.players p on p.id = a.player_id
     where a.question_id = v_best.qid
       and p.current_session_id = v_session.id);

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

  if v_session.id is not null then
    perform public.emit_event(v_session.id, 'interview.answered',
      jsonb_build_object('folder_id', p_folder_id, 'question_id', v_best.qid,
                         'reply_id', v_best.rid), v_me);
    if v_first then
      perform public.rule_actions(v_session.id, v_me,
        (select q.actions from public.interview_questions q where q.id = v_best.qid), 0);
    end if;
  end if;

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
-- 6. The story checker knows an answer can show a slide
--
-- check_story() (v73) stops on a slide that waits for a lock that isn't in
-- the case, unless one of the story's own rules shows it. An interview
-- answer that shows it is just as good. v73's function is patched in place:
-- one more "and not exists" on that check. Re-running finds it already there.
-- ---------------------------------------------------------------------------

do $$
declare
  v_def text;
  v_old constant text := $o$and a ->> 'show_slide' = b.id::text);$o$;
  v_new constant text := $n$and a ->> 'show_slide' = b.id::text)
      and not exists (select 1 from public.interview_questions iq
                       join public.folders f on f.id = iq.folder_id
                       cross join lateral jsonb_array_elements(iq.actions) a
                       where f.storyline_id = p_story
                         and a ->> 'show_slide' = b.id::text);$n$;
begin
  select pg_get_functiondef('public.check_story(uuid)'::regprocedure) into v_def;
  if position('public.interview_questions iq' in v_def) = 0 then
    execute replace(v_def, v_old, v_new);
  end if;
end
$$;
