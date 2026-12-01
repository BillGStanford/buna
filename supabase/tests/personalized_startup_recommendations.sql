-- Regression coverage for 0069_personalized_startup_recommendations.sql.
begin;
do $$
declare
  v_oid oid := to_regprocedure('public.get_personalized_startups(integer)');
  v_security_definer boolean;
begin
  if v_oid is null then raise exception 'personalized startup recommendation function is missing'; end if;
  select prosecdef into v_security_definer from pg_proc where oid = v_oid;
  if v_security_definer then raise exception 'recommendation function must run with caller privileges'; end if;
  if not has_function_privilege('authenticated', v_oid, 'EXECUTE') then
    raise exception 'authenticated users must be able to request their own recommendations';
  end if;
  if has_function_privilege('anon', v_oid, 'EXECUTE') then
    raise exception 'anonymous users must not execute personalized recommendations';
  end if;
  if to_regprocedure('public.get_personalized_founders(integer)') is null then
    raise exception 'personalized founder recommendation function is missing';
  end if;
  if has_function_privilege('anon', 'public.get_personalized_founders(integer)', 'EXECUTE') then
    raise exception 'anonymous users must not execute personalized founder recommendations';
  end if;
end $$;
rollback;
