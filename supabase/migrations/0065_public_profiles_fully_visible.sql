-- regression-test: supabase/tests/public_profile_everything_public.sql
-- A profile marked public is fully visible to anonymous and authenticated visitors.
-- Private profiles remain private. Blocks and suspended-account exclusions remain enforced.

create or replace view public.public_profiles as
select
  p.id, p.username, p.display_name, p.avatar_url,
  case when p.is_public_profile then p.headline end as headline,
  case when p.is_public_profile then p.bio end as bio,
  case when p.is_public_profile and p.show_location then p.country end as country,
  case when p.is_public_profile and p.show_location then p.city end as city,
  case when p.is_public_profile then p.website_url end as website_url,
  case when p.is_public_profile then p.expertise else '{}'::text[] end as expertise,
  case when p.is_public_profile then p.interests else '{}'::text[] end as interests,
  (p.is_public_profile and p.is_discoverable_founder) as is_discoverable_founder,
  p.is_public_profile,
  case when p.is_public_profile then p.open_to else '{}'::text[] end as open_to,
  (p.is_public_profile) as show_network,
  case when p.is_public_profile then p.professional_role end as professional_role,
  case when p.is_public_profile then p.founder_status end as founder_status,
  case when p.is_public_profile then p.contact_email end as contact_email,
  case when p.is_public_profile then p.primary_contact_method else 'none' end as primary_contact_method,
  coalesce(
    p.account_type,
    case when lower(btrim(coalesce(p.professional_role, ''))) = 'investor'
      or exists (
        select 1 from public.investor_memberships m
        where m.user_id = p.id and m.status = 'active'
      )
    then 'investor' else 'founder_business' end
  ) as account_type
from public.profiles p
where not p.is_suspended
  and (
    auth.uid() is null
    or p.id = auth.uid()
    or not exists (
      select 1 from public.user_blocks b
       where (b.blocker_id = p.id and b.blocked_id = auth.uid())
          or (b.blocker_id = auth.uid() and b.blocked_id = p.id)
    )
  );

grant select on public.public_profiles to anon, authenticated;

-- A public profile's network is public regardless of the legacy show_network preference.
create or replace function public.get_public_profile_network(p_user uuid, p_kind text)
returns table (id uuid, username text, display_name text, avatar_url text, headline text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_kind not in ('followers', 'following') then
    raise exception 'invalid_network_kind' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.profiles p
     where p.id = p_user and not p.is_suspended
       and (p.is_public_profile or p.id = auth.uid())
  ) then return; end if;
  if auth.uid() is not null and exists (
    select 1 from public.user_blocks b
     where (b.blocker_id = p_user and b.blocked_id = auth.uid())
        or (b.blocker_id = auth.uid() and b.blocked_id = p_user)
  ) then return; end if;

  return query
  select pp.id, pp.username::text, pp.display_name, pp.avatar_url, pp.headline
    from public.follows f
    join public.public_profiles pp
      on pp.id = case when p_kind = 'followers' then f.follower_id else f.target_id end
   where f.target_type = 'user'
     and (case when p_kind = 'followers' then f.target_id = p_user else f.follower_id = p_user end)
   order by f.created_at desc, pp.username
   limit 100;
end
$$;

create or replace function public.get_public_profile_network_count(p_user uuid, p_kind text)
returns bigint
language plpgsql stable security definer set search_path = '' as $$
declare v_count bigint;
begin
  if p_kind not in ('followers', 'following') then
    raise exception 'invalid_network_kind' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.profiles p
     where p.id = p_user and not p.is_suspended
       and (p.is_public_profile or p.id = auth.uid())
  ) then return 0; end if;
  if auth.uid() is not null and exists (
    select 1 from public.user_blocks b
     where (b.blocker_id = p_user and b.blocked_id = auth.uid())
        or (b.blocker_id = auth.uid() and b.blocked_id = p_user)
  ) then return 0; end if;
  select count(*) into v_count from public.follows f
   where f.target_type = 'user'
     and (case when p_kind = 'followers' then f.target_id = p_user else f.follower_id = p_user end);
  return coalesce(v_count, 0);
end
$$;

revoke all on function public.get_public_profile_network(uuid, text) from public;
revoke all on function public.get_public_profile_network_count(uuid, text) from public;
grant execute on function public.get_public_profile_network(uuid, text) to anon, authenticated;
grant execute on function public.get_public_profile_network_count(uuid, text) to anon, authenticated;
