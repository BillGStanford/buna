-- regression-test: supabase/tests/cofounder_directory.sql
-- Keep the public directory card current when a listed member edits their Buna profile.
create or replace function public.sync_cofounder_directory_profile()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  update public.cofounder_profiles
  set display_name=new.display_name, username=new.username, avatar_url=new.avatar_url,
      headline=coalesce(nullif(new.headline,''), nullif(new.professional_role,''), 'Open to meeting a co-founder'),
      bio=coalesce(nullif(new.bio,''), 'I am a Buna member interested in meeting people to explore building a company together.'),
      professional_role=new.professional_role, country=new.country, city=new.city,
      contact_email=new.contact_email, public_website_url=new.website_url,
      public_social_links=coalesce(new.social_links,'{}'::jsonb),
      skills=coalesce(new.expertise,'{}'::text[]), role_seeking=coalesce(new.open_to,'{}'::text[]),
      updated_at=now()
  where user_id=new.id and opted_in;
  return new;
end;
$$;
drop trigger if exists cofounder_directory_profile_sync on public.profiles;
create trigger cofounder_directory_profile_sync
after update of display_name,username,avatar_url,headline,bio,professional_role,country,city,contact_email,website_url,social_links,expertise,open_to
on public.profiles for each row execute function public.sync_cofounder_directory_profile();
