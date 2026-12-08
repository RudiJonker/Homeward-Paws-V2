begin;

alter table public.moderation_reports
  add column reversed_at timestamptz,
  add column reversed_by uuid;

-- One current report per active post hide or account restriction.
create function public.list_active_moderation_actions()
returns setof public.moderation_reports
language sql stable security definer set search_path = ''
as $$
  select report.*
  from public.moderation_hidden_content as hidden
  cross join lateral (
    select r.* from public.moderation_reports as r
    where r.resolution = 'hide' and r.reversed_at is null
      and r.source_type = hidden.source_type and r.source_id = hidden.source_id
    order by r.reviewed_at desc, r.id desc limit 1
  ) as report
  where public.is_app_admin()
  union all
  select report.*
  from public.moderation_restrictions as restriction
  cross join lateral (
    select r.* from public.moderation_reports as r
    where r.resolution = 'restrict' and r.reversed_at is null
      and r.reported_user_id = restriction.user_id
    order by r.reviewed_at desc, r.id desc limit 1
  ) as report
  where public.is_app_admin();
$$;

create function public.reverse_moderation_action(p_report_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_report public.moderation_reports%rowtype;
begin
  if not public.is_app_admin() then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;

  select * into v_report from public.list_active_moderation_actions()
  where id = p_report_id;
  if not found then
    raise exception 'This action is no longer current. Refresh and try again.';
  end if;

  if v_report.resolution = 'hide' then
    delete from public.moderation_hidden_content
    where source_type = v_report.source_type and source_id = v_report.source_id;
  else
    delete from public.moderation_restrictions where user_id = v_report.reported_user_id;
  end if;

  if not found then
    raise exception 'This action has already been reversed.';
  end if;

  update public.moderation_reports
  set reversed_at = now(), reversed_by = auth.uid()
  where reversed_at is null and resolution = v_report.resolution
    and ((resolution = 'hide' and source_type = v_report.source_type and source_id = v_report.source_id)
      or (resolution = 'restrict' and reported_user_id = v_report.reported_user_id));
end;
$$;

revoke all on function public.list_active_moderation_actions() from public, anon, authenticated;
revoke all on function public.reverse_moderation_action(uuid) from public, anon, authenticated;
grant execute on function public.list_active_moderation_actions() to authenticated;
grant execute on function public.reverse_moderation_action(uuid) to authenticated;

commit;
