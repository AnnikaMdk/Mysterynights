-- ============================================================================
-- Mystery Nights — phase 4
--
-- Issues every operative a badge.
--
-- Station, badge number and rank are minted when the account is created, so
-- by the time anyone sees their card the details are already on it and the
-- only blank is their name. Everyone starts as a rookie detective.
--
-- Run AFTER schema-v3.sql. Idempotent.
-- ============================================================================

alter table public.players
  add column if not exists badge_no  text,
  add column if not exists station   text,
  add column if not exists rank      text not null default 'Rookie Detective',
  -- Whether they've signed their card. Drives the intake popup.
  add column if not exists onboarded boolean not null default false;

-- ---------------------------------------------------------------------------
-- Minting
-- ---------------------------------------------------------------------------

create or replace function public.mint_badge_no()
returns text
language sql
volatile
as $$
  select 'MN-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
$$;

create or replace function public.mint_station()
returns text
language sql
volatile
as $$
  select 'PRECINCT ' || lpad((floor(random() * 23) + 2)::int::text, 2, '0');
$$;

-- ---------------------------------------------------------------------------
-- New accounts arrive with a badge already filled in
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.players (user_id, name, avatar_url, badge_no, station, rank)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, 'operative'), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    public.mint_badge_no(),
    public.mint_station(),
    'Rookie Detective'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- Anyone already signed up gets one too.
update public.players
set badge_no = coalesce(badge_no, public.mint_badge_no()),
    station  = coalesce(station,  public.mint_station()),
    rank     = coalesce(nullif(rank, ''), 'Rookie Detective')
where badge_no is null or station is null or rank is null or rank = '';

-- ---------------------------------------------------------------------------
-- Check it landed
-- ---------------------------------------------------------------------------

-- select name, badge_no, station, rank, onboarded from public.players;
