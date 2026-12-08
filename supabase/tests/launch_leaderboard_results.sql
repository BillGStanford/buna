-- Ties share a position; medals become final only when the day is complete; duration is fixed at 24h.
\set ON_ERROR_STOP on
set search_path = "$user", public, extensions;

insert into auth.users (id,email,email_confirmed_at,raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000901','lb-maker@test.dev',now(),'{"display_name":"LB Maker"}');
insert into public.startups (id,slug,name,tagline,description,country,created_by,status)
values ('00000000-0000-0000-0000-000000000902','lb-test','LB Test','t','d','ET','00000000-0000-0000-0000-000000000901','published');

insert into public.launches (id,slug,startup_id,submitted_by,name,tagline,product_url,status,vote_count,competition_day,competition_started_at,competition_ends_at,published_at)
select ('00000000-0000-0000-0000-0000000009' || n)::uuid, 'lb-' || n, '00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000901',
       'LB ' || n, 'Leaderboard test launch', 'https://example.test', 'published', v, date '2020-01-02', timestamptz '2020-01-02 01:00+00', timestamptz '2020-01-03 01:00+00', timestamptz '2020-01-02 01:00+00'
from (values ('11',120),('12',120),('13',98),('14',50)) as t(n,v);

do $$
declare r record; ranks int[];
begin
  select array_agg(rank::int order by rank, launch_id) into ranks from public.launch_leaderboard('daily', date '2020-01-02');
  if ranks <> array[1,1,3,4] then raise exception 'ties must share a position (1,1,3,4), got %', ranks; end if;

  select * into r from public.launch_result('00000000-0000-0000-0000-000000000913');
  if r.rank <> 3 or r.vote_count <> 98 or r.total <> 4 or r.final is not true then raise exception 'unexpected result %', r; end if;

  -- weekly board covers the same launches
  if (select count(*) from public.launch_leaderboard('weekly', date '2020-01-02')) <> 4 then raise exception 'weekly board'; end if;

  -- a launch still live keeps the day open, so nothing is final yet
  update public.launches set competition_ends_at = now() + interval '1 hour' where id = '00000000-0000-0000-0000-000000000914';
  if (select final from public.launch_result('00000000-0000-0000-0000-000000000911')) is not false then
    raise exception 'day must not be final while a launch is live';
  end if;

  begin
    update public.launch_platform_config set competition_duration_hours = 48 where id = true;
    raise exception 'duration must be fixed at 24h';
  exception when check_violation then null; end;
end $$;
