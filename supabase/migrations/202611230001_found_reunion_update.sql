begin;

alter table public.found_reports
  add column reunion_story text not null default ''
    check (char_length(reunion_story) <= 1000);

commit;
