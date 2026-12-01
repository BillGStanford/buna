-- regression-test: supabase/tests/public_startup_discovery.sql
-- 0066: public startup discovery feeds, relevance ranking and activity-aware ordering.
-- Rankings use public company activity and aggregate public follower counts only.

create index if not exists startup_analytics_events_discovery_idx
  on public.startup_analytics_events (occurred_at desc, startup_id, event_type);
create index if not exists follows_startup_discovery_idx
  on public.follows (target_id, created_at desc)
  where target_type = 'startup';

create or replace function public.discover_public_startups(
  p_feed text default 'discover',
  p_query text default '',
  p_country text default '',
  p_city text default '',
  p_category_slug text default '',
  p_stage text default '',
  p_fundraising_status text default '',
  p_funding_round text default '',
  p_business_model text default '',
  p_target_geography text default '',
  p_verification_status text default '',
  p_sort text default 'newest'
)
returns table (
  id uuid, slug text, name text, tagline text, logo_url text, country text, city text,
  stage text, verification_status text, is_featured boolean, is_demo boolean,
  published_at timestamptz, updated_at timestamptz, category jsonb,
  follower_count bigint, views_7d bigint, activity_at timestamptz,
  trend_score numeric, rising_score numeric
)
language sql stable security definer set search_path = ''
as $$
  with params as (
    select
      case when p_feed in ('discover','trending','rising','popular','newest','updated','featured','fundraising') then p_feed else 'discover' end as feed,
      nullif(btrim(p_query), '') as query_text,
      nullif(upper(btrim(p_country)), '') as country_code,
      nullif(btrim(p_city), '') as city_name,
      nullif(lower(btrim(p_category_slug)), '') as category_slug,
      nullif(btrim(p_stage), '') as stage_name,
      nullif(btrim(p_fundraising_status), '') as fundraising_state,
      nullif(btrim(p_funding_round), '') as funding_round_name,
      nullif(btrim(p_business_model), '') as model_name,
      nullif(btrim(p_target_geography), '') as target_geo,
      nullif(btrim(p_verification_status), '') as verification_state,
      coalesce(p_sort, 'newest') as sort_name
  ),
  followers as (
    select f.target_id as startup_id, count(*)::bigint as follower_count
      from public.follows f where f.target_type = 'startup' group by f.target_id
  ),
  engagement as (
    select e.startup_id,
      count(distinct e.visitor_id) filter (where e.event_type = 'page_view' and e.occurred_at >= now() - interval '7 days')::bigint as views_7d,
      count(distinct (e.visitor_id, e.event_type)) filter (where e.occurred_at >= now() - interval '7 days')::bigint as events_7d,
      count(distinct (e.visitor_id, e.event_type)) filter (where e.occurred_at >= now() - interval '14 days' and e.occurred_at < now() - interval '7 days')::bigint as events_previous_7d
      from public.startup_analytics_events e
     where e.occurred_at >= now() - interval '14 days' group by e.startup_id
  ),
  public_activity as (
    select a.startup_id, a.published_at as happened_at from public.startup_announcements a
     where a.is_public and a.published_at is not null
    union all
    select c.startup_id, c.released_on::timestamptz from public.startup_changelog c where c.is_public
    union all
    select m.startup_id, coalesce(m.completed_at, m.updated_at, m.created_at)
      from public.startup_milestones m where m.is_public
  ),
  activity as (
    select a.startup_id, max(a.happened_at) as activity_at,
      count(*) filter (where a.happened_at >= now() - interval '7 days')::bigint as updates_7d
      from public_activity a group by a.startup_id
  ),
  scored as (
    select s.id, s.slug::text as slug, s.name, s.tagline, s.logo_url, s.country, s.city,
      s.stage::text as stage, s.verification_status::text as verification_status,
      s.is_featured, s.is_demo, s.published_at, s.updated_at,
      case when c.id is null then null else jsonb_build_object('slug', c.slug::text, 'name', c.name) end as category,
      coalesce(f.follower_count, 0)::bigint as follower_count,
      coalesce(e.views_7d, 0)::bigint as views_7d, a.activity_at,
      (coalesce(e.events_7d, 0) * 1.5 + coalesce(e.views_7d, 0) * 0.5
        + coalesce(a.updates_7d, 0) * 3 + coalesce(f.follower_count, 0) * 0.15)::numeric as trend_score,
      (coalesce(e.events_7d, 0) - coalesce(e.events_previous_7d, 0)
        + coalesce(a.updates_7d, 0) * 2 + coalesce(e.views_7d, 0) * 0.15)::numeric as rising_score,
      s.search, p.*
      from public.startups s cross join params p
      left join public.categories c on c.id = s.category_id
      left join followers f on f.startup_id = s.id
      left join engagement e on e.startup_id = s.id
      left join activity a on a.startup_id = s.id
     where s.status = 'published'
       and (p.country_code is null or s.country = p.country_code)
       and (p.city_name is null or s.city ilike '%' || p.city_name || '%')
       and (p.category_slug is null or c.slug::text = p.category_slug)
       and (p.stage_name is null or s.stage::text = p.stage_name)
       and (p.fundraising_state is null or s.fundraising_status = p.fundraising_state)
       and (p.funding_round_name is null or s.funding_round = p.funding_round_name)
       and (p.model_name is null or s.business_model ilike '%' || p.model_name || '%')
       and (p.target_geo is null or exists (
         select 1 from unnest(coalesce(s.target_geographies, '{}'::text[])) as geo where lower(geo) = lower(p.target_geo)
       ))
       and (p.verification_state is null or s.verification_status::text = p.verification_state)
       and (p.query_text is null or s.name ilike '%' || p.query_text || '%'
            or s.search @@ websearch_to_tsquery('english', p.query_text))
       and (p.feed <> 'fundraising' or s.fundraising_status in ('raising', 'open_to_conversations'))
  )
  select x.id, x.slug, x.name, x.tagline, x.logo_url, x.country, x.city, x.stage,
    x.verification_status, x.is_featured, x.is_demo, x.published_at, x.updated_at,
    x.category, x.follower_count, x.views_7d, x.activity_at, x.trend_score, x.rising_score
    from scored x
   order by
     case when x.query_text is not null and lower(x.name) = lower(x.query_text) then 0 else 1 end,
     case when x.query_text is not null then ts_rank_cd(x.search, websearch_to_tsquery('english', x.query_text)) end desc nulls last,
     case when x.sort_name = 'name' then x.name end asc nulls last,
     case when x.feed = 'featured' or (x.feed = 'discover' and x.is_featured) then x.is_featured end desc nulls last,
     case when x.feed = 'trending' then x.trend_score end desc nulls last,
     case when x.feed = 'rising' then x.rising_score end desc nulls last,
     case when x.feed = 'popular' then x.follower_count end desc nulls last,
     case when x.feed = 'updated' then x.activity_at end desc nulls last,
     case when x.feed = 'fundraising' then x.activity_at end desc nulls last,
     case when x.feed = 'newest' then x.published_at end desc nulls last,
     case when x.feed = 'discover' then x.trend_score end desc nulls last,
     x.published_at desc nulls last, x.id asc;
$$;

revoke all on function public.discover_public_startups(text,text,text,text,text,text,text,text,text,text,text,text) from public;
grant execute on function public.discover_public_startups(text,text,text,text,text,text,text,text,text,text,text,text) to anon, authenticated, service_role;
