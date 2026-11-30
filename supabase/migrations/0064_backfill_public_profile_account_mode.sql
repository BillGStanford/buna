-- regression-test: supabase/tests/public_profile_account_mode.sql
-- Backfill the selected account pathway for legacy members and expose it publicly.
-- Legacy profiles with the old professional role "Investor" map to Investor;
-- all other legacy profiles use the founder/business pathway default.

update public.profiles
set account_type = case
  when lower(btrim(coalesce(professional_role, ''))) = 'investor'
    or exists (
      select 1 from public.investor_memberships m
      where m.user_id = profiles.id and m.status = 'active'
    )
  then 'investor'
  else 'founder_business'
end
where account_type is null;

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
  case when p.is_public_profile and p.is_discoverable_founder then p.open_to else '{}'::text[] end as open_to,
  (p.is_public_profile and p.show_network) as show_network,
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
