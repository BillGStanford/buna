-- Buna 0062 — full community forum: nested replies, member editing/deletion, reports and locked threads.
-- regression-test: supabase/tests/rls_community_forum.sql

alter table public.community_threads
  add column if not exists is_locked boolean not null default false;
alter table public.community_replies
  add column if not exists parent_id uuid references public.community_replies(id) on delete cascade;

create index if not exists community_replies_parent_idx
  on public.community_replies(parent_id, created_at asc) where status = 'published';
create index if not exists community_threads_trending_idx
  on public.community_threads(created_at desc) where status = 'published';

-- Reports use the existing staff queue and its existing one-report-per-member protection.
alter table public.reports drop constraint if exists reports_target_type_chk;
alter table public.reports add constraint reports_target_type_chk
  check (target_type in ('startup', 'launch', 'comment', 'user', 'opportunity', 'investor', 'community_thread', 'community_reply'));

-- Members may edit/delete only their own content. Privileged columns remain unavailable.
grant update (category, title, body) on public.community_threads to authenticated;
grant delete on public.community_threads to authenticated;
grant update (body) on public.community_replies to authenticated;
grant delete on public.community_replies to authenticated;

create policy community_threads_author_update on public.community_threads for update to authenticated
  using (author_id = auth.uid() and status = 'published' and public.is_active_user())
  with check (author_id = auth.uid() and status = 'published' and public.is_active_user());
create policy community_threads_author_delete on public.community_threads for delete to authenticated
  using (author_id = auth.uid() and status = 'published' and public.is_active_user());

create policy community_replies_author_update on public.community_replies for update to authenticated
  using (author_id = auth.uid() and status = 'published' and public.is_active_user())
  with check (author_id = auth.uid() and status = 'published' and public.is_active_user());
create policy community_replies_author_delete on public.community_replies for delete to authenticated
  using (author_id = auth.uid() and status = 'published' and public.is_active_user());

-- Replace the insert policy so locked threads cannot receive new replies.
drop policy if exists community_replies_member_insert on public.community_replies;
create policy community_replies_member_insert on public.community_replies for insert to authenticated
  with check (
    author_id = auth.uid() and public.is_active_user() and public.has_verified_email()
    and status = 'published'
    and exists (select 1 from public.community_threads t where t.id = thread_id and t.status = 'published' and not t.is_locked)
    and (parent_id is null or exists (
      select 1 from public.community_replies p
      where p.id = parent_id and p.thread_id = thread_id and p.status = 'published'
    ))
  );

-- Ensure nested replies can only point to a published reply in the same discussion.
create or replace function public.community_validate_parent_reply() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.community_replies p
    where p.id = new.parent_id and p.thread_id = new.thread_id and p.status = 'published'
  ) then
    raise exception 'invalid_parent_reply' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger community_replies_validate_parent
  before insert or update of parent_id, thread_id on public.community_replies
  for each row execute function public.community_validate_parent_reply();

