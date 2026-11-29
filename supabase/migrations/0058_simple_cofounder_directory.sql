-- regression-test: supabase/tests/cofounder_directory.sql
-- Simplify Co-Founder Discovery into a public, opt-in contact directory.
begin;

alter table public.cofounder_profiles
  add column if not exists display_name text,
  add column if not exists username text,
  add column if not exists avatar_url text,
  add column if not exists professional_role text,
  add column if not exists country text,
  add column if not exists city text,
  add column if not exists contact_email text,
  add column if not exists public_website_url text,
  add column if not exists public_social_links jsonb not null default '{}'::jsonb;

-- The directory no longer uses review, pauses, requests, matching, or opportunity workflows.
update public.cofounder_profiles set approval_status='approved', is_paused=false where opted_in;
drop policy if exists cofounder_profiles_read on public.cofounder_profiles;
create policy cofounder_profiles_directory_read on public.cofounder_profiles
for select to anon, authenticated
using (opted_in and approval_status='approved' and not is_paused
  and exists(select 1 from public.profiles p where p.id=user_id and not p.is_suspended));

grant select on public.cofounder_profiles to anon, authenticated;
drop table if exists public.cofounder_messages cascade;
drop table if exists public.cofounder_connections cascade;
drop table if exists public.cofounder_opportunities cascade;
drop table if exists public.cofounder_saved_profiles cascade;
drop table if exists public.cofounder_reports cascade;
drop table if exists public.cofounder_blocks cascade;
drop function if exists public.guard_cofounder_connection_transition() cascade;
drop function if exists public.is_approved_cofounder_member(uuid) cascade;

commit;
