begin;

grant select (id, name, business, website) on table public.sponsors to anon, authenticated;

create policy sponsors_public_read on public.sponsors
  for select to anon, authenticated
  using (true);

notify pgrst, 'reload schema';

commit;
