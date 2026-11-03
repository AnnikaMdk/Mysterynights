-- ============================================================================
-- Mystery Nights — phase 72
--
-- Phase 7: what the Story Builder needs from the database.
-- See docs/architecture/05-phase-2-8-plan.md, phase 7.
--
-- Decided on 3 November 2026: no revisions and no author roles. Players
-- always play the story as it is now, and only the game manager edits it.
-- So this file has two things:
--
--   * Test rooms. The manager opens one from the builder to play a story
--     through. It is marked, and never appears in the standings.
--
--   * check_story(). Reads a story and says what is wrong with it, in
--     sentences: a slide waiting for a lock nobody can reach, a thing that
--     is never handed out, a rule that names something that is not in the
--     story, a story with no ending.
--
-- Run AFTER schema-v71.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. Test rooms
-- ---------------------------------------------------------------------------

alter table public.sessions add column if not exists is_test boolean not null default false;

-- Opens a test room on a story and seats the game manager in it, the way
-- start_session() seats whoever opens a room. Returns the room.
create or replace function public.start_test_room(p_story uuid)
returns public.sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.sessions;
  v_title text;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;
  select title into v_title from public.storylines where id = p_story;
  if v_title is null then
    raise exception 'No such case.';
  end if;

  select * into v_room
  from public.start_session(p_story, 'Test: ' || v_title, true);
  update public.sessions set is_test = true, status = 'open'
   where id = v_room.id
  returning * into v_room;
  return v_room;
end;
$$;

revoke all on function public.start_test_room(uuid) from public, anon;
grant execute on function public.start_test_room(uuid) to authenticated;

-- The ledger's standings, without test rooms. schema-v69's function with
-- one line added; the old sum (leaderboard_v1) is the way back and is left
-- exactly as it was.
create or replace function public.leaderboard_ledger()
 returns table(session_id uuid, room text, locks_opened integer, scenes_found integer,
               named_right integer, adjustment integer, score integer, is_mine boolean)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with mine as (
    select s.storyline_id from public.sessions s where s.id = public.current_session_id()
  ),
  rooms as (
    select s.id, s.name from public.sessions s
    where (public.is_admin() or s.storyline_id = (select storyline_id from mine))
      -- A room the manager opened to try a story out is not in the hall.
      and not s.is_test
  ),
  tally as (
    select r.id, r.name,
      count(*) filter (where p.source = 'locks')::integer as locks_opened,
      count(*) filter (where p.source = 'scenes')::integer as scenes_found,
      count(*) filter (where p.source = 'accusation')::integer as named_right,
      coalesce(sum(p.points), 0)::integer as points,
      coalesce((select sc.adjustment from public.session_scores sc where sc.session_id = r.id), 0)::integer
        as adjustment
    from rooms r
    left join public.session_points p on p.session_id = r.id
    group by r.id, r.name
  )
  select t.id, t.name, t.locks_opened, t.scenes_found, t.named_right, t.adjustment,
         (t.points + t.adjustment)::integer,
         t.id = public.current_session_id()
  from tally t
  order by (t.points + t.adjustment) desc, t.name asc;
$function$;


-- ---------------------------------------------------------------------------
-- 2. check_story()
--
-- One row per problem. 'stop' means the story cannot be played through as
-- it stands; 'note' means it can, but something looks unintended.
-- ---------------------------------------------------------------------------

