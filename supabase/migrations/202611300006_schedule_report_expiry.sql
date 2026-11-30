begin;

create extension if not exists pg_cron with schema pg_catalog;

-- Run daily at 01:00 UTC (03:00 South Africa time) on Supabase.
select cron.schedule(
  'homeward-paws-report-expiry',
  '0 1 * * *',
  $job$select * from public.purge_expired_reports();$job$
);

commit;
