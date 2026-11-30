-- Read-only preview. Run in the Homeward Paws V2 SQL Editor.
with candidates as (
  select 'Missing alert' as report_type,
         alert.reference,
         'Reunited' as expiry_reason,
         alert.reunion_confirmed_at as retention_started_at
  from public.missing_alerts as alert
  where alert.status = 'reunited'

  union all

  select 'Found report', report.reference, 'Reunited', report.reunited_at
  from public.found_reports as report
  where report.status = 'reunited'

  union all

  select 'Found report', report.reference, 'No responses', report.created_at
  from public.found_reports as report
  where report.status = 'found'
    and not exists (
      select 1
      from public.found_report_contacts as response
      where response.report_reference = report.reference
    )

  union all

  select 'Sighted report', report.reference, 'No responses', report.created_at
  from public.sighted_reports as report
  where report.status = 'sighted'
    and not exists (
      select 1
      from public.sighted_report_contacts as response
      where response.report_reference = report.reference
    )
)
select report_type,
       reference,
       expiry_reason,
       retention_started_at,
       retention_started_at + interval '1440 hours' as expires_at
from candidates
where retention_started_at <= now() - interval '1440 hours'
order by expires_at, report_type, reference;
