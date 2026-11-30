begin;

create function public.get_admin_statistics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'signed_up', (select count(*) from auth.users where is_anonymous is not true),
      'missing', missing.active,
      'found', found.active,
      'sighted', (select count(*) from public.sighted_reports where status = 'sighted'),
      'reunited', missing.reunited + found.reunited
    )
    from (
      select count(*) filter (where status = 'missing') as active,
             count(*) filter (where status = 'reunited') as reunited
      from public.missing_alerts
    ) as missing
    cross join (
      select count(*) filter (where status = 'found') as active,
             count(*) filter (where status = 'reunited') as reunited
      from public.found_reports
    ) as found
  );
end;
$$;

revoke all on function public.get_admin_statistics() from public, anon, authenticated;
grant execute on function public.get_admin_statistics() to authenticated;

commit;
