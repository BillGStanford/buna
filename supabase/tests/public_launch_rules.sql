-- Regression coverage for migration 0071_public_launch_rules.sql.
begin;

do $$
begin
  if not has_function_privilege('anon', 'public.launch_rules()', 'execute') then
    raise exception 'launch_rules must be readable by visitors';
  end if;
  if has_table_privilege('anon', 'public.launch_platform_config', 'select') then
    raise exception 'launch settings table must not be readable by visitors';
  end if;
  if (select count(*) from public.launch_rules()) <> 1 then
    raise exception 'launch_rules must return exactly one row';
  end if;
end $$;

rollback;
