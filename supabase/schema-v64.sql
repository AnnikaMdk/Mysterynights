-- ============================================================================
-- Mystery Nights — phase 64
--
-- Two more looks: Old India (pichwai) and Modern India (bazaar).
--
-- A case and the front door could only be painted 'noir' or 'cyber_cia'.
-- Both checks now take the two Indian themes as well. Nothing else changes,
-- and no row is touched: every case keeps the look it has.
--
-- Run AFTER schema-v14.sql. Idempotent: safe to re-run.
-- ============================================================================

alter table public.storylines
  drop constraint if exists storylines_theme_check;

alter table public.storylines
  add constraint storylines_theme_check
  check (theme in ('noir', 'cyber_cia', 'pichwai', 'bazaar'));

comment on column public.storylines.theme is
  'Aesthetic theme for the case: "noir" (1947 typewriter/clock), "cyber_cia" '
  '(surveillance command center), "pichwai" (old, mythological India) or '
  '"bazaar" (modern India).';

alter table public.app_settings
  drop constraint if exists app_settings_landing_theme_check;

alter table public.app_settings
  add constraint app_settings_landing_theme_check
  check (landing_theme in ('noir', 'cyber_cia', 'pichwai', 'bazaar'));
