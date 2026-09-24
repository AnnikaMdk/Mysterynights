-- ============================================================================
-- Mystery Nights — phase 26
--
-- Two things Case 02 needs that the app could not do.
--
-- 1. A beat can release a device.
--
--    v25 put phones and laptops in the database and gave the manager a way to
--    author them, but the only way one reached a case was a row in
--    session_device_access that nothing wrote. A self-running case with no
--    manager in the room could never hand anybody the dead man's phone.
--
--    Done with a trigger on session_beats rather than by rewriting
--    advance_session() a fourth time. Every beat that fires is recorded there,
--    whoever fired it, so the trigger sees them all — and advance_session()
--    stays the one copy of the pacing rules, untouched.
--
-- 2. Choose two of four.
--
--    A case can put interviews in a GROUP and say how many of that group a
--    team may question. The first round of Case 02 is two of the four heads:
--    the team picks, the picks are final, and the two they did not pick leave
--    the roster until the game manager grants them by hand.
--
--    The pick is per team (per session), not per player. Two people on one
--    case share one choice, the way they share one board.
--
--    Enforced in the database, not the browser. interview_questions is what
--    carries an interview to a player, so its read policy is what now refuses
--    a grouped person who has not been picked. The roster reads a function
--    that says who could still be chosen, and choosing goes through
--    pick_interview(), which counts.
--
-- Run AFTER schema-v25.sql. Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. Beats that release devices
-- ---------------------------------------------------------------------------

create table if not exists public.beat_device_releases (
  beat_id   uuid not null references public.storyline_beats (id) on delete cascade,
  device_id uuid not null references public.devices (id) on delete cascade,
  primary key (beat_id, device_id)
);

alter table public.beat_device_releases enable row level security;

-- The shape of what is coming. Admin only, like the other three release lists.
drop policy if exists beat_device_releases_all on public.beat_device_releases;
create policy beat_device_releases_all on public.beat_device_releases for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- When a beat lands, hand over its devices.
--
-- advance_session() also writes a session_beats row for a beat it has SPENT —
-- the loser of a supersedes pair, marked done so it never fires. That row
-- must not release anything, and it is recognisable: some other beat that
-- supersedes this one has already been recorded for the same case.
create or replace function public.release_beat_devices()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.storyline_beats winner
    join public.session_beats sb
      on sb.beat_id = winner.id and sb.session_id = new.session_id
    where winner.supersedes_beat_id = new.beat_id
  ) then
    return new;
  end if;

  insert into public.session_device_access (session_id, device_id)
  select new.session_id, r.device_id
  from public.beat_device_releases r
  where r.beat_id = new.beat_id
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists session_beats_release_devices on public.session_beats;
create trigger session_beats_release_devices
  after insert on public.session_beats
  for each row execute function public.release_beat_devices();


-- ---------------------------------------------------------------------------
-- 2. Interview groups
-- ---------------------------------------------------------------------------

alter table public.folders
  add column if not exists interview_group text;

comment on column public.folders.interview_group is
  'Interviews sharing a group share a quota: a team questions only as many of '
  'them as storyline_interview_groups allows. Null means no limit.';

-- How many of each group a team may choose. Not secret: the roster says so.
create table if not exists public.storyline_interview_groups (
  storyline_id uuid not null references public.storylines (id) on delete cascade,
  group_name   text not null,
  picks        integer not null default 1 check (picks >= 0),
  primary key (storyline_id, group_name)
);

alter table public.storyline_interview_groups enable row level security;

drop policy if exists storyline_interview_groups_read  on public.storyline_interview_groups;
drop policy if exists storyline_interview_groups_write on public.storyline_interview_groups;
create policy storyline_interview_groups_read on public.storyline_interview_groups
  for select to authenticated using (true);
create policy storyline_interview_groups_write on public.storyline_interview_groups
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Who a team has chosen, plus anybody the manager has granted on top.
-- picked_by is null for a manager's grant: it did not spend the team's pick.
create table if not exists public.session_interview_picks (
  session_id uuid not null references public.sessions (id) on delete cascade,
  folder_id  uuid not null references public.folders (id) on delete cascade,
  picked_by  uuid references public.players (id) on delete set null,
  picked_at  timestamptz not null default now(),
  primary key (session_id, folder_id)
);

alter table public.session_interview_picks enable row level security;

-- Everyone on the case sees the team's picks. Only the manager writes
-- directly; a player picks through pick_interview(), which counts first.
drop policy if exists session_interview_picks_read  on public.session_interview_picks;
drop policy if exists session_interview_picks_write on public.session_interview_picks;
create policy session_interview_picks_read on public.session_interview_picks
  for select to authenticated
  using (public.is_admin() or session_id = (select public.current_session_id()));
create policy session_interview_picks_write on public.session_interview_picks
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

do $$
begin
  alter publication supabase_realtime add table public.session_interview_picks;
exception
  when duplicate_object then null;
end
$$;


-- ---------------------------------------------------------------------------
-- 3. The question policy now honours the pick
--
-- Unchanged for anyone with no group, and for a personal grant — a manager
-- handing one player a file by name has already decided. For a grouped person
-- released to the whole case, the team must have picked them.
-- ---------------------------------------------------------------------------

drop policy if exists interview_questions_select on public.interview_questions;
create policy interview_questions_select on public.interview_questions
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.session_access sa
      join public.folders f on f.id = sa.folder_id
      where sa.folder_id = interview_questions.folder_id
        and sa.session_id = public.current_session_id()
        and (
          f.interview_group is null
          or exists (
            select 1 from public.session_interview_picks p
            where p.session_id = sa.session_id
              and p.folder_id = sa.folder_id
          )
        )
    )
    or exists (
      select 1 from public.player_access pa
      where pa.folder_id = interview_questions.folder_id
        and pa.player_id = public.current_player_id()
    )
  );


