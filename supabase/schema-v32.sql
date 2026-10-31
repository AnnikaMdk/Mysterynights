-- ============================================================================
-- Mystery Nights — phase 32
--
-- Settle the hall in one press.
--
-- Status already moves in bulk: set_all_case_status() in schema-v20 holds and
-- resumes every room, and start_all_cases() in v21 opens them. The accusation
-- never got the same treatment, so the end of the morning means thirty presses
-- of ASK THE ROOM, thirty of CALL IT IN and thirty of SETTLE — in front of
-- sixty people waiting to find out whether they were right.
--
-- These two mirror set_all_case_status(): the same admin check, the same
-- strictness about which state each direction may move out of, and the same
-- integer return so the panel can say how many rooms actually moved.
--
-- Two deliberate narrowings, both different from the per-room functions:
--
--   * A room whose status is 'closed' is left alone. Per-room settling is a
--     decision about that room; this is a decision about the hall, and a
--     finished or abandoned room should not be dragged back into it.
--
--   * settle_all_cases() only settles rooms at 'open' or 'revealed'. A room
--     still at 'closed' has not been asked, and settling an accusation
--     nobody was invited to make is not a thing to do by accident.
--
-- One thing left as it is: like set_all_case_status(), these touch every
-- storyline. A hall running one case has only that case's rooms, so in
-- practice the filter is the stage. If a test room from another storyline is
-- sitting at the same stage it will move too.
--
-- Run AFTER schema-v31.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Ask every room, then call every room in
-- ---------------------------------------------------------------------------

create or replace function public.set_all_accusation_stage(p_to text)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_from    text;
  v_changed integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  -- Forward only, one step at a time, and refused rather than guessed at.
  -- Going backwards across the whole hall would un-score every room at once;
  -- that stays a per-room decision in set_accusation_stage().
  if p_to = 'open' then
    v_from := 'closed';
  elsif p_to = 'revealed' then
    v_from := 'open';
  else
    raise exception
      'set_all_accusation_stage takes only open or revealed, not %. '
      'Settling is done by settle_all_cases(), and going back is done one '
      'room at a time, on purpose.', p_to;
  end if;

  -- The same un-scoring rule set_accusation_stage() states: a mark that no
  -- longer matches what somebody wrote is worse than no mark, and the update
  -- policy refuses a row with was_correct already set. Moving forward from
  -- 'closed' should find nothing to clear; it is done anyway so that this
  -- cannot quietly leave a stale mark behind if a room is ever reopened.
  if p_to = 'open' then
    update public.accusations a
       set was_correct = null, updated_at = now()
      from public.sessions s
     where a.session_id = s.id
       and s.accusation_stage = v_from
       and s.status <> 'closed'
       and a.was_correct is not null;
  end if;

  update public.sessions
     set accusation_stage = p_to
   where accusation_stage = v_from
     and status <> 'closed';

  get diagnostics v_changed = row_count;
  return v_changed;
end;
$$;

revoke all on function public.set_all_accusation_stage(text) from public, anon;
grant execute on function public.set_all_accusation_stage(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Settle every room
--
-- The body of settle_case() from schema-v7, done set-wise across the hall.
-- Each room is marked against its OWN storyline's solution, so a hall running
-- two cases still settles each correctly.
-- ---------------------------------------------------------------------------

create or replace function public.settle_all_cases()
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_changed integer;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  -- No solution on file, or a name that was typed rather than picked, leaves
  -- was_correct null and the screen quiet — exactly as settle_case() does.
  -- Better than guessing at free text and telling somebody they were wrong
  -- when they weren't.
  update public.accusations a
     set was_correct = case
           when sol.culprit_folder_id is null or a.suspect_folder_id is null
             then null
           else a.suspect_folder_id = sol.culprit_folder_id
         end,
         updated_at = now()
    from public.sessions s
    left join public.storyline_solutions sol
      on sol.storyline_id = s.storyline_id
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

revoke all on function public.settle_all_cases() from public, anon;
grant execute on function public.settle_all_cases() to authenticated;

-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select accusation_stage, count(*) from public.sessions group by 1;
--   select public.set_all_accusation_stage('open');      -- rooms asked
--   select public.set_all_accusation_stage('revealed');  -- rooms called in
--   select public.settle_all_cases();                    -- rooms settled
--
-- Expect each call to move only the rooms at the stage before it, to leave
-- closed rooms alone, and for the marks after settling to match what
-- settle_case() would have written room by room.
-- ---------------------------------------------------------------------------
