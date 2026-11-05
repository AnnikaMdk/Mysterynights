-- ============================================================================
-- Mystery Nights — phase 75
--
-- Adding a slide in the builder failed with "DELETE requires a WHERE clause".
--
-- Supabase runs pg_safeupdate, which refuses any DELETE without a WHERE,
-- even on a temporary table. Four functions empty a scratch table that way:
--
--   * rules_from_story   delete from _rules;    (v68, runs on every slide,
--                                                request or release change)
--   * score_room         delete from _points;   (v69)
--   * check_story        delete from _given;    (v72, v73)
--
-- The Docker test database has no pg_safeupdate, so db:golden never saw it.
--
-- This rewrites each such line in place as "delete from _x where true;",
-- which pg_safeupdate accepts and which does the same thing. It finds the
-- lines itself, so it fixes whichever version of each function is live.
--
-- Run AFTER schema-v74.sql. Idempotent: safe to re-run, and a no-op once done.
-- ============================================================================

do $$
declare
  f record;
  v_def text;
  v_new text;
begin
  for f in
    select p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and p.prosrc ~* 'delete\s+from\s+_\w+\s*;'
  loop
    v_def := pg_get_functiondef(f.oid);
    v_new := regexp_replace(v_def, '(delete\s+from\s+_\w+)\s*;', '\1 where true;', 'gi');
    if v_new <> v_def then
      execute v_new;
    end if;
  end loop;
end
$$;
