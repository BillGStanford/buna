-- Regression test for migration 0074_site_translations.sql.
do $$
begin
  if to_regclass('public.site_translations') is null then
    raise exception 'site_translations table was not created';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.site_translations'::regclass) then
    raise exception 'site_translations must have row level security enabled';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'site_translations' and policyname = 'site_translations_staff_read') then
    raise exception 'staff read policy is required';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'site_translations' and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')) then
    raise exception 'site_translations must not be writable through row level security policies';
  end if;
  if has_table_privilege('anon', 'public.site_translations', 'select') then
    raise exception 'anonymous visitors must not read the translation table directly';
  end if;
  if has_table_privilege('authenticated', 'public.site_translations', 'insert')
     or has_table_privilege('authenticated', 'public.site_translations', 'update') then
    raise exception 'signed-in users must not write translations directly';
  end if;
end
$$;
