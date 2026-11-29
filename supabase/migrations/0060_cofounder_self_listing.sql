-- regression-test: supabase/tests/cofounder_directory.sql
-- Allow members to see their own off-state row and make opt-in immediately effective.
drop trigger if exists cofounder_profile_review_guard on public.cofounder_profiles;
drop function if exists public.guard_cofounder_profile_review() cascade;
drop policy if exists cofounder_profiles_owner_read on public.cofounder_profiles;
create policy cofounder_profiles_owner_read on public.cofounder_profiles
for select to authenticated using (user_id=auth.uid());