-- Locking is a staff-only operation and is recorded in the audit log.
create or replace function public.set_community_thread_lock(p_thread uuid, p_locked boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_staff();
  update public.community_threads set is_locked = p_locked where id = p_thread and status = 'published';
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  perform public.audit(case when p_locked then 'community.lock' else 'community.unlock' end,
    'community_thread', p_thread::text, '{}'::jsonb);
end $$;
revoke all on function public.set_community_thread_lock(uuid, boolean) from public, anon;
grant execute on function public.set_community_thread_lock(uuid, boolean) to authenticated;

-- Reports on discussion content use the existing reports table; no parallel report system is created.


-- Extend the existing reports queue projection so community reports open the exact content.
create or replace function public.admin_list_reports(p_status text, p_limit int, p_offset int)
returns table (id uuid, target_type text, target_id uuid, reason text, details text, status public.report_status, created_at timestamptz,
               handled_at timestamptz, resolution_note text, reporter_username text, target_label text, target_url text, target_state text,
               same_target_count bigint, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_staff();
  return query
  select r.id, r.target_type, r.target_id, r.reason, r.details, r.status, r.created_at, r.handled_at, r.resolution_note,
         (select p.username::text from public.profiles p where p.id = r.reporter_id),
         case r.target_type
           when 'startup' then (select s.name from public.startups s where s.id = r.target_id)
           when 'launch' then (select l.name from public.launches l where l.id = r.target_id)
           when 'comment' then (select left(c.body, 140) from public.comments c where c.id = r.target_id)
           when 'user' then (select '@' || p.username from public.profiles p where p.id = r.target_id)
           when 'opportunity' then (select o.title from public.opportunities o where o.id = r.target_id)
           when 'investor' then (select i.name from public.investors i where i.id = r.target_id)
           when 'community_thread' then (select t.title from public.community_threads t where t.id = r.target_id)
           when 'community_reply' then (select left(cr.body, 140) from public.community_replies cr where cr.id = r.target_id) end,
         case r.target_type
           when 'startup' then (select '/startups/' || s.slug from public.startups s where s.id = r.target_id)
           when 'launch' then (select '/launches/' || l.slug from public.launches l where l.id = r.target_id)
           when 'comment' then (select '/launches/' || l.slug || '#comment-' || c.id from public.comments c join public.launches l on l.id = c.launch_id where c.id = r.target_id)
           when 'user' then (select '/users/' || p.username from public.profiles p where p.id = r.target_id)
           when 'opportunity' then (select '/opportunities/' || o.slug from public.opportunities o where o.id = r.target_id)
           when 'investor' then (select '/investors/' || i.slug from public.investors i where i.id = r.target_id)
           when 'community_thread' then (select '/community/' || t.id::text from public.community_threads t where t.id = r.target_id)
           when 'community_reply' then (select '/community/' || cr.thread_id::text || '#reply-' || cr.id::text from public.community_replies cr where cr.id = r.target_id) end,
         case r.target_type
           when 'startup' then (select s.status::text from public.startups s where s.id = r.target_id)
           when 'launch' then (select l.status::text from public.launches l where l.id = r.target_id)
           when 'comment' then (select c.status::text from public.comments c where c.id = r.target_id)
           when 'user' then (select case when p.is_suspended then 'suspended' else 'active' end from public.profiles p where p.id = r.target_id)
           when 'opportunity' then (select o.status::text from public.opportunities o where o.id = r.target_id)
           when 'investor' then (select case when i.is_published then 'published' else 'unpublished' end from public.investors i where i.id = r.target_id)
           when 'community_thread' then (select t.status from public.community_threads t where t.id = r.target_id)
           when 'community_reply' then (select cr.status from public.community_replies cr where cr.id = r.target_id) end,
         (select count(*) from public.reports x where x.target_type = r.target_type and x.target_id = r.target_id),
         count(*) over ()
    from public.reports r
   where (p_status = 'active' and r.status in ('open', 'reviewing')) or (p_status <> 'active' and r.status::text = p_status)
   order by r.created_at asc, r.id
   limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;


-- Nested replies notify the person whose reply is being answered as well as the thread author/followers.
create or replace function public.community_reply_notifications() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_thread public.community_threads%rowtype;
  v_actor text;
  v_recipient uuid;
  v_parent_author uuid;
begin
  select * into v_thread from public.community_threads where id = new.thread_id;
  select coalesce(nullif(display_name, ''), '@' || username) into v_actor
    from public.profiles where id = new.author_id;
  if new.parent_id is not null then
    select author_id into v_parent_author from public.community_replies
     where id = new.parent_id and status = 'published';
  end if;

  if v_thread.author_id is distinct from new.author_id then
    perform public.create_notification(
      v_thread.author_id, 'reply', coalesce(v_actor, 'A member') || ' replied to your discussion',
      left(new.body, 140), '/community/' || v_thread.id::text,
      'community-reply:' || new.id::text || ':' || v_thread.author_id::text, 'replies'
    );
  end if;

  if v_parent_author is not null and v_parent_author <> new.author_id and v_parent_author <> v_thread.author_id then
    perform public.create_notification(
      v_parent_author, 'reply', coalesce(v_actor, 'A member') || ' replied to your comment',
      left(new.body, 140), '/community/' || v_thread.id::text || '#reply-' || new.id::text,
      'community-reply:' || new.id::text || ':' || v_parent_author::text, 'replies'
    );
  end if;

  for v_recipient in
    select s.user_id from public.community_thread_subscriptions s
     where s.thread_id = new.thread_id and s.user_id <> new.author_id
       and s.user_id <> v_thread.author_id
       and (v_parent_author is null or s.user_id <> v_parent_author)
  loop
    perform public.create_notification(
      v_recipient, 'reply', coalesce(v_actor, 'A member') || ' replied in a discussion you follow',
      left(new.body, 140), '/community/' || v_thread.id::text,
      'community-reply:' || new.id::text || ':' || v_recipient::text, 'replies'
    );
  end loop;
  return new;
end $$;
revoke all on function public.community_reply_notifications() from public, anon, authenticated;
