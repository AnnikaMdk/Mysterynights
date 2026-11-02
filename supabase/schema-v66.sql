-- ============================================================================
-- Mystery Nights — phase 66
--
-- Phase 2, part 2: the read rules use can_see_item().
-- See docs/architecture/05-phase-2-8-plan.md, phase 2, step 5.
--
-- Six policies and three views asked the seven old access tables whether a
-- player may see something. Each now asks can_see_item() (schema-v65), which
-- reads the two new tables. The answer is the same, because the triggers in
-- v65 keep the new tables equal to the old ones; the golden run, the leak
-- test and the parity check were run after every section on its own.
--
-- One section per table. Each ends with an UNDO block: the rule exactly as
-- it was, to run by hand if that one table misbehaves. The old tables are
-- still written, so undoing a section needs no data moved.
--
-- Not changed here: functions such as try_lock() and open_device() still
-- check the old tables themselves. They agree with the new ones, and they
-- move when the old tables are retired.
--
-- Run AFTER schema-v65.sql. Idempotent: safe to re-run.
-- ============================================================================


-- --- section: evidence -------------------------------------------------------

drop policy if exists evidence_select on public.evidence;
create policy evidence_select on public.evidence for select
  to authenticated using (public.can_see_item(folder_id));

-- UNDO:
--   drop policy if exists evidence_select on public.evidence;
--   create policy evidence_select on public.evidence for select
--     to authenticated using (
--       public.is_admin()
--       or exists (select 1 from public.session_access sa
--                   where sa.folder_id = evidence.folder_id
--                     and sa.session_id = public.current_session_id())
--       or exists (select 1 from public.player_access pa
--                   where pa.folder_id = evidence.folder_id
--                     and pa.player_id = public.current_player_id()));


-- --- section: floor_plans ----------------------------------------------------

drop policy if exists floor_plans_select on public.floor_plans;
create policy floor_plans_select on public.floor_plans for select
  to authenticated using (public.can_see_item(id));

-- UNDO:
--   drop policy if exists floor_plans_select on public.floor_plans;
--   create policy floor_plans_select on public.floor_plans for select
--     to authenticated using (
--       public.is_admin()
--       or exists (select 1 from public.session_floor_plan_access sa
--                   where sa.floor_plan_id = floor_plans.id
--                     and sa.session_id = public.current_session_id())
--       or exists (select 1 from public.player_floor_plan_access pa
--                   where pa.floor_plan_id = floor_plans.id
--                     and pa.player_id = public.current_player_id()));


-- --- section: folder_pages ---------------------------------------------------

drop policy if exists folder_pages_select on public.folder_pages;
create policy folder_pages_select on public.folder_pages for select
  to authenticated using (public.can_see_item(folder_id));

-- UNDO:
--   drop policy if exists folder_pages_select on public.folder_pages;
--   create policy folder_pages_select on public.folder_pages for select
--     to authenticated using (
--       public.is_admin()
--       or exists (select 1 from public.session_access sa
--                   where sa.folder_id = folder_pages.folder_id
--                     and sa.session_id = public.current_session_id())
--       or exists (select 1 from public.player_access pa
--                   where pa.folder_id = folder_pages.folder_id
--                     and pa.player_id = public.current_player_id()));


-- --- section: folders --------------------------------------------------------
-- A room can also read the person it is interviewing, released or not.

drop policy if exists folders_select on public.folders;
create policy folders_select on public.folders for select
  to authenticated using (
    public.can_see_item(id)
    or exists (select 1 from public.session_interview_picks p
                where p.folder_id = folders.id
                  and p.session_id = public.current_session_id())
  );

-- UNDO:
--   drop policy if exists folders_select on public.folders;
--   create policy folders_select on public.folders for select
--     to authenticated using (
--       public.is_admin()
--       or exists (select 1 from public.session_access sa
--                   where sa.folder_id = folders.id
--                     and sa.session_id = public.current_session_id())
--       or exists (select 1 from public.session_interview_picks p
--                   where p.folder_id = folders.id
--                     and p.session_id = public.current_session_id())
--       or exists (select 1 from public.player_access pa
--                   where pa.folder_id = folders.id
--                     and pa.player_id = public.current_player_id()));


-- --- section: interview_questions --------------------------------------------
-- Deliberately not can_see_item(): a file released to the whole room does
-- not open its questions. Only this round's interview does, or the file
-- given to you personally. Only that last part moves.

