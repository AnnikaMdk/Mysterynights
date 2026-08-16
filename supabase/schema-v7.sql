-- ============================================================================
-- Mystery Nights — phase 7
--
-- The accusation. The ending the app didn't have.
--
-- Round the table, one name and one reason each, written down before anybody
-- hears anybody else. Then all of it at once, where everyone can see.
--
-- Four stages, and the manager moves between them by hand:
--
--   closed    nothing on the desk. Where every case starts.
--   open      the card appears. Each player writes one name and one reason,
--             and can keep amending until it's called in. Private — the RLS
--             policy below only ever shows you your own row at this stage.
--   revealed  everybody's, all at once, and nobody can change theirs any more.
--             The app says NOTHING about who is right. That is deliberate:
--             the run sheet puts the accusation before the last lock, and a
--             tick in the margin here would throw away the ending.
--   settled   pressed after the strongbox is open. Only now does the app
--             stamp who had him, and name him.
--
-- Correctness follows the same rule as locks and hotspots: the answer never
-- travels to a browser. It lives in storyline_solutions, which has no player
-- SELECT policy at all, and it is settle_case() — SECURITY DEFINER, admin
-- only — that reads it and writes the result onto each accusation row.
--
-- Run AFTER schema-v6.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Which folders are people you can actually accuse
--
-- Not every kind='person' folder is a suspect — second interviews are person
-- folders too, and a list with "Grieve, Tobias" and "Grieve — second
-- interview" side by side asks a question nobody meant to ask. So the manager
-- marks the five, and the form offers exactly those.
-- ---------------------------------------------------------------------------

alter table public.folders
  add column if not exists is_suspect boolean not null default false;

comment on column public.folders.is_suspect is
  'Offered as a name on the accusation form. Not every person folder is one.';

-- ---------------------------------------------------------------------------
-- 2. The answer
--
-- Deliberately NOT a column on storylines: that table is readable by every
-- player (they have to pick from it), and the storylines page selects *.
-- ---------------------------------------------------------------------------

