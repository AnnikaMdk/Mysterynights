-- ============================================================================
-- Mystery Nights — phase 32
--
-- Close the other door into the interview room.
--
-- v30 made an interview something a team asks for at the desk, and moved the
-- arc's allowance onto sessions.interview_picks_allowed. What it left behind
-- is v28's pick_interview(), which is still granted to authenticated and
-- still counts against sessions.interview_picks_this_round — a column nothing
-- writes any more.
--
-- That is two caps on one rule, and they disagree exactly where it matters.
-- In the arc slide 11 opens, interview_picks_allowed is 2, while
-- interview_picks_this_round is null and coalesces to the storyline's 1. A
-- browser still running the pre-v30 bundle — a phone that loaded /interviews
-- before the deploy, or a tab left open — calls pick_interview() directly and
-- spends an interview without going near the desk, against the wrong count.
--
-- So: the function refuses and says where to go, and the stale column goes.
-- Refusing rather than dropping the function is deliberate. A dropped RPC
-- comes back to an old client as a 404 and an unexplained dead button; this
-- comes back as a sentence a player can act on.
--
-- Run AFTER schema-v30.sql. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. The old way in now says no
-- ---------------------------------------------------------------------------

create or replace function public.pick_interview(p_folder_id uuid)
returns table (ok boolean, message text)
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  -- p_folder_id is accepted and ignored: the signature is kept so an older
  -- client gets this answer rather than a missing-function error.
  return query select false,
    'Interviews are arranged at the request desk now. Ask for them there.'::text;
end;
$$;

grant execute on function public.pick_interview(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 2. One column for what an arc is worth
--
-- interview_picks_allowed (v30) is the live one. interview_picks_this_round
-- (v28) was only ever read by the function above, which no longer reads
-- anything.
-- ---------------------------------------------------------------------------

alter table public.sessions
  drop column if exists interview_picks_this_round;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- select name, interview_round, interview_picks_allowed from public.sessions;
-- As a player: select * from public.pick_interview(gen_random_uuid());
--   -> f | Interviews are arranged at the request desk now. Ask for them there.
