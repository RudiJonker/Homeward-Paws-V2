begin;

create or replace function public.purge_expired_reports()
returns table (missing_alerts_deleted bigint, found_reports_deleted bigint, sighted_reports_deleted bigint)
language plpgsql
set search_path = ''
as $$
declare
  cutoff timestamptz := statement_timestamp() - interval '1440 hours';
  -- Use the last report update as a conservative proxy for closure.
  finished_cutoff timestamptz := statement_timestamp() - interval '2160 hours';
begin
  -- Avoid racing a new response or status update. Skip a busy database
  -- by failing immediately so a later run can try again.
  lock table public.missing_alerts, public.found_reports, public.sighted_reports,
    public.found_report_contacts, public.sighted_report_contacts
    in share row exclusive mode nowait;

  delete from public.missing_alerts as alert
  where (alert.status = 'reunited' and alert.reunion_confirmed_at <= cutoff)
     or (alert.status = 'closed' and alert.updated_at <= finished_cutoff);
  get diagnostics missing_alerts_deleted = row_count;

  delete from public.found_reports as report
  where (report.status = 'reunited' and report.reunited_at <= cutoff)
     or (report.status = 'closed' and report.updated_at <= finished_cutoff)
     or (
       report.status = 'found' and report.created_at <= cutoff
       and not exists (
         select 1 from public.found_report_contacts as response
         where response.report_reference = report.reference
       )
     );
  get diagnostics found_reports_deleted = row_count;

  delete from public.sighted_reports as report
  where (report.status in ('closed', 'resolved') and report.updated_at <= finished_cutoff)
     or (
       report.status = 'sighted' and report.created_at <= cutoff
       and not exists (
         select 1 from public.sighted_report_contacts as response
         where response.report_reference = report.reference
       )
     );
  get diagnostics sighted_reports_deleted = row_count;

  return next;
end;
$$;

revoke all on function public.purge_expired_reports() from public, anon, authenticated, service_role;

commit;
