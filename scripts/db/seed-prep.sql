-- TEST ONLY. Run between the schema and the seed.
--
-- case-02-seed.sql inserts a request before the request it depends on
-- (requires_request_id). Production never notices, because every run there
-- upserts over rows an earlier run left behind. On an empty database the
-- foreign key refuses the first pass. Checking it at commit instead of per
-- row lets the seed load as written; the constraint is still enforced.
alter table public.storyline_requests
  alter constraint storyline_requests_requires_request_id_fkey
  deferrable initially deferred;
