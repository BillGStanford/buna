-- Phase 12: co-founder directory is visible only to active, opted-in members.
\set ON_ERROR_STOP on
set search_path = "$user", public, extensions;

insert into auth.users (id,email,email_confirmed_at,raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000811','cofounder-a-phase12@test.dev',now(),'{"display_name":"Co-founder A"}'),
 ('00000000-0000-0000-0000-000000000812','cofounder-b-phase12@test.dev',now(),'{"display_name":"Co-founder B"}'),
 ('00000000-0000-0000-0000-000000000813','cofounder-pending-phase12@test.dev',now(),'{"display_name":"Pending Co-founder"}');

insert into public.cofounder_profiles(user_id,headline,bio,opted_in,approval_status,is_paused)
values
 ('00000000-0000-0000-0000-000000000811','Founder A seeking product partner','A sufficiently long biography describing the founder and their company building experience.',true,'approved',false),
 ('00000000-0000-0000-0000-000000000812','Founder B seeking engineering partner','A sufficiently long biography describing the founder and their company building experience.',true,'approved',false),
 ('00000000-0000-0000-0000-000000000813','Pending founder profile','A sufficiently long biography describing the founder and their company building experience.',true,'pending',false);

set role anon;
do $$ begin
  assert not exists(select 1 from public.cofounder_profiles where user_id='00000000-0000-0000-0000-000000000811'),
    'anonymous visitors see no member directory rows';
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000813',false);
do $$ begin
  assert not exists(select 1 from public.cofounder_profiles where user_id='00000000-0000-0000-0000-000000000811'),
    'unapproved members cannot discover approved profiles';
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000811',false);
do $$ begin
  assert exists(select 1 from public.cofounder_profiles where user_id='00000000-0000-0000-0000-000000000812'),
    'approved opted-in members can discover other approved members';
end $$;
update public.cofounder_profiles set opted_in=false where user_id='00000000-0000-0000-0000-000000000811';
do $$ begin
  assert not exists(select 1 from public.cofounder_profiles where user_id='00000000-0000-0000-0000-000000000812'),
    'members lose directory access when they opt out';
  assert exists(select 1 from public.cofounder_profiles where user_id='00000000-0000-0000-0000-000000000811'),
    'members retain access to their own off-state listing';
end $$;
reset role;

update public.cofounder_profiles set is_paused=true where user_id='00000000-0000-0000-0000-000000000812';
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000811',false);
update public.cofounder_profiles set opted_in=true where user_id='00000000-0000-0000-0000-000000000811';
do $$ begin
  assert not exists(select 1 from public.cofounder_profiles where user_id='00000000-0000-0000-0000-000000000812'),
    'paused profiles are excluded from discovery';
end $$;
reset role;

\echo 'Phase 12 co-founder directory membership tests passed'
