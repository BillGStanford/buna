-- regression-test: supabase/tests/personalized_startup_recommendations.sql
-- Private, interest-based recommendations over public startup records.

create or replace function public.get_personalized_startups(p_limit integer default 24)
returns table (
  id uuid,
  slug text,
  name text,
  tagline text,
  logo_url text,
  country text,
  city text,
  stage text,
  verification_status text,
  is_featured boolean,
  is_demo boolean,
  published_at timestamptz,
  updated_at timestamptz,
  category_slug text,
  category_name text,
  follower_count integer,
  match_reasons text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  with viewer as (
    select p.id, p.country, coalesce(p.interests, '{}'::text[]) as interests,
           coalesce(p.expertise, '{}'::text[]) as expertise
      from public.profiles p
     where p.id = auth.uid() and not p.is_suspended
  ), candidates as (
    select s.id, s.slug, s.name, s.tagline, s.logo_url, s.country, s.city, s.stage,
           s.verification_status, s.is_featured, s.is_demo, s.published_at, s.updated_at,
           c.slug as category_slug, c.name as category_name,
           (select count(*)::integer from public.follows follower where follower.target_type = 'startup' and follower.target_id = s.id) as follower_count,
           (
             case when c.slug = any(v.interests) then 6 else 0 end
             + case when coalesce(s.tags, '{}'::text[]) && v.interests then 4 else 0 end
             + case when coalesce(s.tags, '{}'::text[]) && v.expertise then 3 else 0 end
             + case when s.country = v.country and v.country is not null then 1 else 0 end
           ) as match_score,
           array_remove(array[
             case when c.slug = any(v.interests) then 'Matches an industry you follow' end,
             case when coalesce(s.tags, '{}'::text[]) && v.interests then 'Matches your interests' end,
             case when coalesce(s.tags, '{}'::text[]) && v.expertise then 'Matches your expertise' end,
             case when s.country = v.country and v.country is not null then 'In your country' end
           ], null) as match_reasons
      from viewer v
      join public.startups s on s.status = 'published' and not s.is_demo
      left join public.categories c on c.id = s.category_id
     where not exists (
       select 1 from public.follows f
        where f.follower_id = v.id and f.target_type = 'startup' and f.target_id = s.id
     )
       and not exists (
         select 1 from public.startup_members sm
          where sm.user_id = v.id and sm.startup_id = s.id
       )
  )
  select c.id, c.slug, c.name, c.tagline, c.logo_url, c.country, c.city, c.stage,
         c.verification_status, c.is_featured, c.is_demo, c.published_at, c.updated_at,
         c.category_slug, c.category_name, c.follower_count, c.match_reasons
    from candidates c
   order by c.match_score desc, c.published_at desc nulls last, c.id
   limit least(greatest(coalesce(p_limit, 24), 1), 48);
$$;

revoke all on function public.get_personalized_startups(integer) from public, anon;
grant execute on function public.get_personalized_startups(integer) to authenticated;


create or replace function public.get_personalized_founders(p_limit integer default 12)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  headline text,
  professional_role text,
  country text,
  expertise text[],
  interests text[],
  open_to text[],
  match_reasons text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  with viewer as (
    select p.id, p.country, coalesce(p.interests, '{}'::text[]) as interests,
           coalesce(p.expertise, '{}'::text[]) as expertise
      from public.profiles p
     where p.id = auth.uid() and not p.is_suspended
  ), candidates as (
    select pp.id, pp.username, pp.display_name, pp.avatar_url, pp.headline,
           pp.professional_role, pp.country, pp.expertise, pp.interests, pp.open_to,
           (
             case when coalesce(pp.interests, '{}'::text[]) && v.interests then 5 else 0 end
             + case when coalesce(pp.expertise, '{}'::text[]) && v.expertise then 4 else 0 end
             + case when pp.country = v.country and v.country is not null then 1 else 0 end
           ) as match_score,
           array_remove(array[
             case when coalesce(pp.interests, '{}'::text[]) && v.interests then 'Shares your interests' end,
             case when coalesce(pp.expertise, '{}'::text[]) && v.expertise then 'Related expertise' end,
             case when pp.country = v.country and v.country is not null then 'In your country' end
           ], null) as match_reasons
      from viewer v
      join public.public_profiles pp on pp.id <> v.id
     where pp.is_public_profile and pp.is_discoverable_founder
       and cardinality(coalesce(pp.open_to, '{}'::text[])) > 0
       and not exists (
         select 1 from public.follows f
          where f.follower_id = v.id and f.target_type = 'user' and f.target_id = pp.id
       )
  )
  select c.id, c.username, c.display_name, c.avatar_url, c.headline,
         c.professional_role, c.country, c.expertise, c.interests, c.open_to, c.match_reasons
    from candidates c
   order by c.match_score desc, c.display_name, c.id
   limit least(greatest(coalesce(p_limit, 12), 1), 24);
$$;

revoke all on function public.get_personalized_founders(integer) from public, anon;
grant execute on function public.get_personalized_founders(integer) to authenticated;
