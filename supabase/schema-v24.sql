-- ============================================================================
-- Mystery Nights — phase 24
--
-- Show the body language instead of describing it.
--
-- Every question and every reply carried a `tell`: a line of prose saying
-- what the person did while they spoke. "She has stopped using your rank."
-- It worked, and it was the wrong instrument. Telling a player what they
-- would have noticed removes the noticing, which is the skill the case is
-- supposed to be teaching.
--
-- So the cut-out changes instead. Each question gets its own picture of the
-- person — arms folded, leaning back, looking at the mirror rather than at
-- you — and the room shows that one while the answer is on screen. The
-- observation is still there; the player has to make it.
--
-- Both columns are nullable and fall back to the folder's default figure, so
-- a person with one picture still works exactly as before and a case can be
-- written with postures for only the questions that need them.
--
-- The old `tell` columns are deliberately NOT dropped. They hold whatever has
-- already been written, dropping them cannot be undone, and nothing reads
-- them any more. If the prose is wanted back it is a UI change, not a
-- migration.
--
-- Run AFTER schema-v23.sql. Idempotent.
-- ============================================================================

alter table public.interview_questions
  add column if not exists figure_url text;

comment on column public.interview_questions.figure_url is
  'The person as they are while giving THIS answer. Falls back to '
  'folders.interview_figure_url when null.';

alter table public.interview_replies
  add column if not exists figure_url text;

comment on column public.interview_replies.figure_url is
  'The person as they are after THIS line is put to them. Falls back to the '
  'question figure, then to the folder default.';

comment on column public.interview_questions.tell is
  'No longer shown. Superseded by figure_url in schema-v24 — the posture is '
  'shown rather than described. Kept so nothing already written is lost.';

comment on column public.interview_replies.tell is
  'No longer shown. See interview_questions.tell.';

-- ---------------------------------------------------------------------------
-- No policy changes. Both columns sit on tables whose select policies already
-- key off the folder having been released, and a picture of a suspect is not
-- a different kind of secret from the words beside it.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select q.question, q.figure_url is not null as has_posture
--     from public.interview_questions q
--    order by q.sort_order;
-- ---------------------------------------------------------------------------
