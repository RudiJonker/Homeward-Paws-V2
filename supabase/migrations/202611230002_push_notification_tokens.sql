create table public.push_notification_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null check (platform in ('android','ios')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.push_notification_tokens enable row level security;

create or replace function public.register_push_notification_token(token text, device_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if token is null or btrim(token) = '' then
    raise exception 'A push token is required';
  end if;
  if device_platform not in ('android','ios') then
    raise exception 'Unsupported device platform';
  end if;

  insert into public.push_notification_tokens (user_id, expo_push_token, platform)
  values (auth.uid(), btrim(token), device_platform)
  on conflict (expo_push_token) do update
  set user_id = excluded.user_id,
      platform = excluded.platform,
      updated_at = now();
end;
$$;

create or replace function public.unregister_push_notification_token(token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_notification_tokens
  where user_id = auth.uid()
    and expo_push_token = btrim(token);
$$;

revoke all on public.push_notification_tokens from anon, authenticated;
revoke all on function public.register_push_notification_token(text, text) from public;
revoke all on function public.unregister_push_notification_token(text) from public;
grant execute on function public.register_push_notification_token(text, text) to authenticated;
grant execute on function public.unregister_push_notification_token(text) to authenticated;