create table if not exists public.storyline_solutions (
  storyline_id      uuid primary key references public.storylines (id) on delete cascade,
  -- Who did it. Null means the app scores nothing and stays quiet.
  culprit_folder_id uuid references public.folders (id) on delete set null,
  -- Read out on the settle screen, under the name. Optional — leave it blank
  -- if the last lock's success text is already the read-out.
  closing_text      text,
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Stage, per case
-- ---------------------------------------------------------------------------

alter table public.sessions
  add column if not exists accusation_stage text not null default 'closed'
    check (accusation_stage in ('closed', 'open', 'revealed', 'settled'));

-- ---------------------------------------------------------------------------
-- 4. The accusations themselves
-- ---------------------------------------------------------------------------

create table if not exists public.accusations (
  id                uuid primary key default gen_random_uuid(),
  session_id        uuid not null references public.sessions (id) on delete cascade,
  player_id         uuid not null references public.players (id) on delete cascade,

  -- Picked from the marked suspects. Null when they typed a name instead,
  -- which is allowed and simply means the app can't score it.
  suspect_folder_id uuid references public.folders (id) on delete set null,
  -- Always filled: the folder's title, or whatever they typed.
  suspect_name      text not null default '',
  reason            text not null default '',

  -- Stamped by settle_case(), never before. Null means "not settled", and
  -- also means "we were never told the answer" — the UI treats both the same
  -- way, by saying nothing.
  was_correct       boolean,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  -- One each. Amending updates the row rather than adding another.
  unique (session_id, player_id)
);

create index if not exists accusations_session_idx
  on public.accusations (session_id, created_at);

-- ---------------------------------------------------------------------------
-- 5. Helpers
-- ---------------------------------------------------------------------------

-- Used inside the accusations policies. SECURITY DEFINER so a policy doesn't
-- have to lean on RLS over sessions resolving the way it happens to today.
create or replace function public.session_accusation_stage(p_session_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select s.accusation_stage from public.sessions s where s.id = p_session_id;
$$;

grant execute on function public.session_accusation_stage(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Moving the stage — admin only
-- ---------------------------------------------------------------------------

create or replace function public.set_accusation_stage(
  p_session_id uuid,
  p_stage      text
)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  if p_stage not in ('closed', 'open', 'revealed') then
    raise exception 'Unknown stage %. Settling is done by settle_case().', p_stage;
  end if;

  -- Going back to writing un-scores everything. Both because a mark that no
  -- longer matches what somebody wrote is worse than no mark, and because the
  -- update policy refuses a row with was_correct already set — leaving these
  -- behind would lock a player out of amending their own answer.
  if p_stage in ('open', 'closed') then
    update public.accusations
    set was_correct = null, updated_at = now()
    where session_id = p_session_id and was_correct is not null;
  end if;

  update public.sessions set accusation_stage = p_stage where id = p_session_id;
end;
$$;

grant execute on function public.set_accusation_stage(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Settling — the only thing that ever writes was_correct
-- ---------------------------------------------------------------------------

create or replace function public.settle_case(p_session_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_culprit uuid;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can do that.';
  end if;

  select sol.culprit_folder_id into v_culprit
  from public.sessions s
  join public.storyline_solutions sol on sol.storyline_id = s.storyline_id
  where s.id = p_session_id;

  -- No answer on file, or a name that was typed rather than picked, leaves
  -- was_correct null and the screen quiet. Better than guessing at free text
  -- and telling somebody they were wrong when they weren't.
  update public.accusations a
  set was_correct = case
        when v_culprit is null or a.suspect_folder_id is null then null
        else a.suspect_folder_id = v_culprit
      end,
      updated_at = now()
  where a.session_id = p_session_id;

  update public.sessions
  set accusation_stage = 'settled'
  where id = p_session_id;
end;
$$;

grant execute on function public.settle_case(uuid) to authenticated;

-- Who it was, released only once the case is settled. A view rather than a
-- reachable table, so there is no point at which a player can read ahead.
create or replace view public.session_verdict as
  select s.id                as session_id,
         f.id                as culprit_folder_id,
         f.title             as culprit_name,
         f.subject           as culprit_subject,
         sol.closing_text    as closing_text
  from public.sessions s
  join public.storyline_solutions sol on sol.storyline_id = s.storyline_id
  left join public.folders f on f.id = sol.culprit_folder_id
  where s.accusation_stage = 'settled'
    and (public.is_admin() or s.id = public.current_session_id());

-- ---------------------------------------------------------------------------
-- 8. RLS
-- ---------------------------------------------------------------------------

alter table public.storyline_solutions enable row level security;
alter table public.accusations         enable row level security;

-- The answer. Admin only, for everything — there is no player policy here at
-- all, which is what keeps it off the wire.
drop policy if exists storyline_solutions_select on public.storyline_solutions;
drop policy if exists storyline_solutions_write  on public.storyline_solutions;
create policy storyline_solutions_select on public.storyline_solutions for select
  to authenticated using (public.is_admin());
create policy storyline_solutions_write on public.storyline_solutions for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- Yours, always. Everyone else's, only once it's been called in.
drop policy if exists accusations_select on public.accusations;
create policy accusations_select on public.accusations for select
  to authenticated using (
    public.is_admin()
    or player_id = public.current_player_id()
    or (
      session_id = public.current_session_id()
      and public.session_accusation_stage(session_id) in ('revealed', 'settled')
    )
  );

-- You can write your own, on your own case, and only while it's open. After
-- the reveal the row is frozen — that's the whole point of committing to it.
drop policy if exists accusations_insert on public.accusations;
create policy accusations_insert on public.accusations for insert
  to authenticated with check (
    player_id = public.current_player_id()
    and session_id = public.current_session_id()
    and public.session_accusation_stage(session_id) = 'open'
  );

drop policy if exists accusations_update on public.accusations;
create policy accusations_update on public.accusations for update
  to authenticated using (
    player_id = public.current_player_id()
    and public.session_accusation_stage(session_id) = 'open'
  )
  with check (
    player_id = public.current_player_id()
    and public.session_accusation_stage(session_id) = 'open'
    -- A player must never be able to mark their own answer.
    and was_correct is null
  );

-- Withdrawing while it's still open is yours; clearing up afterwards is the
-- manager's.
drop policy if exists accusations_delete on public.accusations;
create policy accusations_delete on public.accusations for delete
  to authenticated using (
    public.is_admin()
    or (
      player_id = public.current_player_id()
      and public.session_accusation_stage(session_id) = 'open'
    )
  );

-- Deliberately NOT security_invoker. This view's whole job is to read a table
-- players cannot read, so running it as the caller would return them nothing —
-- their RLS on storyline_solutions is what we are stepping around. The two
-- conditions in the view's own WHERE are the gate instead: the case has to be
-- settled, and it has to be theirs. current_session_id() is itself SECURITY
-- DEFINER and keyed on auth.uid(), so it still identifies the caller correctly
-- from inside a view running as its owner.
grant select on public.session_verdict to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Realtime
--
-- Two things have to land without a refresh: the stage moving (the card
-- appearing on the desk, the reveal happening) and the accusations arriving.
-- ---------------------------------------------------------------------------

alter table public.sessions    replica identity full;
alter table public.accusations replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.sessions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.accusations;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 10. Case 01 — mark the five, and file the answer
--
-- Skipped silently if the case-01 seed hasn't been run.
-- ---------------------------------------------------------------------------

do $$
declare
  v_story   uuid := '0c1a0001-0000-4000-8000-000000000001';
  v_culprit uuid := '0c1a0002-0000-4000-8000-000000000006';  -- Grieve, Tobias
begin
  if not exists (select 1 from public.storylines where id = v_story) then
    return;
  end if;

  -- The five you can name. Second interviews are deliberately not on the list.
  update public.folders set is_suspect = true
  where id in (
    '0c1a0002-0000-4000-8000-000000000002',  -- Fenner, Nicholas
    '0c1a0002-0000-4000-8000-000000000003',  -- Vane, Lady Constance
    '0c1a0002-0000-4000-8000-000000000004',  -- Marchmont, Isolde
    '0c1a0002-0000-4000-8000-000000000006',  -- Grieve, Tobias
    '0c1a0002-0000-4000-8000-000000000008'   -- Amberley, Ruth
  );

  if not exists (select 1 from public.folders where id = v_culprit) then
    return;
  end if;

  insert into public.storyline_solutions (storyline_id, culprit_folder_id, closing_text)
  values (
    v_story,
    v_culprit,
    'Tobias Grieve, steward of Ashgrove House. Eleven years a cipher clerk ' ||
    'with the Royal Engineers, two years taking the Tuesday money, and one ' ||
    'evening asking for pages he could not read.' || chr(10) || chr(10) ||
    'He stopped the great clock on his way out and set the hands to a ' ||
    'quarter past three. He did not choose that hour. It is the hour on the ' ||
    'little dead dial above the coat pegs, where he has hung his hat every ' ||
    'night for nine years.'
  )
  on conflict (storyline_id) do update
    set culprit_folder_id = excluded.culprit_folder_id,
        closing_text      = excluded.closing_text,
        updated_at        = now();
end $$;

-- ---------------------------------------------------------------------------
-- 11. Check it worked
-- ---------------------------------------------------------------------------

-- Should list five names, and no second interviews:
-- select title from public.folders where is_suspect order by sort_order;

-- Should be one row, and only visible to you as the admin:
-- select s.title, f.title as culprit
--   from public.storyline_solutions sol
--   join public.storylines s on s.id = sol.storyline_id
--   left join public.folders f on f.id = sol.culprit_folder_id;

-- Where each case has got to:
-- select name, join_code, accusation_stage from public.sessions;
