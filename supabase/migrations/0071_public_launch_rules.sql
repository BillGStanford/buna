-- regression-test: supabase/tests/public_launch_rules.sql
-- Buna 0071 — let founders see the launch rules (config table itself stays admin-only).
create function public.launch_rules()
returns table (publishing_mode text, competition_duration_hours int, schedule_min_lead_hours int)
language sql stable security definer set search_path = '' as $$
  select c.publishing_mode, c.competition_duration_hours, c.schedule_min_lead_hours
  from public.launch_platform_config c where c.id = true
$$;
revoke all on function public.launch_rules() from public;
grant execute on function public.launch_rules() to anon, authenticated, service_role;
