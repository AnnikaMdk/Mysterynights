-- ============================================================================
-- Mystery Nights — phase 61
--
-- Replaced by schema-v62.sql, which holds the map, the bag and the feature
-- switches in one file. This file does nothing now, on purpose: run v62.
--
-- It was three files (v59, v60, v61) that each had to agree with the others
-- about the same views and functions, and running them in a different order
-- broke one of them. One file cannot disagree with itself.
-- ============================================================================

do $$ begin
  raise notice 'schema-v61.sql does nothing now. Run schema-v62.sql instead.';
end $$;
