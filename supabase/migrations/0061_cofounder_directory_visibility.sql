-- regression-test: supabase/tests/cofounder_directory.sql
-- Evaluate account suspension safely in the public directory policy.
create or replace function public.is_active_cofounder_directory_member(p_user uuid)
returns boolean language sql stable security definer set search_path=''
as $$
  select exists(select 1 from public.profiles p where p.id=p_user and not p.is_suspended)
$$;
revoke all on function public.is_active_cofounder_directory_member(uuid) from public;
grant execute on function public.is_active_cofounder_directory_member(uuid) to anon, authenticated;
drop policy if exists cofounder_profiles_directory_read on public.cofounder_profiles;
create policy cofounder_profiles_directory_read on public.cofounder_profiles
for select to anon, authenticated
using (opted_in and approval_status='approved' and not is_paused
  and public.is_active_cofounder_directory_member(user_id));
