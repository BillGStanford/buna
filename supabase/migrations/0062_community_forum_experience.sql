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
