-- Regression coverage for migration 0066_public_startup_discovery.sql.
begin;

do $$
declare
  v_definition text;
  v_signature regprocedure := 'public.discover_public_startups(text,text,text,text,text,text,text,text,text,text,text,text)'::regprocedure;
  v_startup uuid;
  v_draft uuid;
  v_activity_at timestamptz;
  v_followers bigint;
  v_views bigint;
  v_trending numeric;
  v_rising numeric;
  v_public_at timestamptz := now() - interval '2 days';
begin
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

  -- Runtime exercise: validate the SQL body, feed ordering inputs, filters and public-only activity.
  insert into public.startups (
    name, slug, logo_url, country, category_id, status, published_at,
    fundraising_status, funding_round, business_model, target_geographies, verification_status
  ) values (
    'Discovery Test Company', 'discovery-test-company', 'https://example.test/discovery.png', 'ET',
    (select id from public.categories where slug = 'fintech'), 'published', now() - interval '10 days',
    'raising', 'seed', 'SaaS', array['East Africa'], 'unverified'
  ) returning id into v_startup;

  insert into public.startups (name, slug, logo_url, status)
  values ('Discovery Draft Company', 'discovery-draft-company', 'https://example.test/draft.png', 'draft')
  returning id into v_draft;

  insert into public.startup_announcements (startup_id, title, body, is_public, published_at)
  values
    (v_startup, 'Public company update', 'A public update for discovery.', true, v_public_at),
    (v_startup, 'Private company update', 'This must not affect public discovery.', false, now());

  insert into public.startup_changelog (startup_id, title, body, released_on, is_public)
  values
    (v_startup, 'Public release', 'A public product release.', current_date - 3, true),
    (v_startup, 'Private release', 'A private product release.', current_date, false);

  insert into public.startup_milestones (startup_id, title, description, completed_at, is_public)
  values
    (v_startup, 'Public milestone', 'A public milestone.', now() - interval '4 days', true),
    (v_startup, 'Private milestone', 'A private milestone.', now(), false);

  insert into public.startup_analytics_events (startup_id, event_type, visitor_id, session_id, occurred_at)
  values
    (v_startup, 'page_view', gen_random_uuid(), gen_random_uuid(), now() - interval '1 day'),
    (v_startup, 'page_view', gen_random_uuid(), gen_random_uuid(), now() - interval '9 days');

  insert into public.follows (follower_id, target_type, target_id)
  values ('00000000-0000-0000-0000-0000000000d1', 'startup', v_startup);

  select d.activity_at, d.follower_count, d.views_7d, d.trend_score, d.rising_score
    into v_activity_at, v_followers, v_views, v_trending, v_rising
    from public.discover_public_startups('popular') d where d.id = v_startup;

  if v_activity_at is distinct from v_public_at then
    raise exception 'Private announcements, changelog entries or milestones affected the public activity timestamp';
  end if;
  if v_followers <> 1 then raise exception 'Most Followed did not count the public follower'; end if;
  if v_views <> 1 or v_trending <= 0 or v_rising <= 0 then
    raise exception 'Trending or Rising scores did not use recent engagement';
  end if;
  if not exists (select 1 from public.discover_public_startups('discover', 'Discovery Test Company') d where d.id = v_startup) then
    raise exception 'Full-text/exact-name search did not return the matching startup';
  end if;
  if not exists (
    select 1 from public.discover_public_startups(
      'discover', '', 'ET', '', 'fintech', '', 'raising', 'seed', 'SaaS', 'East Africa', 'unverified', 'newest'
    ) d where d.id = v_startup
  ) then raise exception 'Schema-backed company filters did not combine correctly'; end if;
  if not exists (select 1 from public.discover_public_startups('fundraising') d where d.id = v_startup) then
    raise exception 'Fundraising feed omitted a currently raising company';
  end if;
  if exists (
    select 1 from public.discover_public_startups('discover') d
    join public.startups s on s.id = d.id where s.status <> 'published'
  ) then raise exception 'A draft or unpublished company leaked into public discovery'; end if;
  if exists (select 1 from public.discover_public_startups('discover') d where d.id = v_draft) then
    raise exception 'Draft company was returned by discovery';
  end if;
end $$;

rollback;
