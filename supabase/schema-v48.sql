-- ============================================================================
-- Mystery Nights — phase 48
--
-- The prepared questions are not handed over any more.
--
-- A team walked into the room and found the interview already written for
-- them: thirty questions in a list, each one a fact they had not earned, and
-- the work became clicking down a column. The box where they type what they
-- actually want to ask was the point, and the list beside it was the reason
-- nobody used it.
--
-- So the list is off by default, per room, and the game manager turns it on
-- for a team who is genuinely getting nothing out of somebody.
--
-- The important part: this is a REAL withdrawal, not a hidden div. The policy
-- below stops the rows reaching the browser at all. Typing still works,
-- because ask_interview() is security definer and reads the bank itself —
-- it matches their words server-side and returns the one answer they earned,
-- exactly as before. A team with the list switched off can still ask anything
-- and get everything; they just have to think of it.
--
-- Run AFTER schema-v44.sql (whose policy this replaces) and schema-v43.sql.
-- Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The switch, per room
-- ---------------------------------------------------------------------------

alter table public.sessions
  add column if not exists show_interview_questions boolean not null default false;

comment on column public.sessions.show_interview_questions is
  'Off by default: the room types its own questions. The game manager turns '
  'it on to hand a stuck team the prepared list.';


-- ---------------------------------------------------------------------------
-- 2. The list answers to the switch
--
-- v44''s policy with one clause added. Everything else is unchanged: a pick
-- in the current round, or a folder released to this player, still decides
-- WHICH person''s questions could be read — the switch only decides whether
-- any of them may be listed at all.
--
-- The admin branch is untouched, so the manager and the preview screens still
-- see everything.
-- ---------------------------------------------------------------------------

drop policy if exists interview_questions_select on public.interview_questions;
create policy interview_questions_select on public.interview_questions
  for select
  to authenticated
  using (
    public.is_admin()
    or (
      coalesce((
        select s.show_interview_questions
        from public.sessions s
        where s.id = public.current_session_id()
      ), false)
      and (
        exists (
          select 1
          from public.session_interview_picks p
          join public.sessions s on s.id = p.session_id
          where p.folder_id = interview_questions.folder_id
            and p.session_id = public.current_session_id()
            and p.round = s.interview_round
        )
        or exists (
          select 1 from public.player_access pa
          where pa.folder_id = interview_questions.folder_id
            and pa.player_id = public.current_player_id()
        )
      )
    )
  );


-- ---------------------------------------------------------------------------
-- Check it
--
--   update public.sessions set show_interview_questions = true
--   where join_code = 'XXXXXX';
--
-- With it false, a player's select on interview_questions returns nothing and
-- ask_interview() still answers in full. With it true, the list comes back.
-- ---------------------------------------------------------------------------