-- ---------------------------------------------------------------------------
-- 4. The roster
--
-- Everyone released to this case who has an interview, and where each stands.
-- It says nothing that is not already the team's business: a name they have
-- been given, whether they chose it, and how many choices are left.
-- ---------------------------------------------------------------------------

create or replace function public.interview_roster()
returns table (
  folder_id        uuid,
  interview_group  text,
  picked           boolean,
  picks_left       integer
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select public.current_session_id() as session_id
  ),
  released as (
    select distinct f.*
    from public.folders f
    join public.session_access sa on sa.folder_id = f.id
    join me on sa.session_id = me.session_id
    where exists (select 1 from public.interview_questions q where q.folder_id = f.id)
  ),
  used as (
    -- Only the team's own choices spend a pick; a manager's grant does not.
    select f.interview_group, count(*)::integer as n
    from public.session_interview_picks p
    join public.folders f on f.id = p.folder_id
    join me on p.session_id = me.session_id
    where p.picked_by is not null
    group by f.interview_group
  )
  select r.id,
         r.interview_group,
         exists (
           select 1 from public.session_interview_picks p, me
           where p.session_id = me.session_id and p.folder_id = r.id
         ),
         case
           when r.interview_group is null then null
           else greatest(coalesce(g.picks, 0) - coalesce(u.n, 0), 0)
         end
  from released r
  left join public.storyline_interview_groups g
    on g.storyline_id = r.storyline_id and g.group_name = r.interview_group
  left join used u on u.interview_group = r.interview_group;
$$;

grant execute on function public.interview_roster() to authenticated;


-- ---------------------------------------------------------------------------
-- 5. Choosing
-- ---------------------------------------------------------------------------

create or replace function public.pick_interview(p_folder_id uuid)
returns table (ok boolean, message text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me      uuid := public.current_player_id();
  v_session uuid := public.current_session_id();
  v_folder  public.folders;
  v_allowed integer;
  v_used    integer;
begin
  if v_me is null or v_session is null then
    raise exception 'You are not on a case.';
  end if;

  select * into v_folder from public.folders where id = p_folder_id;
  if v_folder.id is null then
    raise exception 'No such person.';
  end if;

  if not exists (
    select 1 from public.session_access
    where session_id = v_session and folder_id = p_folder_id
  ) then
    raise exception 'That person has not been released to your case.';
  end if;

  if v_folder.interview_group is null then
    return query select true, 'No choice needed.'::text;
    return;
  end if;

  if exists (
    select 1 from public.session_interview_picks
    where session_id = v_session and folder_id = p_folder_id
  ) then
    return query select true, 'Already chosen.'::text;
    return;
  end if;

  -- Serialise two teammates choosing at the same moment, so a quota of two
  -- cannot become three.
  perform pg_advisory_xact_lock(hashtext('pick:' || v_session::text));

  select coalesce(g.picks, 0) into v_allowed
  from public.storyline_interview_groups g
  where g.storyline_id = v_folder.storyline_id
    and g.group_name = v_folder.interview_group;
  v_allowed := coalesce(v_allowed, 0);

  select count(*) into v_used
  from public.session_interview_picks p
  join public.folders f on f.id = p.folder_id
  where p.session_id = v_session
    and p.picked_by is not null
    and f.interview_group = v_folder.interview_group;

  if v_used >= v_allowed then
    return query select false, 'Your team has already made its choice.'::text;
    return;
  end if;

  insert into public.session_interview_picks (session_id, folder_id, picked_by)
  values (v_session, p_folder_id, v_me)
  on conflict do nothing;

  return query select true, 'Chosen.'::text;
end;
$$;

grant execute on function public.pick_interview(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 6. Restarting a case takes these back too
--
-- restart_session() from schema-v11, with devices and picks added. Everything
-- else in it is unchanged.
-- ---------------------------------------------------------------------------

create or replace function public.restart_session(p_session_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Only the game manager can restart a case.';
  end if;

  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    raise exception 'No such case.';
  end if;

  -- Everything the beats have handed out.
  delete from public.session_access            where session_id = p_session_id;
  delete from public.session_floor_plan_access where session_id = p_session_id;
  delete from public.session_lock_access       where session_id = p_session_id;
  delete from public.session_device_access     where session_id = p_session_id;
  delete from public.session_interview_picks   where session_id = p_session_id;

  -- Everything the triggers read about how far along the players are. Scoped
  -- to whoever is on this case now: these tables are keyed by player, not by
  -- session, so a wider delete would reach into somebody else's night.
  delete from public.player_lock_progress
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

  delete from public.player_lock_attempts
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

  delete from public.player_hotspot_attempts
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

  delete from public.player_device_progress
   where player_id in (
     select id from public.players where current_session_id = p_session_id
   );

  -- The ending.
  delete from public.accusations  where session_id = p_session_id;
  update public.sessions set accusation_stage = 'closed' where id = p_session_id;

  -- And the story itself.
  delete from public.session_ready where session_id = p_session_id;
  delete from public.session_beats where session_id = p_session_id;

  -- Deliberately untouched: pins and pin_connections. That is their thinking,
  -- not the storyline's, and this button is about pacing.

  perform public.advance_session(p_session_id);
end;
$$;
grant execute on function public.restart_session(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- select * from public.storyline_interview_groups;
-- select title, interview_group from public.folders where interview_group is not null;
-- As a player on a case:  select * from public.interview_roster();
