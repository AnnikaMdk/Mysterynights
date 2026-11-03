-- ============================================================================
-- Mystery Nights — phase 70
--
-- Phase 5: characters, and the accusation as a module of its own.
-- See docs/architecture/05-phase-2-8-plan.md, phase 5.
--
-- Two things were shaped like Falling Star and nothing else:
--
--   * The people in a case lived inside files: eleven interview_* columns on
--     folders. Now they are also characters, with the file's own id, kept in
--     step with the file by a trigger, the way story_items is. Interview
--     questions and picks carry the character too. The interview functions
--     still read the files; the Story Builder will write characters.
--
--   * A case could have exactly one culprit (storyline_solutions). Now each
--     case has an accusation_config: one culprit, several right answers, or
--     no accusation at all. Falling Star's is made from its one culprit, and
--     follows it if the culprit is changed in the Control Room. Every way a
--     case is settled now asks accusation_correct() whether a name is right.
--
-- The points for a right name stay in storylines.scoring (schema-v69), so
-- there is one place for a case's numbers.
--
-- Run AFTER schema-v69.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. Characters
-- ---------------------------------------------------------------------------

create table if not exists public.characters (
  -- The person file's own id, for every case made before this file.
  id           uuid primary key,
  story_id     uuid references public.storylines (id) on delete cascade,
  name         text not null,
  role         text,
  portrait_url text,
  figure_url   text,
  room_url     text,
  intro        text,
  decline      text,
  summary      text,
  repeat_line  text,
  "group"      text,
  is_suspect   boolean not null default false,
  sort_order   integer not null default 0
);
create index if not exists characters_story on public.characters (story_id, sort_order);

alter table public.characters enable row level security;

-- The same rule as the person's file: released to you or your room, being
-- interviewed by your room, or you are the game manager.
drop policy if exists characters_select on public.characters;
create policy characters_select on public.characters for select
  to authenticated using (
    public.can_see_item(id)
    or exists (select 1 from public.session_interview_picks p
                where p.folder_id = characters.id
                  and p.session_id = public.current_session_id())
  );
drop policy if exists characters_write on public.characters;
create policy characters_write on public.characters for all
  to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.characters to authenticated;

create or replace function public.characters_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' or new.kind is distinct from 'person' then
    delete from public.characters where id = coalesce(new.id, old.id);
    return null;
  end if;

  insert into public.characters as c
    (id, story_id, name, role, figure_url, room_url, intro, decline, summary,
     repeat_line, "group", is_suspect, sort_order)
  values
    (new.id, new.storyline_id, new.title, new.subject, new.interview_figure_url,
     new.interview_room_url, new.interview_intro, new.interview_decline,
     new.interview_summary, new.interview_repeat, new.interview_group,
     new.is_suspect, new.sort_order)
  on conflict (id) do update set
    story_id = excluded.story_id, name = excluded.name, role = excluded.role,
    figure_url = excluded.figure_url, room_url = excluded.room_url,
    intro = excluded.intro, decline = excluded.decline, summary = excluded.summary,
    repeat_line = excluded.repeat_line, "group" = excluded."group",
    is_suspect = excluded.is_suspect, sort_order = excluded.sort_order;
  return null;
end;
$$;

drop trigger if exists folders_characters on public.folders;
create trigger folders_characters
  after insert or update or delete on public.folders
  for each row execute function public.characters_sync();

insert into public.characters
  (id, story_id, name, role, figure_url, room_url, intro, decline, summary,
   repeat_line, "group", is_suspect, sort_order)
select id, storyline_id, title, subject, interview_figure_url, interview_room_url,
       interview_intro, interview_decline, interview_summary, interview_repeat,
       interview_group, is_suspect, sort_order
from public.folders where kind = 'person'
on conflict (id) do nothing;

-- Questions and picks name the character as well as the file.
alter table public.interview_questions     add column if not exists character_id uuid;
alter table public.session_interview_picks add column if not exists character_id uuid;