drop policy if exists interview_questions_select on public.interview_questions;
create policy interview_questions_select on public.interview_questions for select
  to authenticated using (
    public.is_admin()
    or (
      coalesce((select s.show_interview_questions from public.sessions s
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

-- UNDO:
--   drop policy if exists interview_questions_select on public.interview_questions;
--   create policy interview_questions_select on public.interview_questions for select
--     to authenticated using (
--       public.is_admin()
--       or (
--         coalesce((select s.show_interview_questions from public.sessions s
--                    where s.id = public.current_session_id()), false)
--         and (
--           exists (select 1 from public.session_interview_picks p
--                     join public.sessions s on s.id = p.session_id
--                    where p.folder_id = interview_questions.folder_id
--                      and p.session_id = public.current_session_id()
--                      and p.round = s.interview_round)
--           or exists (select 1 from public.player_access pa
--                       where pa.folder_id = interview_questions.folder_id
--                         and pa.player_id = public.current_player_id()))));


-- --- section: interview_replies ----------------------------------------------

drop policy if exists interview_replies_select on public.interview_replies;
create policy interview_replies_select on public.interview_replies for select
  to authenticated using (
    public.is_admin()
    or exists (select 1 from public.interview_questions q
                where q.id = interview_replies.question_id
                  and public.can_see_item(q.folder_id))
  );

-- UNDO:
--   drop policy if exists interview_replies_select on public.interview_replies;
--   create policy interview_replies_select on public.interview_replies for select
--     to authenticated using (
--       public.is_admin()
--       or exists (select 1 from public.interview_questions q
--                   where q.id = interview_replies.question_id
--                     and (exists (select 1 from public.session_access sa
--                                   where sa.folder_id = q.folder_id
--                                     and sa.session_id = public.current_session_id())
--                       or exists (select 1 from public.player_access pa
--                                   where pa.folder_id = q.folder_id
--                                     and pa.player_id = public.current_player_id()))));


-- --- section: locks_public ---------------------------------------------------

create or replace view public.locks_public
with (security_invoker = false)
as
select l.id, l.storyline_id, l.title, l.prompt, l.image_url, l.kind,
       l.code_length, l.max_attempts, l.sort_order, l.place_id, l.carryable
from public.locks l
where public.can_see_item(l.id);

alter view public.locks_public set (security_invoker = false);
grant select on public.locks_public to anon, authenticated;

-- UNDO:
--   create or replace view public.locks_public with (security_invoker = false) as
--   select l.id, l.storyline_id, l.title, l.prompt, l.image_url, l.kind,
--          l.code_length, l.max_attempts, l.sort_order, l.place_id, l.carryable
--   from public.locks l
--   where public.is_admin()
--      or exists (select 1 from public.session_lock_access sa
--                  where sa.lock_id = l.id and sa.session_id = public.current_session_id())
--      or exists (select 1 from public.player_lock_access pa
--                  where pa.lock_id = l.id and pa.player_id = public.current_player_id());


-- --- section: devices_public -------------------------------------------------

create or replace view public.devices_public
with (security_invoker = false)
as
select d.id, d.storyline_id, d.kind, d.label, d.owner_name, d.lock_hint,
       (d.password is not null) as is_locked,
       d.max_attempts, d.sort_order, d.created_at,
       d.place_id,
       d.carryable
from public.devices d
where public.can_see_item(d.id);

alter view public.devices_public set (security_invoker = false);
grant select on public.devices_public to anon, authenticated;

-- UNDO: schema-v63.sql, which is the whole of this view as it was.


-- --- section: floor_plan_hotspots_public -------------------------------------

create or replace view public.floor_plan_hotspots_public
with (security_invoker = false)
as
select h.id, h.floor_plan_id, h.label, h.x, h.y, h.w, h.h, h.sort_order
from public.floor_plan_hotspots h
where public.can_see_item(h.floor_plan_id);

alter view public.floor_plan_hotspots_public set (security_invoker = false);
grant select on public.floor_plan_hotspots_public to authenticated;

-- UNDO:
--   create or replace view public.floor_plan_hotspots_public with (security_invoker = false) as
--   select h.id, h.floor_plan_id, h.label, h.x, h.y, h.w, h.h, h.sort_order
--   from public.floor_plan_hotspots h
--   where public.is_admin()
--      or exists (select 1 from public.session_floor_plan_access sa
--                  where sa.floor_plan_id = h.floor_plan_id
--                    and sa.session_id = public.current_session_id())
--      or exists (select 1 from public.player_floor_plan_access pa
--                  where pa.floor_plan_id = h.floor_plan_id
--                    and pa.player_id = public.current_player_id());
