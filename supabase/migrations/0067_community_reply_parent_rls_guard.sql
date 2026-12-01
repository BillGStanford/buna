-- regression-test: supabase/tests/rls_community_reply_parent_guard.sql
-- Break recursive RLS evaluation when a reply optionally references another reply.

create or replace function public.community_parent_reply_exists(p_parent uuid, p_thread uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.community_replies p
     where p.id = p_parent
       and p.thread_id = p_thread
       and p.status = 'published'
  );
$$;

revoke all on function public.community_parent_reply_exists(uuid, uuid) from public, anon;
grant execute on function public.community_parent_reply_exists(uuid, uuid) to authenticated, service_role;

drop policy if exists community_replies_member_insert on public.community_replies;
create policy community_replies_member_insert on public.community_replies for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_active_user()
    and public.has_verified_email()
    and status = 'published'
    and exists (
      select 1 from public.community_threads t
       where t.id = thread_id and t.status = 'published' and not t.is_locked
    )
    and (parent_id is null or public.community_parent_reply_exists(parent_id, thread_id))
  );

create or replace function public.community_validate_parent_reply() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_id is not null
     and not public.community_parent_reply_exists(new.parent_id, new.thread_id) then
    raise exception 'invalid_parent_reply' using errcode = '23514';
  end if;
  return new;
end
$$;
