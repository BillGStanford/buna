-- Regression coverage for migration 0072.
begin;
do $$
declare v_a uuid; v_b uuid; v_name text; v_thread uuid;
begin
  if (select count(*) from pg_trigger where tgname in ('community_threads_mentions','community_replies_mentions','launches_notify_followers','announcements_notify_followers')) <> 4 then
    raise exception 'notification triggers are missing';
  end if;
  if has_function_privilege('authenticated', 'public.followed_startup_notifications()', 'execute') then
    raise exception 'notification function must not be callable';
  end if;
  begin
    update public.startups set operating_status = 'bogus' where true;
    if found then raise exception 'operating_status accepts unknown values'; end if;
  exception when check_violation then null;
  end;
  select id into v_a from public.profiles order by id limit 1;
  select id, username into v_b, v_name from public.profiles where id <> v_a order by id limit 1;
  if v_b is not null then
    insert into public.community_threads (author_id, category, title, body)
      values (v_a, 'feedback', 'Mention regression thread', 'Please take a look @' || v_name || ' when you can.') returning id into v_thread;
    if not exists (select 1 from public.notifications where user_id = v_b and dedupe_key = 'mention:' || v_thread || ':' || v_b) then
      raise exception 'mention did not notify';
    end if;
  end if;
end $$;
rollback;
