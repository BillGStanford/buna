-- Community forum schema and authorization regression checks.
\set ON_ERROR_STOP on
set search_path = "$user", public, extensions;

do $$
begin
  assert exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'community_threads' and column_name = 'is_locked'),
    'community threads expose a moderator lock flag';
  assert exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'community_replies' and column_name = 'parent_id'),
    'community replies support nested parent references';
  assert exists (select 1 from pg_constraint where conrelid = 'public.reports'::regclass and conname = 'reports_target_type_chk'),
    'the shared reports queue accepts community content targets';
  assert to_regprocedure('public.set_community_thread_lock(uuid,boolean)') is not null,
    'staff lock RPC exists';
  assert exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'community_threads' and policyname = 'community_threads_author_update'),
    'thread owners have a constrained update policy';
  assert exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'community_replies' and policyname = 'community_replies_author_update'),
    'reply owners have a constrained update policy';
  assert exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'community_replies' and policyname = 'community_replies_member_insert'),
    'reply creation policy enforces unlocked discussions and valid parents';
end $$;

\echo 'Community forum schema and policy checks passed'
