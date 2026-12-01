-- Regression coverage for migration 0066_public_startup_discovery.sql.
begin;

do $$
declare
  v_definition text;
  v_signature regprocedure := 'public.discover_public_startups(text,text,text,text,text,text,text,text,text,text,text,text)'::regprocedure;
begin
  if v_signature is null then
    raise exception 'Public startup discovery RPC is missing';
  end if;
  select pg_get_functiondef(v_signature) into v_definition;
  if position('s.status = ''published''' in v_definition) = 0 then
    raise exception 'Discovery RPC does not explicitly restrict results to published startups';
  end if;
  if position('startup_announcements' in v_definition) = 0
     or position('startup_changelog' in v_definition) = 0
     or position('startup_milestones' in v_definition) = 0
     or position('is_public' in v_definition) = 0 then
    raise exception 'Discovery ranking is missing or ignores public activity visibility';
  end if;
  if position('websearch_to_tsquery' in v_definition) = 0 or position('ts_rank_cd' in v_definition) = 0 then
    raise exception 'Search relevance ranking is missing';
  end if;
  if not has_function_privilege('anon', v_signature, 'EXECUTE')
     or not has_function_privilege('authenticated', v_signature, 'EXECUTE') then
    raise exception 'Public visitors cannot execute the discovery RPC';
  end if;
  if exists (
    select 1 from aclexplode(coalesce((select proacl from pg_proc where oid = v_signature), acldefault('f', (select proowner from pg_proc where oid = v_signature))))
     where grantee = 0 and privilege_type = 'EXECUTE'
  ) then
    raise exception 'Discovery RPC is executable by PUBLIC';
  end if;
end $$;

rollback;