create or replace function public.check_story(p_story uuid)
returns table (level text, problem text, ref uuid)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_mode text;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  select coalesce(c.mode, 'one_culprit') into v_mode
  from (select 1) one left join public.accusation_config c on c.story_id = p_story;

  -- Things handed out by something: a slide, a request, or one of the
  -- story's own rules.
  if to_regclass('pg_temp._given') is null then
    create temporary table _given (item_id uuid) on commit drop;
  end if;
  delete from _given;
  insert into _given
    select folder_id from public.beat_folder_releases r join public.storyline_beats b on b.id = r.beat_id where b.storyline_id = p_story
    union select lock_id from public.beat_lock_releases r join public.storyline_beats b on b.id = r.beat_id where b.storyline_id = p_story
    union select device_id from public.beat_device_releases r join public.storyline_beats b on b.id = r.beat_id where b.storyline_id = p_story
    union select floor_plan_id from public.beat_plan_releases r join public.storyline_beats b on b.id = r.beat_id where b.storyline_id = p_story
    union select folder_id from public.request_folder_releases r join public.storyline_requests q on q.id = r.request_id where q.storyline_id = p_story
    union select lock_id from public.request_lock_releases r join public.storyline_requests q on q.id = r.request_id where q.storyline_id = p_story
    union select device_id from public.request_device_releases r join public.storyline_requests q on q.id = r.request_id where q.storyline_id = p_story
    union select (x #>> '{}')::uuid from public.story_rules sr
            cross join lateral jsonb_array_elements(sr.actions) a
            cross join lateral jsonb_array_elements(a -> 'release') x
          where sr.story_id = p_story and sr.enabled and a ? 'release';

  -- No slides at all.
  if not exists (select 1 from public.storyline_beats where storyline_id = p_story) then
    return query select 'stop', 'The case has no slides yet, so nothing happens when a room starts.', null::uuid;
  end if;

  -- Nothing starts it.
  if exists (select 1 from public.storyline_beats where storyline_id = p_story)
     and not exists (select 1 from public.storyline_beats
                      where storyline_id = p_story and trigger_kind = 'start') then
    return query select 'stop', 'No slide shows when the room starts, so the players begin with a blank screen.', null::uuid;
  end if;

  -- A slide waiting for a lock that is not in the case, or never handed out.
  return query
    select 'stop', 'Slide ' || b.sort_order || ' (' || b.title || ') waits for a lock that is not in this case.', b.id
    from public.storyline_beats b
    where b.storyline_id = p_story and b.trigger_kind = 'lock_solved'
      and not exists (select 1 from public.locks l where l.id = b.trigger_lock_id and l.storyline_id = p_story);
  return query
    select 'stop', 'Slide ' || b.sort_order || ' (' || b.title || ') waits for ' || l.title
                   || ', but nothing ever hands that lock out.', b.id
    from public.storyline_beats b
    join public.locks l on l.id = b.trigger_lock_id and l.storyline_id = p_story
    where b.storyline_id = p_story and b.trigger_kind = 'lock_solved'
      and l.id not in (select item_id from _given);

  -- Things in the case that nothing hands out.
  return query
    select 'note', initcap(case i.module_id when 'files' then 'file' when 'locks' then 'lock'
                                             when 'devices' then 'device' else 'scene' end)
                   || ' "' || i.title || '" is never handed out by a slide, a request or a rule.', i.id
    from public.story_items i
    where i.story_id = p_story and i.id not in (select item_id from _given)
      -- A person can be met in the interview rooms without their file.
      and not exists (select 1 from public.characters c where c.id = i.id);

  -- A lock that cannot be opened.
  return query
    select 'stop', 'Lock "' || l.title || '" has no answer.', l.id
    from public.locks l where l.storyline_id = p_story and coalesce(btrim(l.solution), '') = '';

  -- A rule that names something that is not in the case.
  return query
    select 'stop', 'Rule "' || sr.name || '" hands out something that is not in this case.', sr.id
    from public.story_rules sr
    where sr.story_id = p_story and sr.enabled and sr.source = 'author'
      and exists (select 1 from jsonb_array_elements(sr.actions) a
                   cross join lateral jsonb_array_elements(coalesce(a -> 'release', a -> 'revoke')) x
                   where (a ? 'release' or a ? 'revoke')
                     and not exists (select 1 from public.story_items i
                                      where i.id = (x #>> '{}')::uuid and i.story_id = p_story));
  return query
    select 'stop', 'Rule "' || sr.name || '" shows a slide that is not in this case.', sr.id
    from public.story_rules sr
    where sr.story_id = p_story and sr.enabled and sr.source = 'author'
      and exists (select 1 from jsonb_array_elements(sr.actions) a
                   where a ? 'show_slide'
                     and not exists (select 1 from public.storyline_beats b
                                      where b.id = (a ->> 'show_slide')::uuid and b.storyline_id = p_story));

  -- A rule waiting on something nothing sends.
  return query
    select 'note', 'Rule "' || sr.name || '" waits for "' || sr.on_event
                   || '", which nothing in this case sends. It will never run.', sr.id
    from public.story_rules sr
    where sr.story_id = p_story and sr.enabled and sr.source = 'author'
      and sr.on_event not in ('session.advance', 'slide.shown', 'request.granted', 'lock.solved', 'timeline.completed', 'timeline.failed')
      and not exists (select 1 from public.story_rules o
                       cross join lateral jsonb_array_elements(o.actions) a
                       where o.story_id = p_story and a ? 'emit' and a -> 'emit' ->> 'type' = sr.on_event);

  -- No ending.
  if v_mode <> 'none' then
    if not exists (select 1 from public.storyline_beats
                    where storyline_id = p_story and opens_accusation) then
      return query select 'stop', 'No slide opens the accusation, so the case never ends. Mark the slide that should, or set the accusation to none.', null::uuid;
    end if;
    if not exists (select 1 from public.accusation_config c
                    where c.story_id = p_story and jsonb_array_length(c.answers) > 0) then
      return query select 'stop', 'Nobody is marked as the right answer, so every accusation will be left unjudged.', null::uuid;
    end if;
  end if;
end;
$$;

revoke all on function public.check_story(uuid) from public, anon;
grant execute on function public.check_story(uuid) to authenticated;
