-- =====================================================================================
--  Portfolio backend for Supabase  (run ONCE: Dashboard -> SQL Editor -> New query -> paste -> Run)
--
--  BEFORE running:
--   1. Authentication -> Users -> "Add user" -> your email + a strong password (tick "Auto Confirm User").
--   2. Replace YOUR_EMAIL_HERE below (one place) with that exact email.
--  Safe to run again. It never touches your data.
--
--  Security model:  everybody can READ published (not hidden) projects and visible contacts.
--                   Only the admin user listed in public.admin_users can write anything
--                   (tables AND storage). The website only ever uses the public "anon" key.
-- =====================================================================================

-- 1. Who is the admin ----------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admin_users enable row level security;   -- no policies on purpose: unreachable through the API

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

insert into public.admin_users (user_id)
select id from auth.users where email = 'Omar.a.s.3xoox@gmail.com'
on conflict do nothing;

-- 2. Data tables -----------------------------------------------------------------------
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  title         text    not null check (char_length(title) between 1 and 200),
  url           text    not null check (url ~* '^https?://'),
  type          text    not null default '',
  is_short      boolean not null default false,
  hidden        boolean not null default false,
  position      integer not null default 0,
  thumb_path    text,            -- optimized WebP in bucket "thumbnails"
  preview_path  text,            -- tiny blur-up preview in bucket "thumbnails"
  original_path text,            -- untouched original in the private bucket "originals"
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists projects_position_idx on public.projects (position);

create table if not exists public.contacts (
  id         uuid primary key default gen_random_uuid(),
  label      text    not null check (char_length(label) between 1 and 100),
  url        text    not null check (url ~* '^(https?://|mailto:|tel:)'),
  hidden     boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key   text primary key,
  value text not null default ''
);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();

-- 3. Row Level Security -------------------------------------------------------------------
alter table public.projects      enable row level security;
alter table public.contacts      enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "public reads published projects" on public.projects;
drop policy if exists "admin reads all projects"        on public.projects;
drop policy if exists "admin inserts projects"          on public.projects;
drop policy if exists "admin updates projects"          on public.projects;
drop policy if exists "admin deletes projects"          on public.projects;
create policy "public reads published projects" on public.projects for select to anon, authenticated using (hidden = false);
create policy "admin reads all projects"        on public.projects for select to authenticated using (public.is_admin());
create policy "admin inserts projects"          on public.projects for insert to authenticated with check (public.is_admin());
create policy "admin updates projects"          on public.projects for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes projects"          on public.projects for delete to authenticated using (public.is_admin());

drop policy if exists "public reads visible contacts" on public.contacts;
drop policy if exists "admin reads all contacts"      on public.contacts;
drop policy if exists "admin inserts contacts"        on public.contacts;
drop policy if exists "admin updates contacts"        on public.contacts;
drop policy if exists "admin deletes contacts"        on public.contacts;
create policy "public reads visible contacts" on public.contacts for select to anon, authenticated using (hidden = false);
create policy "admin reads all contacts"      on public.contacts for select to authenticated using (public.is_admin());
create policy "admin inserts contacts"        on public.contacts for insert to authenticated with check (public.is_admin());
create policy "admin updates contacts"        on public.contacts for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes contacts"        on public.contacts for delete to authenticated using (public.is_admin());

drop policy if exists "public reads settings" on public.site_settings;
drop policy if exists "admin writes settings" on public.site_settings;
create policy "public reads settings" on public.site_settings for select to anon, authenticated using (true);
create policy "admin writes settings" on public.site_settings for all    to authenticated using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.projects, public.contacts, public.site_settings to anon, authenticated;
grant insert, update, delete on public.projects, public.contacts, public.site_settings to authenticated;

-- 4. Storage buckets + policies ------------------------------------------------------------
--   thumbnails : PUBLIC  (optimized WebP + blur previews shown on the site; anyone can view, only admin can change)
--   originals  : PRIVATE (your untouched original uploads; only admin can see or change)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('thumbnails', 'thumbnails', true,  10485760, array['image/webp','image/jpeg','image/png']),
  ('originals',  'originals',  false, 52428800, array['image/png','image/jpeg','image/webp','image/gif','image/avif'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio admin reads files"   on storage.objects;
drop policy if exists "portfolio admin uploads files" on storage.objects;
drop policy if exists "portfolio admin updates files" on storage.objects;
drop policy if exists "portfolio admin deletes files" on storage.objects;
create policy "portfolio admin reads files"   on storage.objects for select to authenticated using      (bucket_id in ('thumbnails','originals') and public.is_admin());
create policy "portfolio admin uploads files" on storage.objects for insert to authenticated with check (bucket_id in ('thumbnails','originals') and public.is_admin());
create policy "portfolio admin updates files" on storage.objects for update to authenticated using      (bucket_id in ('thumbnails','originals') and public.is_admin()) with check (bucket_id in ('thumbnails','originals') and public.is_admin());
create policy "portfolio admin deletes files" on storage.objects for delete to authenticated using      (bucket_id in ('thumbnails','originals') and public.is_admin());
-- (Files in the public "thumbnails" bucket are readable through their public URL without any policy.)
