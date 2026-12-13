-- admin_member_directory(): admin-only member list for the private website dashboard.
-- Already run in the live database on 13 Dec 2026 (SQL Editor); this migration records it
-- so the repo matches the database. Refuses non-admins with 42501; anon has no execute.
begin;

create or replace function public.admin_member_directory()
returns table (
  first_name text,
  email text,
  created_at timestamptz,
  email_confirmed boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.app_admins where user_id = (select auth.uid())
  ) then
    raise exception 'admin role required' using errcode = '42501';
  end if;

  return query
    select
      coalesce(nullif(btrim(p.display_name), ''), '')::text,
      u.email::text,
      u.created_at,
      (u.email_confirmed_at is not null)
    from auth.users as u
    left join public.profiles as p on p.id = u.id
    order by u.created_at desc;
end;
$$;

revoke all on function public.admin_member_directory() from public, anon, authenticated;
grant execute on function public.admin_member_directory() to authenticated;

notify pgrst, 'reload schema';
commit;
