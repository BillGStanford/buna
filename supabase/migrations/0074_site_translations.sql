-- regression-test: supabase/tests/site_translations.sql
-- Buna 0074 — Amharic site translations.
-- One row per English interface string. Rows are written by the server (service role) the first
-- time a string is machine translated, and corrected by staff in /admin/translations, which sets
-- `reviewed`. The server never overwrites an existing row, so a staff correction is permanent.

create table public.site_translations (
  source_hash text not null check (source_hash ~ '^[0-9a-f]{64}$'),
  lang text not null check (lang in ('am')),
  source text not null check (char_length(source) between 1 and 2000),
  translated text not null check (char_length(translated) between 1 and 4000),
  provider text not null default 'manual' check (provider in ('google', 'azure', 'free', 'manual')),
  reviewed boolean not null default false,
  reviewed_by uuid references public.profiles(id) on delete set null,
  hits integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (source_hash, lang)
);

create index site_translations_review_queue_idx on public.site_translations (lang, reviewed, created_at desc);

alter table public.site_translations enable row level security;

-- Only staff may read through the API; the translate route uses the service role.
create policy site_translations_staff_read on public.site_translations
  for select to authenticated using (public.is_staff());

revoke all on public.site_translations from anon, authenticated;
grant select on public.site_translations to authenticated;
grant all on public.site_translations to service_role;
