-- Local-only stand-in for what Supabase provides (roles, auth, storage), so the
-- migrations and RLS tests can run on plain Postgres. Never run this on Supabase.
create role anon nologin; create role authenticated nologin;
grant usage on schema public to anon, authenticated;
-- Like a new Supabase project: no automatic table grants, so the migration must grant explicitly.
create schema extensions; create schema auth; create schema storage;
grant usage on schema auth, storage, extensions to anon, authenticated;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant all on storage.objects to authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
