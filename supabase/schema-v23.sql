-- ============================================================================
-- Mystery Nights — phase 23
--
-- What you say back.
--
-- An interview was a list of prepared questions and a fixed answer to each.
-- This adds the other half of the conversation: once they have answered, you
-- choose one of three things to say, and each gets its own comeback. Press
-- them and they close up; take their side and they volunteer something.
--
-- Two decisions are built into the shape of this, and both are deliberate.
--
--   No reply is wrong. Every one of the three returns a real response, and
--   none of them is scored. The interview is for reading people, not for
--   guessing which button the author preferred.
--
--   All three stay open. A team can come back and try the others, so nothing
--   in the case can be permanently missed by choosing badly at 10:15 — which
--   at an event with thirty tables and one manager is the difference between
--   a hard puzzle and a team that cannot finish.
--
-- The replies therefore carry no correctness column and no points. If that
-- changes later it is an added column here, not a rewrite: nothing else in
-- the schema depends on a reply being neutral.
--
-- Run AFTER schema-v22.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The three things you can say
-- ---------------------------------------------------------------------------

create table if not exists public.interview_replies (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.interview_questions (id) on delete cascade,
  sort_order  integer not null default 0,
  -- What the player says. Short: it is a line of dialogue, not a paragraph.
  reply       text not null,
  -- What they say back to that particular line.
  response    text not null,
  -- What their face or hands do while saying it. Same field the question
  -- itself has, for the same reason: reading people is the point of the case.
  tell        text,
  created_at  timestamptz not null default now()
);

create index if not exists interview_replies_question_idx
  on public.interview_replies (question_id, sort_order);

comment on table public.interview_replies is
  'Three things a player may say after a suspect answers, and what the '
  'suspect says to each. None is correct; all stay available.';

-- ---------------------------------------------------------------------------
-- 2. Policies
--
-- Release follows the question, which follows the folder — the same chain
-- evidence uses. A reply is readable exactly when the question it belongs to
-- is, so there is one rule about who may see an interview and it lives on
-- interview_questions. Restating it here would be a second copy free to
-- disagree with the first; instead this joins to it.
-- ---------------------------------------------------------------------------

alter table public.interview_replies enable row level security;

drop policy if exists interview_replies_select on public.interview_replies;
drop policy if exists interview_replies_write  on public.interview_replies;

create policy interview_replies_select on public.interview_replies
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.interview_questions q
      where q.id = interview_replies.question_id
        and (
          exists (
            select 1 from public.session_access sa
            where sa.folder_id = q.folder_id
              and sa.session_id = public.current_session_id()
          )
          or exists (
            select 1 from public.player_access pa
            where pa.folder_id = q.folder_id
              and pa.player_id = public.current_player_id()
          )
        )
    )
  );

create policy interview_replies_write on public.interview_replies
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.interview_replies to authenticated;
grant insert, update, delete on public.interview_replies to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Which lines a player has already tried
--
-- Not a score and not a gate — every reply stays available. It is so the room
-- can grey out what you have already heard, which matters once five suspects
-- have five questions each with three replies apiece: seventy-five exchanges,
-- and no way to remember which ones you have read.
--
-- Per player rather than per case, like interview_asked: two people at one
-- table should be able to work through the same suspect independently.
-- ---------------------------------------------------------------------------

create table if not exists public.interview_replies_seen (
  player_id uuid not null references public.players (id) on delete cascade,
  reply_id  uuid not null references public.interview_replies (id) on delete cascade,
  seen_at   timestamptz not null default now(),
  primary key (player_id, reply_id)
);

alter table public.interview_replies_seen enable row level security;

drop policy if exists interview_replies_seen_select on public.interview_replies_seen;
drop policy if exists interview_replies_seen_write  on public.interview_replies_seen;

create policy interview_replies_seen_select on public.interview_replies_seen
  for select
  to authenticated
  using (public.is_admin() or player_id = public.current_player_id());

-- Checked on both sides so a row cannot be written for somebody else, and
-- cannot be moved to somebody else afterwards.
create policy interview_replies_seen_write on public.interview_replies_seen
  for all
  to authenticated
  using (public.is_admin() or player_id = public.current_player_id())
  with check (public.is_admin() or player_id = public.current_player_id());

grant select, insert, delete on public.interview_replies_seen to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Realtime, so a released interview lands like everything else
-- ---------------------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.interview_replies;
exception
  when duplicate_object then null;
end
$$;

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select q.question, r.reply
--     from public.interview_replies r
--     join public.interview_questions q on q.id = r.question_id
--    order by q.sort_order, r.sort_order;
-- ---------------------------------------------------------------------------
