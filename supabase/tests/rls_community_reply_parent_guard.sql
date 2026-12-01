-- Regression coverage for migration 0067_community_reply_parent_rls_guard.sql.
begin;

do $$
declare
  v_definition text;
  v_policy text;
begin
  if to_regprocedure('public.community_parent_reply_exists(uuid,uuid)') is null then
    raise exception 'Parent reply predicate is missing';
  end if;
  select pg_get_functiondef('public.community_parent_reply_exists(uuid,uuid)'::regprocedure) into v_definition;
  if position('SECURITY DEFINER' in upper(v_definition)) = 0
     or position('public.community_replies' in v_definition) = 0
     or position('p.status = ''published''' in v_definition) = 0 then
    raise exception 'Parent reply predicate must securely check only published replies';
  end if;
  select with_check into v_policy from pg_policies
   where schemaname = 'public' and tablename = 'community_replies' and policyname = 'community_replies_member_insert';
  if v_policy is null or position('community_parent_reply_exists' in v_policy) = 0 then
    raise exception 'Reply insert policy does not use the non-recursive parent predicate';
  end if;
  if position('select' in lower(v_policy)) > 0 and position('community_replies' in lower(v_policy)) > 0 then
    raise exception 'Reply insert policy still queries community_replies directly';
  end if;
end $$;

rollback;
