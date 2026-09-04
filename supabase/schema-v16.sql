-- ============================================================================
-- Mystery Nights — phase 16
--
-- The interview room.
--
-- A suspect has always been a folder you read. This puts them in a chair
-- opposite you instead: you pick from a set of prepared questions, and they
-- answer. Five or so each, written by the game manager.
--
-- Why this is its own table rather than more folder_pages:
--
--   A page is a page in a book, ordered, turned one at a time, and the page
--   turn is a large part of what a dossier feels like. A question is not
--   read in order and is not turned — it is chosen. Bending pages into
--   questions would mean a `kind` column on folder_pages and every consumer
--   of that table learning to skip the rows that are not pages.
--
--   It also leaves room for the thing this obviously grows into: an answer
--   that costs something, or a follow-up that only opens once you have asked
--   the right thing first. Those are columns here; on folder_pages they
--   would be columns on every page in the game.
--
-- What a person looks like lives on the folder, because a folder already IS
-- the person — title, subject, cover. The interview adds two pictures: the
-- room they are sitting in, and them, cut out, to stand beside their answer.
--
-- Run AFTER schema-v15.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. What the person and their room look like
-- ---------------------------------------------------------------------------

alter table public.folders
  add column if not exists interview_room_url text,
  add column if not exists interview_figure_url text,
  add column if not exists interview_intro text;

comment on column public.folders.interview_room_url is
  'The room this person is interviewed in. Backdrop for the whole scene.';
comment on column public.folders.interview_figure_url is
  'The person, cut out, to stand beside their answer. Transparent PNG.';
comment on column public.folders.interview_intro is
  'What the room says before the first question is asked.';

-- ---------------------------------------------------------------------------
-- 2. The questions
--
-- The answer sits in the same row as the question, and that is deliberate:
-- unlike a lock's solution or the culprit, an answer is not a thing being
-- kept from the player. They are going to read all of it — the puzzle is
-- what the answers, taken together, do not add up to. So there is nothing
-- here that must not reach a browser, and no SECURITY DEFINER function
-- guarding it.
--
-- What DOES have to hold is the release rule: you may only read the
-- questions for a folder that has been released to your case. That is the
-- same rule evidence follows, and it is written the same way below.
-- ---------------------------------------------------------------------------

create table if not exists public.interview_questions (
  id         uuid primary key default gen_random_uuid(),
  folder_id  uuid not null references public.folders (id) on delete cascade,
  sort_order integer not null default 0,
  question   text not null,
  answer     text not null,
  -- A tell: what their face or hands do while they say it. The body-language
  -- material is the point of this case, so it is a field rather than being
  -- buried in the prose of the answer.
  tell       text,
  created_at timestamptz not null default now()
);

create index if not exists interview_questions_folder_idx
  on public.interview_questions (folder_id, sort_order);

comment on table public.interview_questions is
  'Prepared questions for one person, with what they say back. Readable by '
  'anyone whose case has been given that folder.';

-- ---------------------------------------------------------------------------
-- 3. Policies
--
-- Deliberately the same shape as evidence_select in schema-v12: released to
-- the case, or handed to this player alone. Anything else is admin-only.
--
-- Note there is no anon access at all. An unreleased interview is a spoiler
-- for a case that has not been played yet.
-- ---------------------------------------------------------------------------

alter table public.interview_questions enable row level security;

drop policy if exists interview_questions_select on public.interview_questions;
drop policy if exists interview_questions_write  on public.interview_questions;

create policy interview_questions_select on public.interview_questions
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.session_access sa
      where sa.folder_id = interview_questions.folder_id
        and sa.session_id = public.current_session_id()
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = interview_questions.folder_id
        and pa.player_id = public.current_player_id()
    )
  );

create policy interview_questions_write on public.interview_questions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.interview_questions to authenticated;
grant insert, update, delete on public.interview_questions to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Who has asked what
--
-- Not a score, and not a gate — every question stays askable. It is so the
-- room can show which ones you have already put to them, which matters once
-- there are five people and twenty-five questions and a group splitting the
-- work between them.
--
-- Per player rather than per case: two people on the same case should be
-- able to interview the same suspect without one of them finding every
-- question already greyed out.
-- ---------------------------------------------------------------------------

create table if not exists public.interview_asked (
  player_id   uuid not null references public.players (id) on delete cascade,
  question_id uuid not null references public.interview_questions (id) on delete cascade,
  asked_at    timestamptz not null default now(),
  primary key (player_id, question_id)
);

alter table public.interview_asked enable row level security;

drop policy if exists interview_asked_select on public.interview_asked;
drop policy if exists interview_asked_write  on public.interview_asked;

create policy interview_asked_select on public.interview_asked
  for select
  to authenticated
  using (public.is_admin() or player_id = public.current_player_id());

-- A player may only ever record their own. The check is on both sides so it
-- cannot be written for somebody else and cannot be moved to somebody else
-- afterwards.
create policy interview_asked_write on public.interview_asked
  for all
  to authenticated
  using (public.is_admin() or player_id = public.current_player_id())
  with check (public.is_admin() or player_id = public.current_player_id());

grant select, insert, delete on public.interview_asked to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Realtime, so a released interview lands like everything else
-- ---------------------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.interview_questions;
exception
  when duplicate_object then null;
end
$$;
