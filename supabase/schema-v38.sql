-- ============================================================================
-- Mystery Nights — phase 38
--
-- You cannot interview somebody whose file you have not read.
--
-- The case no longer hands people over. Slides 11 and 12 put the heads and
-- the staff in the building, and a team that wants to read about one asks the
-- desk for the file. That makes a chain the menu has to understand:
--
--   ask for the file  ->  the person appears  ->  ask for the interview
--
-- request_menu() has listed every interview entry its beat allows since v29,
-- whether or not the person had been released, because until now a beat
-- released them both at once and the two could not come apart. They can now.
-- An unreleased person on the menu is an entry that looks available, costs a
-- team the click, and comes back as a raised exception rather than an answer.
--
-- So the menu drops interview rows for anybody whose file has not been
-- released to this case. submit_request() already refuses them; this stops
-- them being offered.
--
-- Nothing else changes. Preset rows behave as they did, and an interview is
-- still answered by the rules rather than by the author.
--
-- Run AFTER schema-v30.sql. Idempotent: safe to re-run.
-- ============================================================================

drop function if exists public.request_menu();

create or replace function public.request_menu()
returns table (
  request_id uuid,
  label      text,
  answered   boolean,
  granted    boolean,  -- null until answered
  response   text,     -- null until answered
  asked_at   timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select s.id as session_id, s.storyline_id
    from public.sessions s
    where s.id = public.current_session_id()
  )
  select r.id,
         r.label,
         sr.request_id is not null,
         sr.was_granted,
         sr.response,
         sr.asked_at
  from public.storyline_requests r
  join me on r.storyline_id = me.storyline_id
  left join public.session_requests sr
    on sr.request_id = r.id and sr.session_id = me.session_id
  where (
      r.available_from_beat_id is null
      or exists (
        select 1 from public.session_beats sb
        where sb.session_id = me.session_id
          and sb.beat_id = r.available_from_beat_id
      )
    )
    and (
      r.requires_request_id is null
      or exists (
        select 1 from public.session_requests prev
        where prev.session_id = me.session_id
          and prev.request_id = r.requires_request_id
      )
    )
    -- An interview is only offered once that person's file is on the desk.
    and (
      r.interview_folder_id is null
      or exists (
        select 1 from public.session_access sa
        where sa.session_id = me.session_id
          and sa.folder_id = r.interview_folder_id
      )
    )
  order by r.sort_order, r.label;
$$;

grant execute on function public.request_menu() to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- As a player, before asking for anybody's file: select * from request_menu();
--   -> the personnel files, and no interviews.
-- After asking for one: that person's interview appears and nobody else's.
