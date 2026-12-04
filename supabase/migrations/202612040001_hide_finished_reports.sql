create table public.hidden_my_reports (
  user_id uuid not null references auth.users(id) on delete cascade,
  missing_id uuid unique references public.missing_alerts(id) on delete cascade,
  found_id uuid unique references public.found_reports(id) on delete cascade,
  sighted_id uuid unique references public.sighted_reports(id) on delete cascade,
  check (num_nonnulls(missing_id, found_id, sighted_id) = 1)
);

create index hidden_my_reports_user_id_idx on public.hidden_my_reports (user_id);

alter table public.hidden_my_reports enable row level security;
revoke all on public.hidden_my_reports from anon, authenticated;
grant select on public.hidden_my_reports to authenticated;

create policy read_own_hidden_reports on public.hidden_my_reports
  for select to authenticated using (user_id = (select auth.uid()));

create function public.hide_finished_report(report_kind text, report_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Sign in to manage your reports.';
  end if;

  case report_kind
    when 'missing' then
      insert into public.hidden_my_reports (user_id, missing_id)
      select caller, id from public.missing_alerts
      where id = report_id and owner_id = caller and status in ('closed', 'reunited')
      on conflict (missing_id) do update set user_id = excluded.user_id;
    when 'found' then
      insert into public.hidden_my_reports (user_id, found_id)
      select caller, id from public.found_reports
      where id = report_id and reporter_id = caller and status in ('closed', 'reunited')
      on conflict (found_id) do update set user_id = excluded.user_id;
    when 'sighted' then
      insert into public.hidden_my_reports (user_id, sighted_id)
      select caller, id from public.sighted_reports
      where id = report_id and reporter_id = caller and status in ('closed', 'resolved')
      on conflict (sighted_id) do update set user_id = excluded.user_id;
    else
      raise exception 'Invalid report type.';
  end case;

  if not found then
    raise exception 'Only your finished reports can be removed.';
  end if;
end;
$$;

revoke all on function public.hide_finished_report(text, uuid) from public, anon, authenticated;
grant execute on function public.hide_finished_report(text, uuid) to authenticated;
