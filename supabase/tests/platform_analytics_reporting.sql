-- Path-level platform analytics aggregation and access-control regression checks.
do $$
declare
  v uuid := gen_random_uuid();
  d date := (now() at time zone 'utc')::date;
  page_total bigint;
  page_unique bigint;
begin
  if not (select relrowsecurity from pg_class where oid='public.platform_analytics_daily_paths'::regclass)
     or not (select relrowsecurity from pg_class where oid='public.platform_analytics_daily_path_visitors'::regclass) then
    raise exception 'path analytics tables must have RLS enabled';
  end if;
  if has_table_privilege('anon','public.platform_analytics_daily_paths','select')
     or has_table_privilege('authenticated','public.platform_analytics_daily_paths','select')
     or has_table_privilege('anon','public.platform_analytics_daily_path_visitors','select')
     or has_table_privilege('authenticated','public.platform_analytics_daily_path_visitors','select') then
    raise exception 'path analytics tables must not be readable by anon/authenticated';
  end if;

  insert into public.platform_analytics_events(event_type,visitor_id,session_id,path,source,country_code,device_type)
  values('page_view',v,gen_random_uuid(),'/phase8-reporting-about','direct','ET','mobile');
  insert into public.platform_analytics_events(event_type,visitor_id,session_id,path,source,country_code,device_type)
  values('page_view',v,gen_random_uuid(),'/phase8-reporting-about','direct','ET','mobile');
  insert into public.platform_analytics_events(event_type,visitor_id,session_id,path,source,country_code,device_type)
  values('page_view',v,gen_random_uuid(),'/phase8-reporting-startups','direct','ET','mobile');

  select event_count,unique_visitors into page_total,page_unique
    from public.platform_analytics_daily_paths where day=d and path='/phase8-reporting-about';
  if coalesce(page_total,0)<>2 then raise exception 'expected 2 /about views, got %',page_total; end if;
  if coalesce(page_unique,0)<>1 then raise exception 'expected 1 unique /about visitor, got %',page_unique; end if;
  if not exists(select 1 from public.platform_analytics_daily_paths where day=d and path='/phase8-reporting-startups' and event_count=1 and unique_visitors=1) then
    raise exception 'expected one /startups view and visitor';
  end if;
end $$;
