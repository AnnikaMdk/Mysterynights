-- ============================================================================
-- Mystery Nights — phase 73
--
-- Phase 8, part 1: the engine takes any module.
-- See docs/architecture/05-phase-2-8-plan.md, phase 8.
--
-- The test the plan set for the whole design was a new module, the
-- timeline, built with no change to the engine. Three things in the engine
-- still knew only the four kinds of thing there were, so they come first,
-- on their own, before the module:
--
--   * story_items accepted only 'files', 'locks', 'devices' and 'scenes'.
--     Now any module id.
--   * Handing a thing out (the release action) wrote one of the four old
--     access tables. A module with no old table now writes the new one,
--     session_item_access, directly; it is the truth for that module.
--   * desk_items() returned only the four kinds. A thing of any other
--     module now comes back too, as its story_items row, and the module's
--     own screen reads the rest under can_see_item().
--
-- Nothing changes for the four kinds there were.
--
-- Run AFTER schema-v72.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. Any module may list its things
-- ---------------------------------------------------------------------------

alter table public.story_items drop constraint if exists story_items_module_id_check;
alter table public.story_items
  add constraint story_items_module_id_check check (module_id ~ '^[a-z][a-z_]{0,30}$');


-- ---------------------------------------------------------------------------
-- 2. Handing out a thing of any module
--
-- schema-v68's rule_release(), with the new tables written directly for a
-- module that has no old access table.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.rule_release(p_session uuid, p_item uuid, p_give boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  m text;
begin
  select module_id into m from public.story_items where id = p_item;
  -- Not a thing in any case: nothing to hand out.
  if m is null then
    return;
  end if;
  if p_give then
    case m
      when 'files'   then insert into public.session_access (session_id, folder_id) values (p_session, p_item) on conflict do nothing;
      when 'locks'   then insert into public.session_lock_access (session_id, lock_id) values (p_session, p_item) on conflict do nothing;
      when 'devices' then insert into public.session_device_access (session_id, device_id) values (p_session, p_item) on conflict do nothing;
      when 'scenes'  then insert into public.session_floor_plan_access (session_id, floor_plan_id) values (p_session, p_item) on conflict do nothing;
      -- Any other module: the new table is its only one.
      else insert into public.session_item_access (session_id, item_id) values (p_session, p_item) on conflict do nothing;
    end case;
  else
    case m
      when 'files'   then delete from public.session_access where session_id = p_session and folder_id = p_item;
      when 'locks'   then delete from public.session_lock_access where session_id = p_session and lock_id = p_item;
      when 'devices' then delete from public.session_device_access where session_id = p_session and device_id = p_item;
      when 'scenes'  then delete from public.session_floor_plan_access where session_id = p_session and floor_plan_id = p_item;
      else delete from public.session_item_access where session_id = p_session and item_id = p_item;
    end case;
  end if;
end;
$function$;

-- ---------------------------------------------------------------------------
-- 3. The desk shows a thing of any module
--
-- schema-v67's desk_items(), with the other modules let through. Their
-- `item` is the story_items row: id, title, kind, place. The module's own
-- screen reads the rest.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.desk_items()
 RETURNS TABLE(item_id uuid, module_id text, title text, place_id uuid, carryable boolean, sort_order integer, item jsonb)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with mine as (
    select a.item_id from public.session_item_access a
     where a.session_id = (select public.current_session_id())
    union
    select a.item_id from public.player_item_access a
     where a.player_id = (select public.current_player_id())
  )
  select i.id, i.module_id, i.title, i.place_id, i.carryable, i.sort_order,
         coalesce(to_jsonb(f), to_jsonb(p), to_jsonb(l), to_jsonb(d),
                  case when i.module_id not in ('files', 'scenes', 'locks', 'devices') then to_jsonb(i) end)
  from mine m
  join public.story_items i on i.id = m.item_id
  left join public.folders f        on i.module_id = 'files'   and f.id = i.id
  left join public.floor_plans p    on i.module_id = 'scenes'  and p.id = i.id
  left join public.locks_public l   on i.module_id = 'locks'   and l.id = i.id
  left join public.devices_public d on i.module_id = 'devices' and d.id = i.id
  -- A row the caller may not read comes back empty from its join: leave it
  -- out, as the old embedded reads did.
  where coalesce(f.id, p.id, l.id, d.id) is not null
     or i.module_id not in ('files', 'scenes', 'locks', 'devices')
  order by i.sort_order, i.id;
$function$;

-- ---------------------------------------------------------------------------
-- 4. Restarting a room, for any module
--
-- A module keeps its own rows per room (a timeline's tries, say). It cannot
-- edit restart_session(), so restart_session() says the room started again
-- by counting up restart_count, and a module listens with a trigger:
--
--   create trigger my_module_restart
--     after update of restart_count on public.sessions
--     for each row execute function my_module_clear();
--
-- schema-v68's function, with the lines marked below added.
-- ---------------------------------------------------------------------------

alter table public.sessions add column if not exists restart_count integer not null default 0;

CREATE OR REPLACE FUNCTION public.restart_session(p_session_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_session public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can restart a case.';
  end if;

  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    raise exception 'No such case.';
  end if;

  delete from public.session_access            where session_id = p_session_id;
  delete from public.session_floor_plan_access where session_id = p_session_id;
  delete from public.session_lock_access       where session_id = p_session_id;
  delete from public.session_device_access     where session_id = p_session_id;
  delete from public.session_interview_picks   where session_id = p_session_id;
  delete from public.session_requests          where session_id = p_session_id;
  -- The bag came in v62 and was never added here, so a restarted team kept
  -- what they had carried.
  delete from public.session_bag               where session_id = p_session_id;
  -- What the rules remember about the room.
  delete from public.session_rules_fired       where session_id = p_session_id;
  delete from public.session_flags             where session_id = p_session_id;
  delete from public.session_events            where session_id = p_session_id;
  -- What any other module was given (schema-v73): the four old kinds empty
  -- through their own tables above; this is the rest.
  delete from public.session_item_access       where session_id = p_session_id;
  -- Tell every module the room starts again, so each clears its own rows.
  update public.sessions set restart_count = restart_count + 1 where id = p_session_id;

  update public.sessions
     set interview_round = 1,
         interview_picks_allowed = 1
   where id = p_session_id;

  -- Everything personal that belongs to this room: locks, tries, scenes,
  -- devices, the phone's locked note, and what each person in the interview
  -- room remembers being asked.
  perform public.clear_player_progress(p.id)
  from public.players p
  where p.current_session_id = p_session_id;

  delete from public.accusations  where session_id = p_session_id;
  update public.sessions set accusation_stage = 'closed' where id = p_session_id;

  delete from public.session_ready where session_id = p_session_id;
  delete from public.session_beats where session_id = p_session_id;

  -- Pins and threads are deliberately untouched: that is their thinking.

  perform public.advance_session(p_session_id);
end;
$function$;
