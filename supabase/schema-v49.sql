-- ============================================================================
-- Mystery Nights — phase 49
--
-- An interview nobody took is not an interview that is over.
--
-- interview_roster() read any pick row from an earlier round as 'closed' and
-- handed back the summary. But session_interview_picks holds two different
-- things: a room that was SPENT, which carries the player's name in
-- picked_by, and a room that was merely granted, which does not. The game
-- manager's own grants are always the second kind, because an admin who is
-- not sitting at a player's desk has no current_player_id().
--
-- So: grant somebody an interview, let the arc turn, open the room — and it
-- showed the summary for a person nobody had ever spoken to. The transcript
-- was gone before it existed.
--
-- Closed now means spoken to. An unspent grant falls through to 'available',
-- which is what it is. Nothing else about the roster changes, and the count
-- of interviews used was already right: spend_interview() has only ever
-- counted rows with picked_by set.
--
-- Run AFTER schema-v44.sql, whose function this replaces. Idempotent.
-- ============================================================================

create or replace function public.interview_roster()
returns table (
  folder_id   uuid,
  state       text,
  round       integer,
  picks_left  integer,
  summary     text
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select s.id as session_id, s.interview_round, s.interview_picks_allowed
    from public.sessions s
    where s.id = public.current_session_id()
  ),
  used as (
    select count(*)::integer as n
    from public.session_interview_picks p, me
    where p.session_id = me.session_id
      and p.round = me.interview_round
      and p.picked_by is not null
  ),
  -- Anybody with an interview whose file they hold, OR whom they have been
  -- granted a room with. Either is reason enough to be on the list.
  known as (
    select distinct f.id, f.interview_summary
    from public.folders f, me
    where exists (select 1 from public.interview_questions q where q.folder_id = f.id)
      and (
        exists (
          select 1 from public.session_access sa
          where sa.folder_id = f.id and sa.session_id = me.session_id
        )
        or exists (
          select 1 from public.session_interview_picks p
          where p.folder_id = f.id and p.session_id = me.session_id
        )
      )
  )
  select r.id,
         case
           when p.folder_id is not null and p.round = me.interview_round then 'open'
           -- Closed means SPOKEN TO. A pick with no player's name on it was
           -- never spent — it is a grant, and the manager's own grants always
           -- look like that — so it must not leave a summary behind.
           when p.folder_id is not null and p.picked_by is not null then 'closed'
           when me.interview_picks_allowed - (select n from used) > 0 then 'available'
           else 'unavailable'
         end,
         p.round,
         greatest(me.interview_picks_allowed - (select n from used), 0),
         case when p.folder_id is not null and p.picked_by is not null
                   and p.round <> me.interview_round
              then r.interview_summary end
  from known r
  cross join me
  left join public.session_interview_picks p
    on p.session_id = me.session_id and p.folder_id = r.id;
$$;

grant execute on function public.interview_roster() to authenticated;


-- ---------------------------------------------------------------------------
-- Check it
--
--   select f.title, p.round, p.picked_by is not null as spent
--   from public.session_interview_picks p
--   join public.folders f on f.id = p.folder_id
--   where p.session_id = '...';
--
-- A row with spent = false must now come back from interview_roster() as
-- 'available', not 'closed', whatever round it was written in.
-- ---------------------------------------------------------------------------
