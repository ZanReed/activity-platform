-- verify-0114.sql — the `submissions` table is retired (migration 0114).
-- Run with `pnpm verify:auth --target live|local`.
--
--   §A — catalog (runs on live): the table, its view, its policies and its
--        indexes are gone; nothing in public still reads it; the nightly
--        purge is still a pinned definer function, closed to clients. Its
--        cron job is verify-cron-jobs' purge_is_scheduled_nightly (live).
--   §B — liveness (local only): the restated purge RUNS, in a rolled-back
--        transaction, and still prints its counted report.

-- @section A-catalog
-- @expect-rows
select 'submissions_dropped',
       to_regclass('public.submissions') is null,
       'the table is gone (its rows were wiped by 0029)';
select 'aggregate_view_dropped',
       to_regclass('public.activity_aggregate_stats') is null,
       'the view over it went too: it only ever aggregated submissions';
select 'nothing_named_submissions_left',
       not exists (select 1 from pg_policies where policyname like 'submissions\_%')
       and not exists (select 1 from pg_indexes where schemaname = 'public' and indexname like 'submissions\_%')
       and not exists (select 1 from pg_constraint where conname like 'submissions\_%'),
       'policies, indexes (incl. 0005''s attempt and 0009''s FK-covering ones) and constraints';
select 'no_function_reads_submissions',
       not exists (select 1 from pg_proc
                    where pronamespace = 'public'::regnamespace
                      and prosrc ~* '(from|into|update|join)\s+(public\.)?submissions\M'),
       'the purge''s step 2 was the last reader';
select 'purge_still_pinned_definer_closed',
       exists (select 1 from pg_proc p
                where p.proname = 'purge_soft_deleted' and p.prosecdef
                  and p.proconfig @> array['search_path=public']
                  and not has_function_privilege('authenticated', p.oid, 'execute')
                  and not has_function_privilege('anon', p.oid, 'execute')),
       'v9 keeps v8''s posture';

-- @section B-purge-liveness
-- @local-only (runs the purge, rolled back)
-- @expect-log purge_soft_deleted: section_checks
begin;
select purge_soft_deleted();
rollback;