create or replace function public.set_character_from_folder()
returns trigger
language plpgsql
as $$
begin
  new.character_id := coalesce(new.character_id, new.folder_id);
  return new;
end;
$$;

drop trigger if exists interview_questions_character on public.interview_questions;
create trigger interview_questions_character
  before insert or update of folder_id, character_id on public.interview_questions
  for each row execute function public.set_character_from_folder();
drop trigger if exists session_interview_picks_character on public.session_interview_picks;
create trigger session_interview_picks_character
  before insert or update of folder_id, character_id on public.session_interview_picks
  for each row execute function public.set_character_from_folder();

update public.interview_questions     set character_id = folder_id where character_id is null;
update public.session_interview_picks set character_id = folder_id where character_id is null;


-- ---------------------------------------------------------------------------
-- 2. The accusation's settings
-- ---------------------------------------------------------------------------

create table if not exists public.accusation_config (
  story_id uuid primary key references public.storylines (id) on delete cascade,
  -- 'one_culprit': one right answer. 'several': any of the answers is right.
  -- 'none': the case has no accusation; it never opens and nobody is marked.
  mode     text not null default 'one_culprit'
           check (mode in ('one_culprit', 'several', 'none')),
  -- [{"character_id": ..., "closing_text": ...}, ...]
  answers  jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  -- Kept for the Story Builder. The screen already asks for a reason.
  reason_required boolean not null default true,
  check (mode <> 'one_culprit' or jsonb_array_length(answers) <= 1)
);

alter table public.accusation_config enable row level security;
-- The answers are the solution: the game manager's alone.
drop policy if exists accusation_config_admin on public.accusation_config;
create policy accusation_config_admin on public.accusation_config for all
  to authenticated using (public.is_admin()) with check (public.is_admin());
grant all on public.accusation_config to authenticated;

-- From the one culprit every case had.
insert into public.accusation_config (story_id, mode, answers)
select sol.storyline_id, 'one_culprit',
       case when sol.culprit_folder_id is null then '[]'::jsonb
            else jsonb_build_array(jsonb_build_object(
                   'character_id', sol.culprit_folder_id, 'closing_text', sol.closing_text)) end
from public.storyline_solutions sol
on conflict (story_id) do nothing;

-- The Control Room still sets the culprit on storyline_solutions. A case
-- with one culprit follows it; a case set up with several, or none, is not
-- overwritten by it.
create or replace function public.accusation_config_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.accusation_config as c (story_id, mode, answers)
  values (new.storyline_id, 'one_culprit',
          case when new.culprit_folder_id is null then '[]'::jsonb
               else jsonb_build_array(jsonb_build_object(
                      'character_id', new.culprit_folder_id, 'closing_text', new.closing_text)) end)
  on conflict (story_id) do update set answers = excluded.answers
  where c.mode = 'one_culprit';
  return null;
end;
$$;

drop trigger if exists storyline_solutions_follow on public.storyline_solutions;
create trigger storyline_solutions_follow
  after insert or update on public.storyline_solutions
  for each row execute function public.accusation_config_follow();

