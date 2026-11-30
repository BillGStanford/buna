-- Regression coverage for migration 0063.
\set ON_ERROR_STOP on
begin;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'public_profiles'
      and column_name = 'account_type'
  ) then
    raise exception 'public_profiles.account_type is missing';
  end if;

  if exists (
    select 1 from public.public_profiles
    where account_type is not null
      and account_type not in ('founder_business', 'investor')
  ) then
    raise exception 'public_profiles exposes an unsupported account type';
  end if;
end
$$;

  if exists (select 1 from public.public_profiles where account_type is null) then
    raise exception 'public_profiles must always expose a resolved account mode';
  end if;
rollback;
