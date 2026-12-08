begin;

create table public.member_blocks (
  blocker_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  blocked_name text not null check (char_length(blocked_name) between 1 and 120),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index member_blocks_blocked_idx on public.member_blocks (blocked_id, blocker_id);
alter table public.member_blocks enable row level security;
revoke all on public.member_blocks from public, anon, authenticated;
grant select, insert, delete on public.member_blocks to authenticated;
create policy member_blocks_read on public.member_blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy member_blocks_add on public.member_blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy member_blocks_remove on public.member_blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

create function public.member_interaction_blocked(p_other uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.member_blocks
    where (blocker_id = (select auth.uid()) and blocked_id = p_other)
       or (blocked_id = (select auth.uid()) and blocker_id = p_other)
  );
$$;
revoke all on function public.member_interaction_blocked(uuid) from public, anon, authenticated;
grant execute on function public.member_interaction_blocked(uuid) to anon, authenticated;

create policy missing_alerts_block_visibility on public.missing_alerts
  as restrictive for select to authenticated
  using (not public.member_interaction_blocked(owner_id));

create policy found_reports_block_visibility on public.found_reports
  as restrictive for select to authenticated
  using (not public.member_interaction_blocked(reporter_id));

create policy sighted_reports_block_visibility on public.sighted_reports
  as restrictive for select to authenticated
  using (not public.member_interaction_blocked(reporter_id));

create policy alert_sightings_block_creation on public.alert_sightings
  as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.missing_alerts as report
    where report.reference = alert_sightings.alert_reference
      and not public.member_interaction_blocked(report.owner_id)
  ));

create policy found_report_contacts_block_creation on public.found_report_contacts
  as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.found_reports as report
    where report.reference = found_report_contacts.report_reference
      and not public.member_interaction_blocked(report.reporter_id)
  ));

create policy sighted_report_contacts_block_creation on public.sighted_report_contacts
  as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.sighted_reports as report
    where report.reference = sighted_report_contacts.report_reference
      and not public.member_interaction_blocked(report.reporter_id)
  ));

commit;
