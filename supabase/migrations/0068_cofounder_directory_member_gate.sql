-- regression-test: supabase/tests/cofounder_directory.sql
-- Only active, opted-in members may browse other co-founder listings.

create or replace function public.can_browse_cofounder_directory(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles p
      join public.cofounder_profiles cp on cp.user_id = p.id
     where p.id = p_user
       and not p.is_suspended
       and cp.opted_in
       and cp.approval_status = 'approved'
       and not cp.is_paused
  );
$$;

revoke all on function public.can_browse_cofounder_directory(uuid) from public, anon;
grant execute on function public.can_browse_cofounder_directory(uuid) to authenticated;

drop policy if exists cofounder_profiles_directory_read on public.cofounder_profiles;
create policy cofounder_profiles_directory_read on public.cofounder_profiles
for select to authenticated
using (
  opted_in
  and approval_status = 'approved'
  and not is_paused
  and public.is_active_cofounder_directory_member(user_id)
  and public.can_browse_cofounder_directory(auth.uid())
);
