-- regression-test: supabase/tests/platform_analytics_reporting.sql
-- Add path-level daily aggregates without exposing raw visitor records.
create table public.platform_analytics_daily_paths (
  day date not null,
  path text not null check (char_length(path) <= 180 and left(path, 1) = '/' and path !~ '[?#]'),
  event_count bigint not null default 0,
  unique_visitors bigint not null default 0,
  primary key (day, path)
);
create table public.platform_analytics_daily_path_visitors (
  day date not null,
  path text not null,
  visitor_id uuid not null,
  primary key (day, path, visitor_id)
);
create index platform_analytics_daily_paths_day_idx
  on public.platform_analytics_daily_paths(day desc, event_count desc);
alter table public.platform_analytics_daily_paths enable row level security;
alter table public.platform_analytics_daily_path_visitors enable row level security;
revoke all on public.platform_analytics_daily_paths, public.platform_analytics_daily_path_visitors from anon, authenticated;
grant select, insert, update, delete on public.platform_analytics_daily_paths, public.platform_analytics_daily_path_visitors to service_role;

create or replace function public.aggregate_platform_analytics_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (new.occurred_at at time zone 'utc')::date;
  inserted bigint := 0;
  inserted_path bigint := 0;
begin
  if new.visitor_id is not null then
    insert into public.platform_analytics_visitors
      values(new.visitor_id,new.occurred_at,new.occurred_at,new.source,new.campaign,new.referrer_domain,new.country_code)
    on conflict(visitor_id) do update
      set last_seen_at=greatest(public.platform_analytics_visitors.last_seen_at,excluded.last_seen_at);
    if new.event_type='page_view' then
      insert into public.platform_analytics_daily_visitors
        values(d,new.visitor_id,new.source,coalesce(new.campaign,''),new.country_code,new.device_type)
      on conflict(day,visitor_id) do nothing;
      get diagnostics inserted=row_count;

      insert into public.platform_analytics_daily_path_visitors(day,path,visitor_id)
        values(d,new.path,new.visitor_id)
      on conflict(day,path,visitor_id) do nothing;
      get diagnostics inserted_path=row_count;
    end if;
  end if;

  insert into public.platform_analytics_daily
    values(d,new.event_type,new.source,coalesce(new.campaign,''),new.country_code,new.device_type,1,inserted)
  on conflict(day,event_type,source,campaign,country_code,device_type) do update
    set event_count=public.platform_analytics_daily.event_count+1,
        unique_visitors=public.platform_analytics_daily.unique_visitors+excluded.unique_visitors;

  if new.event_type='page_view' then
    insert into public.platform_analytics_daily_paths(day,path,event_count,unique_visitors)
      values(d,new.path,1,inserted_path)
    on conflict(day,path) do update
      set event_count=public.platform_analytics_daily_paths.event_count+1,
          unique_visitors=public.platform_analytics_daily_paths.unique_visitors+excluded.unique_visitors;
  end if;
  return new;
end
$$;

create or replace function public.prune_platform_analytics_events()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare n bigint;
begin
  delete from public.platform_analytics_events
   where occurred_at < now()-interval '13 months';
  get diagnostics n=row_count;
  delete from public.platform_analytics_daily_visitors
   where day < (now()-interval '13 months')::date;
  delete from public.platform_analytics_daily_path_visitors
   where day < (now()-interval '13 months')::date;
  delete from public.platform_analytics_visitors
   where last_seen_at < now()-interval '13 months';
  return n;
end
$$;
