-- Regression coverage for the self-service Co-Founder directory.
begin;

do $test$
begin
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='cofounder_profiles' and c.relrowsecurity
  ) then raise exception 'cofounder_profiles must keep row-level security enabled'; end if;

  if not has_table_privilege('anon','public.cofounder_profiles','SELECT') then
    raise exception 'anonymous visitors need safe read access so the page can show the sign-up tease';
  end if;
  if not has_table_privilege('authenticated','public.cofounder_profiles','INSERT') or
     not has_table_privilege('authenticated','public.cofounder_profiles','UPDATE') then
    raise exception 'authenticated members need insert/update privileges for self-service listing';
  end if;

  if not exists (select 1 from pg_policies where schemaname='public' and tablename='cofounder_profiles' and policyname='cofounder_profiles_directory_read'
    and 'authenticated' = any(roles) and not ('anon' = any(roles))) then
    raise exception 'directory rows must be readable only to authenticated opted-in members';
  end if;
  if to_regprocedure('public.can_browse_cofounder_directory(uuid)') is null then
    raise exception 'opt-in member access predicate is missing';
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='cofounder_profiles' and policyname='cofounder_profiles_owner_read') then
    raise exception 'members must be able to read their own off-state listing';
  end if;
  if not exists (select 1 from pg_trigger where tgname='cofounder_directory_profile_sync' and not tgisinternal) then
    raise exception 'profile edits must sync to active co-founder listings';
  end if;

  if to_regclass('public.cofounder_connections') is not null or
     to_regclass('public.cofounder_messages') is not null or
     to_regclass('public.cofounder_opportunities') is not null then
    raise exception 'legacy connection, messaging, and opportunity workflows must be removed';
  end if;
end
$test$;

rollback;
