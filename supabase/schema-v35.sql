-- ============================================================================
-- Mystery Nights — phase 35
--
-- The last answer in reveals the room.
--
-- Repairs a regression from v34. Whether every player has filed an accusation
-- is worked out inside advance_session() — v_filed >= v_players, after the
-- beat loop — and nothing else looks. While every browser asked every
-- twenty-five seconds that was fine. With the poll slowed to three minutes
-- the room would sit looking at "still writing" for minutes after the last
-- person had finished writing.
--
-- So filing an accusation tells the case, the same way a solved lock does.
--
-- Note for a future case: a slide with trigger_kind 'accusation_revealed'
-- still needs a second pass, because advance_session() sets the stage after
-- its beat loop rather than before it — so the slide fires on the call after
-- the one that revealed. Hence the second perform below. Falling Star has no
-- such slide (it is 6 start, 4 lock_solved, 2 ready), so this is insurance
-- rather than something being relied on tonight.
--
-- Run AFTER schema-v34.sql. Idempotent.
-- ============================================================================

create or replace function public.advance_on_accusation_filed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  if new.session_id is null then
    return new;
  end if;

  -- First pass: notices that everyone has filed, and reveals.
  perform public.advance_session(new.session_id, true);
  -- Second pass: fires any slide that waits on the reveal. Cheap when there
  -- is none — one read of the session and a scan of the unfired beats.
  perform public.advance_session(new.session_id, true);

  return new;
end;
$$;

drop trigger if exists advance_on_accusation_filed on public.accusations;
create trigger advance_on_accusation_filed
  after insert or update on public.accusations
  for each row
  execute function public.advance_on_accusation_filed();


-- ---------------------------------------------------------------------------
-- Check it worked:
--
--   select tgname from pg_trigger
--    where tgrelid = 'public.accusations'::regclass and not tgisinternal;
--
--   -- with a test room where everyone has filed, the stage should already
--   -- read 'revealed' without waiting for anybody's browser:
--   select accusation_stage from public.sessions where id = '<id>';
-- ---------------------------------------------------------------------------
