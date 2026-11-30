begin;

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  business text check (char_length(btrim(business)) between 1 and 120),
  website text check (
    char_length(website) <= 2048 and
    website ~* '^https?://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$'
  ),
  created_at timestamptz not null default now()
);

alter table public.sponsors enable row level security;
revoke all on table public.sponsors from public, anon, authenticated;
grant insert (name, business, website) on table public.sponsors to authenticated;

create policy sponsors_admin_insert on public.sponsors
  for insert to authenticated
  with check ((select public.is_app_admin()));

commit;
