begin;

alter table public.found_report_contacts
  add column reunion_invited boolean not null default false;
create unique index found_one_reunion_invitation
  on public.found_report_contacts (report_reference) where reunion_invited;

-- Requesters may create contact requests, but cannot invite themselves.
drop policy found_contacts_requester_insert on public.found_report_contacts;
create policy found_contacts_requester_insert on public.found_report_contacts
for insert to authenticated with check (
  requester_id = auth.uid() and contact_status = 'pending' and not reunion_invited
  and exists (
    select 1 from public.found_reports as report
    where report.reference = report_reference
      and report.reporter_id <> auth.uid() and report.status = 'found'
  )
);

create function public.invite_found_reunion(p_request_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  target_reference text;
begin
  select report.reference into target_reference
  from public.found_reports as report
  join public.found_report_contacts as request on request.report_reference = report.reference
  where request.id = p_request_id and request.contact_status = 'accepted'
    and report.reporter_id = auth.uid() and report.status = 'found'
    and request.requester_id <> auth.uid()
  for update of report;
  if not found then raise exception 'This contact request is unavailable for reunion confirmation.'; end if;

  update public.found_report_contacts set reunion_invited = false
  where report_reference = target_reference and reunion_invited and id <> p_request_id;
  update public.found_report_contacts set reunion_invited = true where id = p_request_id;
end;
$$;

create function public.confirm_found_reunion(p_reference text, p_story text default '')
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.found_reports
  where reference = p_reference and status = 'found' and reporter_id <> auth.uid()
  for update;
  if not found or not exists (
    select 1 from public.found_report_contacts
    where report_reference = p_reference and requester_id = auth.uid()
      and contact_status = 'accepted' and reunion_invited
  ) then raise exception 'Only the invited owner can confirm this reunion.'; end if;

  update public.found_reports
  set status = 'reunited', reunited_at = now(), reunion_story = left(trim(coalesce(p_story, '')), 1000)
  where reference = p_reference;
end;
$$;

revoke all on function public.invite_found_reunion(uuid), public.confirm_found_reunion(text,text) from public;
grant execute on function public.invite_found_reunion(uuid), public.confirm_found_reunion(text,text) to authenticated;

-- Keep the existing owner update path for closing, while reserving reunion for the RPC.
drop policy found_reports_reporter_update on public.found_reports;
create policy found_reports_reporter_update on public.found_reports
for update to authenticated using (reporter_id = auth.uid() and status = 'found')
with check (reporter_id = auth.uid() and status in ('found','closed') and reunited_at is null);
drop policy found_reports_reporter_insert on public.found_reports;
create policy found_reports_reporter_insert on public.found_reports
for insert to authenticated with check (reporter_id = auth.uid() and status = 'found' and reunited_at is null);

alter table public.missing_alerts add column reunion_confirmed_at timestamptz;
update public.missing_alerts set reunion_confirmed_at = updated_at where status = 'reunited';
create function public.stamp_missing_reunion()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.status <> 'reunited' then
    new.reunion_confirmed_at := null;
  elsif tg_op = 'INSERT' then
    new.reunion_confirmed_at := now();
  elsif old.status <> 'reunited' then
    new.reunion_confirmed_at := now();
  else
    new.reunion_confirmed_at := old.reunion_confirmed_at;
  end if;
  return new;
end;
$$;
create trigger stamp_missing_reunion before insert or update on public.missing_alerts
for each row execute function public.stamp_missing_reunion();

commit;
