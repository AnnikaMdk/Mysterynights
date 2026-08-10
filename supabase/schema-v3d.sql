-- ============================================================================
-- Mystery Nights — phase 3d
--
-- Retires pins.player_id / pin_connections.player_id as a requirement.
--
-- Both were NOT NULL from v1, when a board belonged to exactly one player.
-- v3 moved the board onto the session and added created_by, so the old column
-- is redundant — but the constraint stayed, and any insert that didn't set it
-- failed with:
--
--   null value in column "player_id" of relation "pins"
--   violates not-null constraint
--
-- The app now fills it in anyway, so this migration is not urgent. It's here
-- so the column stops being a trap for anything written later.
--
-- Run AFTER schema-v3.sql. Idempotent.
-- ============================================================================

alter table public.pins            alter column player_id drop not null;
alter table public.pin_connections alter column player_id drop not null;

-- Backfill authorship for anything made before created_by existed.
update public.pins            set created_by = player_id where created_by is null;
update public.pin_connections set created_by = player_id where created_by is null;

comment on column public.pins.player_id is
  'Legacy: the board used to belong to one player. Use created_by, and session_id for the board.';
comment on column public.pin_connections.player_id is
  'Legacy: see pins.player_id.';
