-- Regression coverage for the member profile editor's column-level UPDATE grants.
begin;

do $test$
declare
  v_column text;
begin
  foreach v_column in array array[
    'display_name', 'username', 'headline', 'bio', 'country', 'city',
    'professional_role', 'founder_status', 'website_url', 'social_links',
    'contact_email', 'primary_contact_method', 'interests', 'expertise',
    'open_to', 'is_public_profile', 'show_location',
    'is_discoverable_founder', 'show_network', 'avatar_url'
  ] loop
    if not has_column_privilege('authenticated', 'public.profiles', v_column, 'UPDATE') then
      raise exception 'authenticated is missing UPDATE privilege on profiles.%', v_column;
    end if;
  end loop;
end
$test$;

rollback;
