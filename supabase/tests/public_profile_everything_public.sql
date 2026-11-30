-- Public profile visibility regression test for migration 0065.
\set ON_ERROR_STOP on
begin;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='public_profiles' and column_name='show_network'
  ) then
    raise exception 'public_profiles.show_network is missing';
  end if;
  if exists (
    select 1 from public.public_profiles
    where is_public_profile and not show_network
  ) then
    raise exception 'public profiles must expose their network';
  end if;
  if exists (
    select 1 from public.public_profiles
    where is_public_profile and open_to is null
  ) then
    raise exception 'public profiles must expose open_to';
  end if;
end
$$;

rollback;
