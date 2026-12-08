-- regression-test: supabase/tests/launch_leaderboard_results.sql
-- Buna 0073 — leaderboard rankings and permanent results.
-- * Competition length is fixed at exactly 24 hours.
-- * Launches with the same vote count share a position (1, 1, 3 …) — plain RANK(), no tie-breaker.
-- * A launch's final result (rank, votes, day, medal) is derived from votes that are locked once its
--   24 hours end, so results are permanent without extra stored state. Comments stay open (0052).

update public.launch_platform_config set competition_duration_hours = 24 where id = true;
do $$
declare c text;
begin
  for c in select conname from pg_constraint
    where conrelid = 'public.launch_platform_config'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%competition_duration_hours%'
  loop
    execute format('alter table public.launch_platform_config drop constraint %I', c);
  end loop;
end $$;
alter table public.launch_platform_config
  add constraint launch_platform_config_duration_24h check (competition_duration_hours = 24);

create function public.launch_leaderboard(
  p_period text, p_anchor date, p_category uuid default null, p_limit int default 100
) returns table (launch_id uuid, rank bigint, vote_count int, competition_day date, ended boolean, period_closed boolean)
language sql stable security definer set search_path = '' as $$
  with bounds as (
    select
      case p_period when 'weekly' then date_trunc('week', p_anchor)::date
                    when 'monthly' then date_trunc('month', p_anchor)::date
                    when 'yearly' then date_trunc('year', p_anchor)::date
                    else p_anchor end as lo,
      case p_period when 'weekly' then date_trunc('week', p_anchor)::date + 6
                    when 'monthly' then (date_trunc('month', p_anchor) + interval '1 month')::date - 1
                    when 'yearly' then (date_trunc('year', p_anchor) + interval '1 year')::date - 1
                    else p_anchor end as hi
  ), pool as (
    select l.id, l.vote_count, l.comment_count, l.competition_day, l.competition_ends_at, l.published_at
    from public.launches l, bounds b
    where l.status = 'published' and l.competition_day between b.lo and b.hi
      and (p_category is null or l.category_id = p_category)
  ), ranked as (
    select p.*, rank() over (order by p.vote_count desc) as rnk from pool p
  )
  select r.id, r.rnk, r.vote_count, r.competition_day,
         r.competition_ends_at <= now(),
         not exists (select 1 from pool q where q.competition_ends_at > now())
  from ranked r
  order by r.rnk, r.comment_count desc, r.published_at, r.id
  limit least(greatest(p_limit, 1), 1000)
$$;
revoke all on function public.launch_leaderboard(text, date, uuid, int) from public;
grant execute on function public.launch_leaderboard(text, date, uuid, int) to anon, authenticated, service_role;

-- Result of one launch within its own competition day. `final` is true once every launch of that
-- day has finished, which is when medals (rank 1–3) become permanent.
create function public.launch_result(p_launch_id uuid)
returns table (rank bigint, vote_count int, competition_day date, total bigint, final boolean)
language sql stable security definer set search_path = '' as $$
  with me as (
    select l.competition_day as d from public.launches l
    where l.id = p_launch_id and l.status = 'published' and l.competition_day is not null
  ), board as (
    select b.* from me, public.launch_leaderboard('daily', me.d, null, 1000) b
  )
  select x.rank, x.vote_count, x.competition_day, (select count(*) from board), x.ended and x.period_closed
  from board x where x.launch_id = p_launch_id
$$;
revoke all on function public.launch_result(uuid) from public;
grant execute on function public.launch_result(uuid) to anon, authenticated, service_role;
