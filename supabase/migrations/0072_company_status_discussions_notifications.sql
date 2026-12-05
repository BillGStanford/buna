-- regression-test: supabase/tests/company_discussions_notifications.sql
-- Buna 0072 — company operating status, company discussions, mention and followed-company notifications.

alter table public.startups add column operating_status text
  constraint startups_operating_status_chk check (operating_status is null or operating_status in ('operating','pre_launch','acquired','inactive','closed'));
grant select (operating_status), update (operating_status) on public.startups to authenticated;
grant select (operating_status) on public.startups to anon;

alter table public.community_threads add column startup_id uuid references public.startups(id) on delete set null;
create index community_threads_startup_idx on public.community_threads(startup_id, created_at desc) where status = 'published';
grant insert (startup_id) on public.community_threads to authenticated;

-- @username mentions in discussions and replies (at most five per post).
create function public.community_mention_notifications() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_actor text; v_thread uuid; v_url text; r record;
begin
  select coalesce(nullif(display_name, ''), '@' || username) into v_actor from public.profiles where id = new.author_id;
  if tg_table_name = 'community_replies' then
    v_thread := new.thread_id; v_url := '/community/' || v_thread::text || '#reply-' || new.id::text;
  else
    v_thread := new.id; v_url := '/community/' || v_thread::text;
  end if;
  for r in
    select p.id from public.profiles p
    where p.id <> new.author_id and p.username::text in (
      select distinct lower(m[1]) from regexp_matches(new.body, '(?:^|[^A-Za-z0-9_.@-])@([A-Za-z0-9][A-Za-z0-9_-]{2,29})', 'g') as m limit 5)
  loop
    perform public.create_notification(r.id, 'reply', coalesce(v_actor, 'A member') || ' mentioned you', left(new.body, 140), v_url,
      'mention:' || new.id::text || ':' || r.id::text, 'replies');
  end loop;
  return new;
end $$;
revoke all on function public.community_mention_notifications() from public, anon, authenticated;
create trigger community_threads_mentions after insert on public.community_threads for each row execute function public.community_mention_notifications();
create trigger community_replies_mentions after insert on public.community_replies for each row execute function public.community_mention_notifications();

-- Followers of a company hear about new launches and announcements (in-app only).
create function public.followed_startup_notifications() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.startups%rowtype; v_title text; v_url text; r record;
begin
  select * into s from public.startups where id = new.startup_id and status = 'published';
  if not found then return new; end if;
  if tg_table_name = 'launches' then
    if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then return new; end if;
    v_title := s.name || ' launched ' || new.name; v_url := '/launches/' || new.slug;
  else
    if new.published_at > now() then return new; end if;
    v_title := s.name || ' shared an update: ' || left(new.title, 80); v_url := '/startups/' || s.slug;
  end if;
  for r in select follower_id from public.follows where target_type = 'startup' and target_id = s.id loop
    perform public.create_notification(r.follower_id, 'work', v_title, null, v_url,
      'followed-startup:' || new.id::text || ':' || r.follower_id::text);
  end loop;
  return new;
end $$;
revoke all on function public.followed_startup_notifications() from public, anon, authenticated;
create trigger launches_notify_followers after insert or update of status on public.launches
  for each row when (new.startup_id is not null) execute function public.followed_startup_notifications();
create trigger announcements_notify_followers after insert on public.startup_announcements
  for each row execute function public.followed_startup_notifications();
