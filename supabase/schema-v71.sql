-- ============================================================================
-- Mystery Nights — phase 71
--
-- Phase 6: a look as data.
-- See docs/architecture/05-phase-2-8-plan.md, phase 6.
--
-- The four looks there are (noir, the CIA terminal, Old India, Modern India)
-- stay exactly as they are: a stylesheet and a desk each. They become the
-- four presets in a themes table. A new look is a row: which preset it
-- starts from, the colours it changes, its own fonts, and its own words.
-- No code, and no edit to the presets.
--
--   tokens  {"--th-accent": "#c08a3e", ...}   colours over the preset's
--   fonts   [{"family": "Tiro Devanagari Hindi", "url": "https://fonts.
--            googleapis.com/css2?family=...", "as": "--th-font-display"}]
--   words   {"agency": "The Court", "director": "The Diwan", ...}
--
-- What a look may hold is checked in Postgres, not only in the browser: a
-- colour cannot carry a url() or a second CSS rule, and a font can only
-- come from Google Fonts.
--
-- A case picks a look with storylines.theme_id. Its preset is copied into
-- storylines.theme, so the desk and everything that reads `theme` today keep
-- working unchanged. case_settings() hands a player the rest.
--
-- Run AFTER schema-v70.sql (and v64, which lets a case be painted in the two
-- Indian looks). Idempotent: safe to re-run.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. What a look may hold
-- ---------------------------------------------------------------------------

create or replace function public.theme_tokens_ok(t jsonb)
returns boolean
language sql
immutable
as $$
  select jsonb_typeof(t) = 'object'
     and not exists (
       select 1 from jsonb_each(t) e
        where e.key !~ '^--th-[a-z0-9-]{1,40}$'
           or jsonb_typeof(e.value) <> 'string'
           -- A colour, a length or a var(): letters, digits, # . , % ( ) - and
           -- spaces. Nothing that could close the rule or fetch a url.
           or e.value #>> '{}' !~ '^[#a-zA-Z0-9 ,.%()-]{1,80}$'
           or e.value #>> '{}' ~* '(url|expression|import)\s*\(');
$$;

create or replace function public.theme_fonts_ok(f jsonb)
returns boolean
language sql
immutable
as $$
  select jsonb_typeof(f) = 'array'
     and jsonb_array_length(f) <= 4
     and not exists (
       select 1 from jsonb_array_elements(f) e
        where jsonb_typeof(e) <> 'object'
           or e ->> 'family' !~ '^[A-Za-z0-9 ]{1,60}$'
           or e ->> 'url' !~ '^https://fonts\.googleapis\.com/css2\?[A-Za-z0-9=&:;,@+._%-]+$'
           or length(e ->> 'url') > 400
           or e ->> 'as' not in ('--th-font-body', '--th-font-display', '--th-font-print')
           or exists (select 1 from jsonb_object_keys(e) k where k not in ('family', 'url', 'as')));
$$;

create or replace function public.theme_words_ok(w jsonb)
returns boolean
language sql
immutable
as $$
  select jsonb_typeof(w) = 'object'
     and not exists (
       select 1 from jsonb_each(w) e
        where e.key !~ '^[a-z][a-z0-9_]{0,40}$'
           or jsonb_typeof(e.value) <> 'string'
           or length(e.value #>> '{}') > 200);
$$;


-- ---------------------------------------------------------------------------
-- 2. The looks
-- ---------------------------------------------------------------------------

create table if not exists public.themes (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  -- The preset it starts from: its stylesheet, its desk, how a screen
  -- arrives. A preset's base is itself.
  base       text not null,
  is_preset  boolean not null default false,
  tokens     jsonb not null default '{}'::jsonb,
  fonts      jsonb not null default '[]'::jsonb,
  words      jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint themes_base_check check (base in ('noir', 'cyber_cia', 'pichwai', 'bazaar')),
  constraint themes_tokens_ok check (public.theme_tokens_ok(tokens)),
  constraint themes_fonts_ok  check (public.theme_fonts_ok(fonts)),
  constraint themes_words_ok  check (public.theme_words_ok(words))
);

alter table public.themes enable row level security;
drop policy if exists themes_select on public.themes;
create policy themes_select on public.themes for select
  to authenticated using (public.is_admin() or is_preset);
drop policy if exists themes_write on public.themes;
create policy themes_write on public.themes for all
  to authenticated using (public.is_admin() and not is_preset)
  with check (public.is_admin() and not is_preset);
grant select, insert, update, delete on public.themes to authenticated;

-- The four looks there are, as presets. Their colours, fonts and words are
-- in their stylesheets and desks, so the rows only name them.
insert into public.themes (id, name, base, is_preset) values
  (md5('theme:noir')::uuid,      '1947 · Paper and fog',  'noir',      true),
  (md5('theme:cyber_cia')::uuid, 'CIA · Terminal',        'cyber_cia', true),
  (md5('theme:pichwai')::uuid,   'Old India · Pichwai',   'pichwai',   true),
  (md5('theme:bazaar')::uuid,    'Modern India · Bazaar', 'bazaar',    true)
on conflict (id) do nothing;


-- ---------------------------------------------------------------------------
-- 3. A case's look
-- ---------------------------------------------------------------------------

alter table public.storylines
  add column if not exists theme_id uuid references public.themes (id) on delete set null;

-- The preset follows the look, so `theme` stays the one thing the desk and
-- the stylesheets read.
create or replace function public.storylines_theme_follows()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.theme_id is not null then
    select base into new.theme from public.themes where id = new.theme_id;
  end if;
  return new;
end;
$$;

drop trigger if exists storylines_theme_follows on public.storylines;
create trigger storylines_theme_follows
  before insert or update of theme_id, theme on public.storylines
  for each row execute function public.storylines_theme_follows();

-- A look changed while cases use it: nothing to copy except the preset.
create or replace function public.themes_base_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.storylines set theme = new.base
   where theme_id = new.id and theme is distinct from new.base;
  return null;
end;
$$;

drop trigger if exists themes_base_changed on public.themes;
create trigger themes_base_changed
  after update of base on public.themes
  for each row execute function public.themes_base_changed();


-- ---------------------------------------------------------------------------
-- 4. What a player's screens may know: the look comes with the rest
--
-- schema-v62's case_settings(), with `look` added. Dropped first because
-- the columns it returns change.
-- ---------------------------------------------------------------------------

drop function if exists public.case_settings();
create function public.case_settings()
returns table (
  map_image_url text,
  bag_size      integer,
  features      jsonb,
  look          jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  select st.map_image_url,
         coalesce(st.bag_size, 3),
         coalesce(st.features, '{}'::jsonb),
         case when th.id is null or th.is_preset then null
              else jsonb_build_object('tokens', th.tokens, 'fonts', th.fonts, 'words', th.words)
         end
    from public.sessions se
    join public.storylines st on st.id = se.storyline_id
    left join public.themes th on th.id = st.theme_id
   where se.id = public.current_session_id();
$$;

revoke all on function public.case_settings() from public;
grant execute on function public.case_settings() to authenticated;
