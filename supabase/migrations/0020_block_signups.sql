-- The tournament is over, so no new accounts. This refuses every insert into
-- auth.users, whichever sign-in provider it comes from. Signing in to an
-- existing account only updates its row, so current players aren't affected.
--
-- To reopen sign-ups: drop trigger block_signups on auth.users;
create or replace function public.block_signups()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Sign-ups are closed';
end;
$$;

revoke execute on function public.block_signups() from public, anon, authenticated;

drop trigger if exists block_signups on auth.users;
create trigger block_signups
before insert on auth.users
for each row execute function public.block_signups();
