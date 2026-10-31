-- ============================================================================
-- Mystery Nights — phase 53
--
-- Put the answer back together.
--
-- v46 gave the game manager a way past a lock a room cannot open. It works,
-- and it costs a volunteer: somebody has to notice the room is stuck, walk
-- over, and press it. In a hall of thirty rooms the noticing is the expensive
-- part, and the rooms that most need it are the quiet ones nobody is watching.
--
-- So the room can do it themselves, once there is nothing left to do. When
-- EVERY agent in the room has spent EVERY try on a lock, an analyst comes
-- back with the answer in pieces — its words, or its letters if it is one
-- word — shuffled. They put them back in order and the lock opens.
--
-- IT IS WORTH NOTHING. It marks the same `passed` flag v46 added, so the
-- leaderboard already knows not to pay for it and not to count it among the
-- locks the room has opened. They get the story back. They do not get points.
--
-- Three decisions:
--
--   THE WHOLE ROOM HAS TO BE OUT. A lock is the room's, and so are its
--   points. One agent burning five guesses must not spend their partner's
--   chance to earn it properly.
--
--   THE PIECES ARE SERVED ONLY THEN. lock_salvage() checks the same
--   allowance try_lock() does, so the scramble is not a second way to read
--   the answer early.
--
--   NOTHING IS LOGGED AS A GUESS. A reordering is not an attempt at the
--   lock, so player_lock_attempts is left alone and the tries a room spent
--   stay the tries a room spent.
--
-- Run AFTER schema-v46.sql, which this leans on for `passed` and for the
-- leaderboard that already refuses to pay for it. Idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Is there anything left to try?
--
-- True once every agent in the room has spent their allowance on this lock,
-- and nobody has opened it. A player who has never touched the lock has all
-- of their tries, so a room with a late arrival in it is not out.
-- ---------------------------------------------------------------------------

create or replace function public.lock_is_exhausted(
  p_session_id uuid,
  p_lock_id    uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (select 1 from public.players where current_session_id = p_session_id)
    and not exists (
      select 1
      from public.players p
      left join public.player_lock_progress g
        on g.player_id = p.id and g.lock_id = p_lock_id
      join public.locks l on l.id = p_lock_id
      where p.current_session_id = p_session_id
        and (
          coalesce(g.solved, false)
          or coalesce(g.attempts_used, 0)
             < l.max_attempts + coalesce(g.extra_attempts, 0)
        )
    );
$$;

grant execute on function public.lock_is_exhausted(uuid, uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 2. The pieces
--
-- Several words come back as words. One word comes back as letters. Nothing
-- is hidden and nothing is added: the only thing left to work out is the
-- order, which is the point — it is a way through, not a puzzle.
-- ---------------------------------------------------------------------------

create or replace function public.lock_salvage(p_lock_id uuid)
returns table (ok boolean, pieces text[], message text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me      uuid := public.current_player_id();
  v_session uuid := public.current_session_id();
  v_lock    public.locks;
  v_answer  text;
  v_pieces  text[];
begin
  if v_me is null or v_session is null then
    raise exception 'You are not on a case.';
  end if;

  select * into v_lock from public.locks l where l.id = p_lock_id;
  if v_lock.id is null then
    raise exception 'No such lock.';
  end if;

  if not exists (
    select 1 from public.session_lock_access sa
    where sa.lock_id = v_lock.id and sa.session_id = v_session
  ) then
    raise exception 'This lock has not been released to you.';
  end if;

  if not public.lock_is_exhausted(v_session, v_lock.id) then
    return query select false, null::text[],
      'There are still tries left on this one. Use them first.'::text;
    return;
  end if;

  v_answer := trim(v_lock.solution);

  if position(' ' in v_answer) > 0 then
    select array_agg(w order by random()) into v_pieces
    from regexp_split_to_table(v_answer, '\s+') as w
    where w <> '';
  else
    select array_agg(ch order by random()) into v_pieces
    from regexp_split_to_table(v_answer, '') as ch
    where ch <> '';
  end if;

  return query select true, v_pieces,
    'Put it back in the right order. The lock opens and scores nothing.'::text;
end;
$$;

grant execute on function public.lock_salvage(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 3. Handing it back
--
-- As many goes as they like: they are holding every piece of the answer, so
-- a wrong order is a slip rather than a decision. Getting it right opens the
-- lock for the whole room and fires whatever slide was waiting on it.
-- ---------------------------------------------------------------------------

create or replace function public.submit_salvage(p_lock_id uuid, p_guess text)
returns table (ok boolean, message text, reward text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me      uuid := public.current_player_id();
  v_session uuid := public.current_session_id();
  v_lock    public.locks;
  v_guess   text := coalesce(trim(p_guess), '');
  v_match   boolean;
begin
  if v_me is null or v_session is null then
    raise exception 'You are not on a case.';
  end if;

  select * into v_lock from public.locks l where l.id = p_lock_id;
  if v_lock.id is null then
    raise exception 'No such lock.';
  end if;

  if not exists (
    select 1 from public.session_lock_access sa
    where sa.lock_id = v_lock.id and sa.session_id = v_session
  ) then
    raise exception 'This lock has not been released to you.';
  end if;

  -- Somebody got there first, by one road or the other.
  if exists (
    select 1
    from public.player_lock_progress g
    join public.players p on p.id = g.player_id
    where g.lock_id = v_lock.id
      and p.current_session_id = v_session
      and g.solved
  ) then
    return query select true, v_lock.success_text, v_lock.success_text;
    return;
  end if;

  -- The same gate as the pieces. Without it this is try_lock with no limit.
  if not public.lock_is_exhausted(v_session, v_lock.id) then
    return query select false,
      'There are still tries left on this one. Use them first.'::text,
      null::text;
    return;
  end if;

  v_match := case
    when v_lock.case_sensitive then v_guess = trim(v_lock.solution)
    else lower(v_guess) = lower(trim(v_lock.solution))
  end;

  if not v_match then
    return query select false,
      'Not in that order. Go again — this costs you nothing.'::text,
      null::text;
    return;
  end if;

  -- Opened for the room, and marked the way v46 marks a lock that was given
  -- rather than earned. Nobody in this room can have solved it honestly by
  -- here, because lock_is_exhausted() said so.
  insert into public.player_lock_progress
    (player_id, lock_id, solved, passed, last_guess, solved_at)
  select p.id, v_lock.id, true, true, v_guess, now()
  from public.players p
  where p.current_session_id = v_session
  on conflict (player_id, lock_id) do update
    set solved     = true,
        passed     = public.player_lock_progress.passed
                     or not public.player_lock_progress.solved,
        solved_at  = coalesce(public.player_lock_progress.solved_at, now()),
        updated_at = now();

  -- Whatever slide was waiting on this lock fires through the ordinary path.
  perform public.advance_session(v_session);

  return query select true, v_lock.success_text, v_lock.success_text;
end;
$$;

grant execute on function public.submit_salvage(uuid, text) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- select public.lock_is_exhausted('<session>', '<lock>');
-- As a player with nothing left: select * from public.lock_salvage('<lock>');
--                                select * from public.submit_salvage('<lock>', 'the answer');
-- select l.title, g.solved, g.passed from public.player_lock_progress g
--   join public.locks l on l.id = g.lock_id where g.passed;
