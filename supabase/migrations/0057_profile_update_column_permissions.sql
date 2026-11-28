-- regression-test: supabase/tests/profile_update_column_permissions.sql
-- Restore the scoped UPDATE privileges required by the current member profile editor.
-- RLS continues to restrict updates to the authenticated user's own active profile.

grant update (open_to, contact_email, primary_contact_method)
  on public.profiles to authenticated;
