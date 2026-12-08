begin;

create table public.moderation_restrictions (
  user_id uuid primary key references public.profiles(id) on delete cascade
);
alter table public.moderation_restrictions enable row level security;
revoke all on public.moderation_restrictions from public, anon, authenticated;

create function public.is_moderation_restricted()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.moderation_restrictions where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_moderation_restricted() from public, anon, authenticated;
grant execute on function public.is_moderation_restricted() to authenticated;

create policy missing_alerts_moderation_insert on public.missing_alerts
  as restrictive for insert to authenticated
  with check (not (select public.is_moderation_restricted()));

create policy found_reports_moderation_insert on public.found_reports
  as restrictive for insert to authenticated
  with check (not (select public.is_moderation_restricted()));

create policy sighted_reports_moderation_insert on public.sighted_reports
  as restrictive for insert to authenticated
  with check (not (select public.is_moderation_restricted()));

create policy alert_sightings_moderation_insert on public.alert_sightings
  as restrictive for insert to authenticated
  with check (not (select public.is_moderation_restricted()));

create policy found_report_contacts_moderation_insert on public.found_report_contacts
  as restrictive for insert to authenticated
  with check (not (select public.is_moderation_restricted()));

create policy sighted_report_contacts_moderation_insert on public.sighted_report_contacts
  as restrictive for insert to authenticated
  with check (not (select public.is_moderation_restricted()));


create table public.moderation_hidden_content (
  source_type text not null check (source_type in ('missing', 'found', 'sighted')),
  source_id uuid not null,
  primary key (source_type, source_id)
);
alter table public.moderation_hidden_content enable row level security;
revoke all on public.moderation_hidden_content from public, anon, authenticated;

create function public.is_moderation_hidden(p_source_type text, p_source_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.moderation_hidden_content
    where source_type = p_source_type and source_id = p_source_id
  );
$$;
revoke all on function public.is_moderation_hidden(text, uuid) from public, anon, authenticated;
grant execute on function public.is_moderation_hidden(text, uuid) to anon, authenticated;

create policy missing_alerts_moderation_visibility on public.missing_alerts
  as restrictive for select to anon, authenticated
  using (not public.is_moderation_hidden('missing', id));

create policy found_reports_moderation_visibility on public.found_reports
  as restrictive for select to anon, authenticated
  using (not public.is_moderation_hidden('found', id));

create policy sighted_reports_moderation_visibility on public.sighted_reports
  as restrictive for select to anon, authenticated
  using (not public.is_moderation_hidden('sighted', id));

create function public.resolve_moderation_report(p_report_id uuid, p_action text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_report public.moderation_reports%rowtype;
begin
  if not public.is_app_admin() then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;

  select * into v_report from public.moderation_reports
  where id = p_report_id and status = 'pending' for update;
  if not found then
    raise exception 'This report is no longer pending.';
  end if;

  if p_action = 'hide' and v_report.source_type in ('missing', 'found', 'sighted') then
    insert into public.moderation_hidden_content (source_type, source_id)
    values (v_report.source_type, v_report.source_id) on conflict do nothing;
  elsif p_action = 'restrict' then
    if not exists (select 1 from public.profiles where id = v_report.reported_user_id) then
      raise exception 'This account no longer exists.';
    end if;
    insert into public.moderation_restrictions (user_id)
    values (v_report.reported_user_id)
    on conflict do nothing;
  elsif p_action is distinct from 'dismiss' then
    raise exception 'Invalid moderation action.' using errcode = '22023';
  end if;

  update public.moderation_reports
  set status = case when p_action = 'dismiss' then 'dismissed' else 'actioned' end,
      reviewed_at = now(), reviewed_by = auth.uid(), resolution = p_action
  where id = p_report_id;
end;
$$;
revoke all on function public.resolve_moderation_report(uuid, text) from public, anon, authenticated;
grant execute on function public.resolve_moderation_report(uuid, text) to authenticated;

commit;