-- Is this name right, for this case? Null when there is nothing to judge by:
-- no accusation, no answer on file, or a name typed rather than picked.
create or replace function public.accusation_correct(p_story uuid, p_suspect uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_suspect is null then null
    when c.story_id is null or c.mode = 'none' or jsonb_array_length(c.answers) = 0 then null
    else exists (select 1 from jsonb_array_elements(c.answers) a
                  where a ->> 'character_id' = p_suspect::text)
  end
  from (select 1) one
  left join public.accusation_config c on c.story_id = p_story;
$$;

revoke all on function public.accusation_correct(uuid, uuid) from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- 3. Every way a case is settled asks accusation_correct()
-- ---------------------------------------------------------------------------

create or replace function public.settle_case(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;
  perform public.settle_case_auto(p_session_id);
end;
$$;

create or replace function public.settle_case_auto(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- No answer on file, or a name that was typed rather than picked, leaves
  -- was_correct null and the screen quiet. Better than guessing at free text
  -- and telling somebody they were wrong when they weren't.
  update public.accusations a
     set was_correct = public.accusation_correct(s.storyline_id, a.suspect_folder_id),
         updated_at = now()
    from public.sessions s
   where s.id = a.session_id and a.session_id = p_session_id;

  update public.sessions
  set accusation_stage = 'settled'
  where id = p_session_id;
end;
$$;

create or replace function public.settle_all_cases()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_changed integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  update public.accusations a
     set was_correct = public.accusation_correct(s.storyline_id, a.suspect_folder_id),
         updated_at = now()
    from public.sessions s
   where a.session_id = s.id
     and s.accusation_stage in ('open', 'revealed')
     and s.status <> 'closed';

  update public.sessions
     set accusation_stage = 'settled'
   where accusation_stage in ('open', 'revealed')
     and status <> 'closed';

  get diagnostics v_changed = row_count;
  return v_changed;
end;
$$;


-- ---------------------------------------------------------------------------
-- 4. A case with no accusation never opens one
--
-- schema-v68's rule_actions(), with only the open_accusation lines changed.
-- The old engine (advance_session_v1) is left exactly as it was: it is the
-- way back, not the way forward.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.rule_actions(p_session uuid, p_player uuid, p_actions jsonb, p_depth integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  e jsonb;
  k text;
  v jsonb;
  x jsonb;
  n integer;
  landed boolean;
begin
  for e in select * from jsonb_array_elements(p_actions) loop
    select key, value into k, v from jsonb_each(e);
    case k
      when 'show_slide' then
        insert into public.session_beats (session_id, beat_id)
        values (p_session, (v #>> '{}')::uuid)
        on conflict do nothing
        returning true into landed;
        if landed then
          perform public.emit_event(p_session, 'slide.shown',
            jsonb_build_object('slide', v), p_player, p_depth + 1);
        end if;
      when 'mark_slide_spent' then
        insert into public.session_beats (session_id, beat_id)
        values (p_session, (v #>> '{}')::uuid)
        on conflict do nothing;
      when 'release', 'revoke' then
        for x in select * from jsonb_array_elements(v) loop
          perform public.rule_release(p_session, (x #>> '{}')::uuid, k = 'release');
        end loop;
      when 'open_accusation' then
        -- A case set up with no accusation never opens one (schema-v70).
        update public.sessions s set accusation_stage = 'open'
         where s.id = p_session and s.accusation_stage = 'closed'
           and not exists (select 1 from public.accusation_config c
                            where c.story_id = s.storyline_id and c.mode = 'none');
      when 'interviews_next_round' then
        select coalesce((v ->> 'count')::integer, st.interview_picks_per_round, 1)
          into n
          from public.sessions s join public.storylines st on st.id = s.storyline_id
         where s.id = p_session;
        update public.sessions
           set interview_round = interview_round + 1,
               interview_picks_allowed = coalesce(n, 1)
         where id = p_session;
      when 'set_flag' then
        delete from public.session_flags f
         where f.session_id = p_session and f.key = v ->> 'key'
           and f.player_id is not distinct from
               case when coalesce((v ->> 'player')::boolean, false) then p_player end;
        insert into public.session_flags (session_id, player_id, key, value)
        values (p_session,
                case when coalesce((v ->> 'player')::boolean, false) then p_player end,
                v ->> 'key', v -> 'value');
      when 'emit' then
        perform public.emit_event(p_session, v ->> 'type',
          coalesce(v -> 'payload', '{}'::jsonb), p_player, p_depth + 1);
      else
        raise exception 'Unknown rule action %.', k;
    end case;
  end loop;
end;
$function$;
