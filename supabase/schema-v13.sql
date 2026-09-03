-- ============================================================================
-- Mystery Nights phase 13
--
-- Theme belongs to the storyline.
--
-- A case decides its own aesthetic: classic 1947 noir or cyberpunk CIA detective.
-- The resolution order in the application is:
--   1. Active storyline theme (from the player's current session)
--   2. User/Game Master cookie or manual override
--   3. Default ('noir')
--
-- Run AFTER schema-v12.sql. Idempotent.
-- ============================================================================

alter table public.storylines
  add column if not exists theme text not null default 'noir'
  check (theme in ('noir', 'cyber_cia'));

comment on column public.storylines.theme is
  'Aesthetic theme for the case: "noir" (1947 typewriter/clock) or "cyber_cia" (surveillance command center).';
