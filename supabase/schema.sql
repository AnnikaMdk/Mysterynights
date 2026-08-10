-- ============================================================================
-- Mystery Nights — investigation pinboard game
-- v1 schema: tables, RLS, realtime, seed data
--
-- Run this whole file once in the Supabase SQL editor
-- (Dashboard → SQL Editor → New query → paste → Run).
-- It is idempotent: safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.players (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.folders (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,                 -- e.g. "Subject 04 — E. Vance"
  subject     text,                          -- the person or topic it represents
  kind        text not null default 'person' check (kind in ('person', 'topic')),
  cover_label text,                          -- short tag shown on the desk folder
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.folder_pages (
  id         uuid primary key default gen_random_uuid(),
  folder_id  uuid not null references public.folders (id) on delete cascade,
  page_order integer not null default 0,
  heading    text,
  content    text,                           -- placeholder prose for now
  image_url  text,                           -- placeholder; fill in later
  created_at timestamptz not null default now(),
  unique (folder_id, page_order)
);

-- Which players can see which folders. This is what the manager toggles.
create table if not exists public.player_access (
  player_id  uuid not null references public.players (id) on delete cascade,
  folder_id  uuid not null references public.folders (id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (player_id, folder_id)
);

create table if not exists public.pins (
  id         uuid primary key default gen_random_uuid(),
  player_id  uuid not null references public.players (id) on delete cascade,
  x          double precision not null default 0,   -- board coords, px from top-left
  y          double precision not null default 0,
  label      text not null default 'New clue',
  body       text,
  image_url  text,
  kind       text not null default 'note' check (kind in ('note', 'photo', 'clue')),
  created_at timestamptz not null default now()
);

-- A red thread between two pins.
create table if not exists public.pin_connections (
  id         uuid primary key default gen_random_uuid(),
  player_id  uuid not null references public.players (id) on delete cascade,
  pin_a_id   uuid not null references public.pins (id) on delete cascade,
  pin_b_id   uuid not null references public.pins (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint pin_connections_distinct check (pin_a_id <> pin_b_id)
);

create index if not exists folder_pages_folder_idx    on public.folder_pages (folder_id, page_order);
create index if not exists player_access_player_idx   on public.player_access (player_id);
create index if not exists pins_player_idx            on public.pins (player_id);
create index if not exists pin_connections_player_idx on public.pin_connections (player_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- v1 posture, matching "auth hardening comes after the loop works":
--   * players have no auth of their own, so anon can read/write the player-owned
--     tables (players, pins, pin_connections).
--   * folders / folder_pages / player_access are READ-ONLY to anon.
--   * only an authenticated user (the manager, via Supabase Auth) can write
--     player_access, folders, or folder_pages.
--
-- Known v1 limitation: anon can read every folder row directly through the API,
-- so player_access gates the UI, not the data. See SECURITY.md for the fix.
-- ---------------------------------------------------------------------------

alter table public.players         enable row level security;
alter table public.folders         enable row level security;
alter table public.folder_pages    enable row level security;
alter table public.player_access   enable row level security;
alter table public.pins            enable row level security;
alter table public.pin_connections enable row level security;

-- players: anyone may create a profile and read the roster (manager needs the list)
drop policy if exists players_read   on public.players;
drop policy if exists players_insert on public.players;
drop policy if exists players_update on public.players;
create policy players_read   on public.players for select using (true);
create policy players_insert on public.players for insert with check (true);
create policy players_update on public.players for update using (true) with check (true);

-- folders + pages: world readable, manager writable
drop policy if exists folders_read          on public.folders;
drop policy if exists folders_manager_write on public.folders;
create policy folders_read          on public.folders for select using (true);
create policy folders_manager_write on public.folders for all
  to authenticated using (true) with check (true);

drop policy if exists folder_pages_read          on public.folder_pages;
drop policy if exists folder_pages_manager_write on public.folder_pages;
create policy folder_pages_read          on public.folder_pages for select using (true);
create policy folder_pages_manager_write on public.folder_pages for all
  to authenticated using (true) with check (true);

-- player_access: readable by all (players need it, and Realtime honours RLS),
-- writable only by the manager
drop policy if exists player_access_read          on public.player_access;
drop policy if exists player_access_manager_write on public.player_access;
create policy player_access_read          on public.player_access for select using (true);
create policy player_access_manager_write on public.player_access for all
  to authenticated using (true) with check (true);

-- pins + connections: fully open in v1 (board is keyed by player_id client-side)
drop policy if exists pins_all on public.pins;
create policy pins_all on public.pins for all using (true) with check (true);

drop policy if exists pin_connections_all on public.pin_connections;
create policy pin_connections_all on public.pin_connections for all using (true) with check (true);

-- ---------------------------------------------------------------------------
-- Realtime — the table page subscribes to player_access so granting a folder
-- makes it appear on the player's desk with no refresh.
-- ---------------------------------------------------------------------------

alter table public.player_access replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.player_access;
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Seed data (dummy content — replace with the real dossiers later)
-- ---------------------------------------------------------------------------

insert into public.players (name)
select v.name
from (values ('Test Player'), ('Annika')) as v(name)
where not exists (select 1 from public.players p where p.name = v.name);

insert into public.folders (title, subject, kind, cover_label, sort_order)
select v.title, v.subject, v.kind, v.cover_label, v.sort_order
from (values
  ('SUBJECT 01 — E. VANCE',   'Eleanor Vance',    'person', 'VANCE, E.',   1),
  ('SUBJECT 02 — M. HALLOWAY','Marcus Halloway',  'person', 'HALLOWAY, M.',2),
  ('SUBJECT 03 — R. OKONKWO', 'Rita Okonkwo',     'person', 'OKONKWO, R.', 3),
  ('CASE FILE — THE LONG HOUR','The Long Hour',   'topic',  'LONG HOUR',   4)
) as v(title, subject, kind, cover_label, sort_order)
where not exists (select 1 from public.folders f where f.title = v.title);

-- Four placeholder pages per folder.
insert into public.folder_pages (folder_id, page_order, heading, content, image_url)
select f.id, p.page_order, p.heading,
       replace(p.content, '{{SUBJECT}}', coalesce(f.subject, f.title)),
       null
from public.folders f
cross join (values
  (0, 'TARGET ASSET FILE',
      'CLASSIFICATION: ██████████ / EYES ONLY

DESIGNATION.......... {{SUBJECT}}
STATUS............... ACTIVE — UNCONFIRMED
LAST OBSERVED........ ██ ███ , 03:14 LOCAL
RISK LEVEL........... ELEVATED

Placeholder dossier text. Everything on this page is dummy content
pending review. Subject was logged entering the property at an hour
inconsistent with the statement given. Corroboration ██████████.'),
  (1, 'ASSOCIATED WITH',
      'KNOWN ASSOCIATES

— ████████ ████  ......... employer, 6 yrs
— R. OKONKWO  ............ neighbour, hostile
— "THE CLOCKMAKER"  ...... unidentified

Placeholder. Replace with the real association web. Two of the names
above appear in the ledger recovered from the ██████ property; the
third is an alias with no matching record.'),
  (2, 'ACTIVITY LOG',
      '21:40  Leaves the ██████ on foot. Alone.
22:05  Seen at the east gate. Carrying a case.
22:5█  GAP IN RECORD — ██████████████████████
23:47  Returns. Case is not recovered.
00:12  All lights out.

Placeholder timeline. The gap is the point of interest.'),
  (3, 'WITNESS STATEMENT',
      '"I know what the clock said. I looked at it twice because I did not
believe it the first time. It was the wrong hour and it had been the
wrong hour for a while."

                                        — witness ███, transcript p.4

RISK ASSESSMENT: ELEVATED
RECOMMENDATION.: CONTINUE SURVEILLANCE

Placeholder statement.')
) as p(page_order, heading, content)
where not exists (
  select 1 from public.folder_pages fp
  where fp.folder_id = f.id and fp.page_order = p.page_order
);

-- Give the seeded test player one folder to start with, so the desk is not
-- empty on first run. Grant the rest from the manager page.
insert into public.player_access (player_id, folder_id)
select p.id, f.id
from public.players p, public.folders f
where p.name = 'Test Player' and f.sort_order = 1
on conflict do nothing;
