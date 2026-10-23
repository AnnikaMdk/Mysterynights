-- ============================================================================
-- Mystery Nights — phase 52
--
-- The matcher learns that words mean the same thing.
--
-- The room understood wording, not meaning. A player who typed "where were
-- you that evening" got a refusal from somebody who had a whole answer
-- written about Thursday NIGHT, because the two sentences share no word. The
-- fix is not a model. It is a list.
--
-- Each content word a player types now becomes a CONCEPT carrying every word
-- that means the same thing in this case, and a question is ranked on how
-- many concepts it covers. A concept counts once however many of its words a
-- question happens to use, so a long group cannot shout down a short one.
--
-- Also: the word-length floor drops from four letters to three. "gun", "car",
-- "job" and "met" were being thrown away before anything looked at them.
--
-- The groups are in a table, not in the function, so they can be edited
-- without a migration:
--
--   update public.match_synonyms set words = words || 'motive'
--   where 'leak' = any(words);
--
-- Nothing here changes what anybody says. The matcher still returns a row an
-- author wrote or that person's own refusal.
--
-- Run AFTER schema-v50.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The list
--
-- Written for THIS case. A group earns its place only if somebody at a table
-- might reasonably reach for that word — this is not a general thesaurus, and
-- a group that is too broad makes every question match everything.
-- ---------------------------------------------------------------------------

create table if not exists public.match_synonyms (
  id    integer primary key,
  words text[] not null
);

alter table public.match_synonyms enable row level security;
-- No policy on purpose: only ask_interview() reads it, and that is security
-- definer. Nothing about the list should reach a browser.

comment on table public.match_synonyms is
  'Words that mean the same thing to the interview matcher. One row per idea.';

insert into public.match_synonyms (id, words) values
  (1, array['night', 'nights', 'evening', 'tonight', 'dark', 'late']),
  (2, array['thursday', 'thurs']),
  (3, array['wednesday', 'weds', 'wed']),
  (4, array['friday', 'fri']),
  (5, array['morning', 'dawn', 'early']),
  (6, array['yesterday', 'today', 'day']),
  (7, array['time', 'times', 'hour', 'hours', 'clock', 'minute', 'when']),
  (8, array['gun', 'guns', 'rifle', 'rifles', 'weapon', 'weapons', 'firearm', 'round', 'rounds', 'bullet', 'cartridge', 'ammunition', 'ammo', 'shell']),
  (9, array['armory', 'armoury', 'rack', 'store', 'storeroom', 'stores', 'quartermaster']),
  (10, array['shot', 'shoot', 'shooting', 'fired', 'firing', 'kill', 'killed', 'killing', 'murder', 'murdered', 'assassinate', 'assassination', 'attack']),
  (11, array['window', 'windows', 'glass', 'pane', 'panes']),
  (12, array['president', 'hale', 'richard', 'boss', 'chief', 'director']),
  (13, array['chair', 'directorate', 'successor', 'succession', 'promotion', 'promoted', 'replace', 'replacement', 'appoint', 'appointed', 'job']),
  (14, array['blake', 'adrian', 'keystone']),
  (15, array['carter', 'daniel', 'bluepoint']),
  (16, array['reed', 'marcus', 'northwind']),
  (17, array['cole', 'ethan', 'halflight']),
  (18, array['morgan', 'victoria', 'meridian']),
  (19, array['house', 'home', 'residence', 'property', 'place']),
  (20, array['cabin', 'lodge', 'retreat', 'hideout']),
  (21, array['door', 'doors', 'gate', 'keypad', 'entrance']),
  (22, array['lock', 'locked', 'code', 'codes', 'passcode', 'password', 'pin', 'combination']),
  (23, array['phone', 'phones', 'mobile', 'handset', 'cell', 'cellphone']),
  (24, array['laptop', 'computer', 'notebook', 'machine', 'machines']),
  (25, array['console', 'workstation', 'terminal', 'desk', 'station']),
  (26, array['wallet', 'purse', 'pocket']),
  (27, array['cutting', 'cuttings', 'clipping', 'clippings', 'newspaper', 'newspapers', 'paper', 'papers', 'press', 'article', 'articles']),
  (28, array['file', 'files', 'dossier', 'record', 'records', 'folder', 'paperwork', 'document', 'documents']),
  (29, array['log', 'logs', 'journal', 'ledger', 'book', 'entry', 'entries']),
  (30, array['order', 'orders', 'tasking', 'taskings', 'warrant', 'authority', 'authorisation', 'authorization', 'clearance', 'signature', 'signed']),
  (31, array['badge', 'pass', 'access', 'credentials']),
  (32, array['suspend', 'suspended', 'suspension', 'reviewed', 'review']),
  (33, array['drug', 'drugged', 'drugs', 'sedative', 'sedated', 'poison', 'poisoned', 'spiked', 'asleep', 'unconscious']),
  (34, array['doctor', 'physician', 'medical', 'medicine', 'health', 'clinic', 'price']),
  (35, array['leak', 'leaked', 'leaking', 'leaks', 'spy', 'mole', 'breach', 'traitor', 'betray', 'betrayed', 'informant', 'source']),
  (36, array['money', 'payment', 'paid', 'bribe', 'bribed', 'cash', 'funds', 'account']),
  (37, array['travel', 'travelled', 'traveled', 'travelling', 'traveling', 'abroad', 'overseas', 'trip', 'away', 'flight', 'flew', 'foreign']),
  (38, array['alibi', 'whereabouts', 'location', 'where']),
  (39, array['lie', 'lies', 'lying', 'lied', 'liar', 'truth', 'honest', 'truthful']),
  (40, array['meet', 'met', 'meeting', 'saw', 'seen', 'spoke', 'spoken', 'talked']),
  (41, array['friend', 'friends', 'friendship', 'close', 'relationship', 'know', 'knew']),
  (42, array['angry', 'anger', 'upset', 'argue', 'argued', 'argument', 'fight', 'row']),
  (43, array['afraid', 'scared', 'frightened', 'worried', 'nervous']),
  (44, array['hide', 'hiding', 'hidden', 'conceal', 'concealed', 'secret', 'secrets'])
on conflict (id) do update set words = excluded.words;

-- Groups removed from the list above are removed here too.
delete from public.match_synonyms where id > 44;

create index if not exists match_synonyms_words_idx
  on public.match_synonyms using gin (words);


-- ---------------------------------------------------------------------------
-- 2. The matcher, reading it
--
-- v50's function with three changes: the length floor, the concepts, and the
-- count. Everything else — the access test, the politeness stripping, the
-- answer scoring, the follow-up replies — is exactly as it was.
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
  v_concepts jsonb;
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
--   select matched, question, score
--   from public.ask_interview('<folder>', 'where were you that evening');
--
-- Should find the Thursday night question, which shares no word with it.
-- ---------------------------------------------------------------------------
