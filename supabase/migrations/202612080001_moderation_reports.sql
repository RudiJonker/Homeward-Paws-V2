begin;

create table public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null,
  reported_user_id uuid not null,
  report_type text not null check (report_type in ('content', 'user')),
  source_type text not null check (source_type in (
    'missing', 'found', 'sighted', 'private_sighting', 'found_contact', 'sighted_contact'
  )),
  source_id uuid not null,
  reason text not null check (reason in (
    'inappropriate_content', 'scam_or_spam', 'misleading_content',
    'harassment', 'privacy_violation', 'other'
  )),
  comment text check (char_length(comment) <= 500),
  source_excerpt text,
  status text not null default 'pending' check (status in ('pending', 'dismissed', 'actioned')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  resolution text check (resolution in ('dismiss', 'hide', 'restrict')),
  check (reporter_id <> reported_user_id)
);

-- Keep the report reference even if the original case or account expires.
create unique index moderation_reports_pending_unique
  on public.moderation_reports (reporter_id, report_type, source_type, source_id)
  where status = 'pending';
create index moderation_reports_pending_queue
  on public.moderation_reports (created_at, id) where status = 'pending';

alter table public.moderation_reports enable row level security;
revoke all on public.moderation_reports from public, anon, authenticated;
grant select on public.moderation_reports to authenticated;

create policy moderation_reports_admin_read on public.moderation_reports
  for select to authenticated using ((select public.is_app_admin()));

create function public.submit_moderation_report(
  p_report_type text,
  p_source_type text,
  p_source_id uuid,
  p_reason text,
  p_comment text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reporter_id uuid := auth.uid();
  v_reported_user_id uuid;
  v_source_excerpt text;
begin
  if not exists (
    select 1 from public.profiles
    where id = v_reporter_id and profile_completed
  ) then
    raise exception 'A completed member profile is required.' using errcode = '42501';
  end if;

  -- Resolve the author on the server. Private contributions can only be
  -- reported by the owner of the case that received them.
  case p_source_type
    when 'missing' then
      select owner_id into v_reported_user_id
      from public.missing_alerts where id = p_source_id;
    when 'found' then
      select reporter_id into v_reported_user_id
      from public.found_reports where id = p_source_id;
    when 'sighted' then
      select reporter_id into v_reported_user_id
      from public.sighted_reports where id = p_source_id;
    when 'private_sighting' then
      select sighting.author_id, left(concat_ws(' · ',
        nullif(sighting.location_details, ''), nullif(sighting.note, '')), 1500)
      into v_reported_user_id, v_source_excerpt
      from public.alert_sightings as sighting
      join public.missing_alerts as alert on alert.reference = sighting.alert_reference
      where sighting.id = p_source_id and alert.owner_id = v_reporter_id;
    when 'found_contact' then
      select request.requester_id into v_reported_user_id
      from public.found_report_contacts as request
      join public.found_reports as report on report.reference = request.report_reference
      where request.id = p_source_id and report.reporter_id = v_reporter_id;
    when 'sighted_contact' then
      select request.requester_id into v_reported_user_id
      from public.sighted_report_contacts as request
      join public.sighted_reports as report on report.reference = request.report_reference
      where request.id = p_source_id and report.reporter_id = v_reporter_id;
    else
      raise exception 'Invalid reporting source.' using errcode = '22023';
  end case;

  if v_reported_user_id is null or v_reported_user_id = v_reporter_id then
    raise exception 'This item cannot be reported.' using errcode = '42501';
  end if;

  insert into public.moderation_reports (
    reporter_id, reported_user_id, report_type, source_type, source_id, reason, comment, source_excerpt
  ) values (
    v_reporter_id, v_reported_user_id, p_report_type, p_source_type,
    p_source_id, p_reason, nullif(btrim(p_comment), ''), v_source_excerpt
  )
  on conflict (reporter_id, report_type, source_type, source_id)
    where status = 'pending' do nothing;
end;
$$;

revoke all on function public.submit_moderation_report(text, text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_moderation_report(text, text, uuid, text, text)
  to authenticated;

commit;
