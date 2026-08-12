-- ============================================================================
-- Mystery Nights — phase 6
--
-- Locks: ciphers, keypads and combination cases the players have to crack.
--
-- The same rule as the floor plan hotspots, for the same reason — the answer
-- never travels to a browser. A lock's solution lives only in this schema:
--
--   * locks has no player SELECT policy. Only the admin reads the table.
--   * locks_public is a view with the answer and the reward text dropped,
--     which is what a player's client fetches to draw the lock.
--   * try_lock() is SECURITY DEFINER: it compares the guess itself, spends
--     an attempt, and returns only "right/wrong", how many tries are left,
--     and — once solved — the reward text.
--
-- Attempts are per player, and the allowance is yours to set per lock.
-- Running out is not permanent: bumping extra_attempts for one player hands
-- them more without resetting anyone else.
--
-- Run AFTER schema-v5.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Locks
-- ---------------------------------------------------------------------------

create table if not exists public.locks (
  id           uuid primary key default gen_random_uuid(),
  storyline_id uuid references public.storylines (id) on delete cascade,

  title        text not null default 'Untitled lock',
  -- What the players see as the puzzle: the ciphertext, the riddle, the
  -- scratched note on the back of the case.
  prompt       text,
  image_url    text,

  -- How the input is drawn. 'keypad' gives digits, 'dial' a combination,
  -- 'text' a free-text cipher answer.
  kind         text not null default 'keypad'
                 check (kind in ('keypad', 'dial', 'text')),
  -- Only meaningful for keypad/dial: how many characters the input expects.
  code_length  integer not null default 4,

  -- The answer. Never selectable by a player.
  solution     text not null default '0000',
  -- Compared case-insensitively and ignoring surrounding space, so a text
  -- cipher answer doesn't hinge on how someone typed it.
  case_sensitive boolean not null default false,

  -- What they get for cracking it.
  success_text text not null default 'It opens.',
  -- Shown on a wrong guess. Kept generic on purpose — a hint that narrows
  -- the answer belongs in hint_text, released deliberately.
  failure_text text not null default 'Nothing moves.',
  hint_text    text,

  max_attempts integer not null default 5,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists locks_storyline_idx on public.locks (storyline_id, sort_order);

-- Access mirrors folders and floor plans: to the group, or to one player.
create table if not exists public.session_lock_access (
  session_id uuid not null references public.sessions (id) on delete cascade,
  lock_id    uuid not null references public.locks (id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (session_id, lock_id)
);

create table if not exists public.player_lock_access (
  player_id  uuid not null references public.players (id) on delete cascade,
  lock_id    uuid not null references public.locks (id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (player_id, lock_id)
);

-- The puzzle without the answer.
create or replace view public.locks_public as
  select id, storyline_id, title, prompt, image_url, kind, code_length,
         max_attempts, sort_order
  from public.locks;

-- ---------------------------------------------------------------------------
-- 2. Per-player progress
-- ---------------------------------------------------------------------------

create table if not exists public.player_lock_progress (
  player_id       uuid not null references public.players (id) on delete cascade,
  lock_id         uuid not null references public.locks (id) on delete cascade,
  attempts_used   integer not null default 0,
  -- Extra tries handed out by the manager, on top of the lock's allowance.
  extra_attempts  integer not null default 0,
  solved          boolean not null default false,
  solved_at       timestamptz,
  last_guess      text,
  updated_at      timestamptz not null default now(),
  primary key (player_id, lock_id)
);

-- Every guess, so you can see what a table has been trying and step in.
create table if not exists public.player_lock_attempts (
  id         uuid primary key default gen_random_uuid(),
  player_id  uuid not null references public.players (id) on delete cascade,
  session_id uuid references public.sessions (id) on delete set null,
  lock_id    uuid not null references public.locks (id) on delete cascade,
  guess      text not null,
  was_correct boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists player_lock_attempts_lock_idx
  on public.player_lock_attempts (lock_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 3. try_lock() — the only way to find out if a guess is right
-- ---------------------------------------------------------------------------

create or replace function public.try_lock(p_lock_id uuid, p_guess text)
returns table (
  correct        boolean,
  attempts_left  integer,
  message        text,
  reward_text    text
)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me        uuid := public.current_player_id();
  v_lock      public.locks;
  v_progress  public.player_lock_progress;
  v_allowed   integer;
  v_ok        boolean;
  v_match     boolean;
  v_guess     text := coalesce(trim(p_guess), '');
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  select * into v_lock from public.locks l where l.id = p_lock_id;
  if v_lock.id is null then
    raise exception 'No such lock.';
  end if;

  -- The lock has to actually be released to them. Checked here because this
  -- function runs as its owner and so bypasses RLS.
  v_ok := public.is_admin() or exists (
    select 1 from public.session_lock_access sa
    where sa.lock_id = v_lock.id and sa.session_id = public.current_session_id()
  ) or exists (
    select 1 from public.player_lock_access pa
    where pa.lock_id = v_lock.id and pa.player_id = v_me
  );

  if not v_ok then
    raise exception 'This lock has not been released to you.';
  end if;

  insert into public.player_lock_progress (player_id, lock_id)
  values (v_me, v_lock.id)
  on conflict (player_id, lock_id) do nothing;

  select * into v_progress
  from public.player_lock_progress
  where player_id = v_me and lock_id = v_lock.id;

  -- Already open: hand back the reward without spending anything.
  if v_progress.solved then
    return query select true, 0, v_lock.success_text, v_lock.success_text;
    return;
  end if;

  v_allowed := v_lock.max_attempts + v_progress.extra_attempts;

  if v_progress.attempts_used >= v_allowed then
    return query
      select false, 0,
             'No attempts left. You''ll have to ask for another go.'::text,
             null::text;
    return;
  end if;

  v_match := case
    when v_lock.case_sensitive then v_guess = trim(v_lock.solution)
    else lower(v_guess) = lower(trim(v_lock.solution))
  end;

  update public.player_lock_progress
  set attempts_used = attempts_used + 1,
      last_guess    = v_guess,
      solved        = v_match,
      solved_at     = case when v_match then now() else solved_at end,
      updated_at    = now()
  where player_id = v_me and lock_id = v_lock.id
  returning * into v_progress;

  insert into public.player_lock_attempts
    (player_id, session_id, lock_id, guess, was_correct)
  values
    (v_me, public.current_session_id(), v_lock.id, v_guess, v_match);

  if v_match then
    return query select true, greatest(v_allowed - v_progress.attempts_used, 0),
                        v_lock.success_text, v_lock.success_text;
  else
    return query select false, greatest(v_allowed - v_progress.attempts_used, 0),
                        v_lock.failure_text, null::text;
  end if;
end;
$$;

grant execute on function public.try_lock(uuid, text) to authenticated;

-- Hand one player more tries. Admin only — the check is inside, because the
-- function runs as its owner.
create or replace function public.grant_lock_attempts(
  p_player_id uuid,
  p_lock_id   uuid,
  p_extra     integer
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

  insert into public.player_lock_progress (player_id, lock_id, extra_attempts)
  values (p_player_id, p_lock_id, greatest(p_extra, 0))
  on conflict (player_id, lock_id) do update
    set extra_attempts = public.player_lock_progress.extra_attempts + greatest(p_extra, 0),
        updated_at     = now();
end;
$$;

grant execute on function public.grant_lock_attempts(uuid, uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. RLS
-- ---------------------------------------------------------------------------

alter table public.locks                 enable row level security;
alter table public.session_lock_access   enable row level security;
alter table public.player_lock_access    enable row level security;
alter table public.player_lock_progress  enable row level security;
alter table public.player_lock_attempts  enable row level security;

-- locks: admin only. Players read locks_public.
drop policy if exists locks_select on public.locks;
drop policy if exists locks_write  on public.locks;
create policy locks_select on public.locks for select
  to authenticated using (public.is_admin());
create policy locks_write on public.locks for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

alter view public.locks_public set (security_invoker = on);
grant select on public.locks_public to authenticated;

drop policy if exists session_lock_access_select on public.session_lock_access;
drop policy if exists session_lock_access_write  on public.session_lock_access;
create policy session_lock_access_select on public.session_lock_access for select
  to authenticated using (
    public.is_admin() or session_id = public.current_session_id()
  );
create policy session_lock_access_write on public.session_lock_access for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists player_lock_access_select on public.player_lock_access;
drop policy if exists player_lock_access_write  on public.player_lock_access;
create policy player_lock_access_select on public.player_lock_access for select
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );
create policy player_lock_access_write on public.player_lock_access for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- Progress: you can read your own counter so the UI can show tries left.
-- Nothing but try_lock() writes it.
drop policy if exists player_lock_progress_select on public.player_lock_progress;
create policy player_lock_progress_select on public.player_lock_progress for select
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );

drop policy if exists player_lock_attempts_select on public.player_lock_attempts;
create policy player_lock_attempts_select on public.player_lock_attempts for select
  to authenticated using (
    public.is_admin() or player_id = public.current_player_id()
  );

-- ---------------------------------------------------------------------------
-- 5. Realtime, so a released lock lands on the desk like everything else
-- ---------------------------------------------------------------------------

alter table public.session_lock_access replica identity full;
alter table public.player_lock_access  replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.session_lock_access;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.player_lock_access;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 6. A dummy lock to try the loop on
-- ---------------------------------------------------------------------------

do $$
declare
  v_story_id uuid;
begin
  select id into v_story_id from public.storylines order by sort_order limit 1;
  if v_story_id is null then
    return;
  end if;

  if not exists (select 1 from public.locks where title = 'The clockmaker''s case') then
    insert into public.locks
      (storyline_id, title, prompt, kind, code_length, solution,
       success_text, failure_text, hint_text, max_attempts, sort_order)
    values (
      v_story_id,
      'The clockmaker''s case',
      'A brass combination case. Scratched inside the lid:' || chr(10) || chr(10) ||
      '   "SHE SAID IT TWICE. THE WRONG HOUR, AND THE WRONG HOUR AGAIN."' || chr(10) || chr(10) ||
      'Four digits.',
      'keypad',
      4,
      '0314',
      'The catch gives. Inside: a notebook, and a key with no label.',
      'The dial spins back. Nothing moves.',
      'The witness statement gives the hour. Write it twice.',
      5,
      1
    );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 7. Check it worked
-- ---------------------------------------------------------------------------

-- select title, kind, code_length, max_attempts from public.locks;
-- select p.name, l.title, g.attempts_used, g.extra_attempts, g.solved
--   from public.player_lock_progress g
--   join public.players p on p.id = g.player_id
--   join public.locks l on l.id = g.lock_id;
