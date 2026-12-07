-- FOUND IT — 0001: schema, RLS, storage, report creation
-- Run once in the Supabase SQL Editor.

create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────── Tables ─────────────────────────

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null default '' check (char_length(full_name) <= 100),
  email      text not null,
  role       text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

-- Single-row table: registration rules an admin can change without redeploying.
create table public.app_settings (
  id                   boolean primary key default true check (id),
  allowed_email_domain text check (allowed_email_domain is null or allowed_email_domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$')
);
insert into public.app_settings (id) values (true);

create table public.items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  type        text not null check (type in ('lost', 'found')),
  title       text not null check (char_length(title) between 3 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  category    text not null check (char_length(category) between 1 and 50),
  color       text not null check (char_length(color) between 1 and 30),
  location    text not null check (char_length(location) between 1 and 100),
  event_date  date not null,
  image_url   text,
  status      text not null default 'active' check (status in ('active', 'pending', 'returned', 'closed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index items_type_status_created_idx on public.items (type, status, created_at desc);
create index items_user_idx on public.items (user_id);

create table public.item_secrets (
  id                 uuid primary key default gen_random_uuid(),
  item_id            uuid not null unique references public.items(id) on delete cascade,
  secret_question    text not null check (char_length(secret_question) between 5 and 200),
  secret_answer_hash text not null,
  created_at         timestamptz not null default now()
);

create table public.claims (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid not null references public.items(id) on delete cascade,
  claimant_id uuid not null references public.profiles(id) on delete cascade,
  -- We store whether the answer matched, never the answer itself.
  verified    boolean not null default false,
  message     text not null default '' check (char_length(message) <= 500),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'returned')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index claims_item_idx on public.claims (item_id);
create index claims_claimant_idx on public.claims (claimant_id);
-- One open claim per person per item.
create unique index claims_one_pending_idx on public.claims (item_id, claimant_id) where status = 'pending';

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  title      text not null,
  message    text not null default '',
  link       text,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, is_read, created_at desc);

-- ───────────────────────── Helpers & triggers ─────────────────────────

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- New auth user → profile (always 'student'), enforcing the allowed email domain.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  domain text;
begin
  select allowed_email_domain into domain from public.app_settings;
  if domain is not null and lower(split_part(new.email, '@', 2)) <> domain then
    raise exception 'Registration is limited to @% email addresses', domain;
  end if;
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins may change role or email. auth.uid() is null in the SQL Editor,
-- which is how the first admin gets promoted.
create function public.protect_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.role is distinct from old.role or new.email is distinct from old.email) then
    raise exception 'Not allowed to change role or email';
  end if;
  return new;
end $$;

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile();

-- Owner, type and creation time never change after a report is filed.
create function public.protect_item() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.user_id <> old.user_id or new.type <> old.type or new.created_at <> old.created_at then
    raise exception 'Not allowed to change owner, type or created_at';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger items_protect before update on public.items
  for each row execute function public.protect_item();

-- ───────────────────────── Table privileges ─────────────────────────
-- Two locks on every table: GRANT says which operations a role may attempt at all,
-- RLS policies (below) say which rows. New Supabase projects grant nothing by default,
-- so we list exactly what the API roles need. item_secrets gets nothing.

grant select on public.items, public.app_settings to anon;
grant select, update on public.profiles, public.app_settings to authenticated;
grant select, update, delete on public.items to authenticated;
grant select on public.claims to authenticated;
grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ───────────────────────── Row Level Security ─────────────────────────

alter table public.profiles      enable row level security;
alter table public.app_settings  enable row level security;
alter table public.items         enable row level security;
alter table public.item_secrets  enable row level security;
alter table public.claims        enable row level security;
alter table public.notifications enable row level security;

-- profiles: you see and edit yourself; admins see and edit everyone.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin());

-- app_settings: anyone can read (register page shows the domain), only admins change it.
create policy settings_select on public.app_settings for select to anon, authenticated using (true);
create policy settings_update on public.app_settings for update to authenticated
  using (public.is_admin());

-- items: public listing. New reports go through create_report() below.
create policy items_select on public.items for select to anon, authenticated using (true);
create policy items_update_owner on public.items for update to authenticated
  using (user_id = auth.uid() and status = 'active')
  with check (user_id = auth.uid() and status in ('active', 'closed'));
create policy items_admin on public.items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- item_secrets: no grants and no policies = nobody reads it through the API.

-- claims: the claimant, the finder of the item, and admins can read.
-- Creating and changing claims happens only through server functions (0002).
create policy claims_select on public.claims for select to authenticated
  using (
    claimant_id = auth.uid()
    or exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid())
    or public.is_admin()
  );

-- notifications: your own only; you may only flip is_read.
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid());

-- ───────────────────────── Report creation ─────────────────────────

-- One transaction: the item and (for found items) its hashed secret.
-- security definer because callers cannot write item_secrets directly.
create function public.create_report(
  p_type text, p_title text, p_description text, p_category text, p_color text,
  p_location text, p_event_date date, p_image_url text,
  p_secret_question text default null, p_secret_answer text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_event_date > current_date + 1 then raise exception 'Date cannot be in the future'; end if;
  if p_type = 'found' and (coalesce(trim(p_secret_question), '') = '' or coalesce(trim(p_secret_answer), '') = '') then
    raise exception 'Found items need a verification question and answer';
  end if;

  insert into public.items (user_id, type, title, description, category, color, location, event_date, image_url)
  values (uid, p_type, trim(p_title), trim(coalesce(p_description, '')), p_category, p_color,
          trim(p_location), p_event_date, p_image_url)
  returning id into new_id;

  if p_type = 'found' then
    insert into public.item_secrets (item_id, secret_question, secret_answer_hash)
    values (new_id, trim(p_secret_question),
            extensions.crypt(public.normalize_answer(p_secret_answer), extensions.gen_salt('bf')));
  end if;
  return new_id;
end $$;

-- "  Blue  Case " and "blue case" count as the same answer.
create function public.normalize_answer(a text) returns text
language sql immutable set search_path = '' as $$
  select lower(regexp_replace(trim(a), '\s+', ' ', 'g'));
$$;

revoke execute on function public.create_report from public, anon;
grant execute on function public.create_report to authenticated;

-- ───────────────────────── Storage ─────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Upload/delete only inside your own folder: item-images/<your user id>/...
create policy item_images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy item_images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'item-images' and (storage.foldername(name))[1] = auth.uid()::text);
