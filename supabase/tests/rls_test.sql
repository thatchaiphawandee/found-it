-- RLS / security tests. Local only: run after supabase_stub.sql + migrations.
-- Every DO block either passes silently or stops the script with an error.
\set ON_ERROR_STOP 1
\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''bbbbbbbb-0000-0000-0000-000000000002'''
\set C '''cccccccc-0000-0000-0000-000000000003'''

-- Setup (as postgres = SQL Editor)
insert into auth.users values (:A, 'a@school.ac.th', '{"full_name":"Ann"}'),
                              (:B, 'b@school.ac.th', '{"full_name":"Ben"}'),
                              (:C, 'c@school.ac.th', '{}');
update public.profiles set role = 'admin' where id = :C;  -- bootstrap admin works from SQL Editor

-- Domain rule blocks outsiders
update public.app_settings set allowed_email_domain = 'school.ac.th';
do $$ begin
  insert into auth.users values (gen_random_uuid(), 'x@gmail.com', '{}');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'domain rule not enforced'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'domain rule not enforced (wrong error: %)', sqlerrm; end if; end $$;

-- ── As Ann ──
set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);

select public.create_report('found', 'Blue water bottle', 'Hydro flask with stickers', 'Bottle', 'Blue',
  'Library', current_date, null, 'What sticker is on it?', '  A Red  Fox ') as found_id \gset
select public.create_report('lost', 'Black wallet', '', 'Wallet', 'Black', 'Canteen', current_date, null) as lost_id \gset

do $$ begin  -- found item without a secret is refused
  perform public.create_report('found', 'Pen case', '', 'Stationery', 'Red', 'Gym', current_date, null);
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'found item without secret accepted'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'found item without secret accepted (wrong error: %)', sqlerrm; end if; end $$;

do $$ begin  -- secrets table is unreadable even for the owner
  perform * from public.item_secrets;
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'item_secrets readable'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'item_secrets readable (wrong error: %)', sqlerrm; end if; end $$;

do $$ begin  -- cannot promote self
  update public.profiles set role = 'admin' where id = auth.uid();
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'self promotion allowed'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'self promotion allowed (wrong error: %)', sqlerrm; end if; end $$;

update public.profiles set full_name = 'Ann K.' where id = auth.uid();  -- allowed

do $$ begin  -- owner cannot mark returned by hand
  update public.items set status = 'returned' where id = (select id from public.items where type = 'lost');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'owner set returned'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'owner set returned (wrong error: %)', sqlerrm; end if; end $$;

do $$ begin  -- cannot write into someone else's storage folder
  insert into storage.objects (bucket_id, name) values ('item-images', 'bbbbbbbb-0000-0000-0000-000000000002/x.jpg');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'foreign folder upload allowed'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'foreign folder upload allowed (wrong error: %)', sqlerrm; end if; end $$;
insert into storage.objects (bucket_id, name) values ('item-images', 'aaaaaaaa-0000-0000-0000-000000000001/x.jpg');

-- ── As Ben ──
select set_config('request.jwt.claim.sub', :B, false);
do $$ declare n int; begin
  update public.items set title = 'hacked' where type = 'found'; get diagnostics n = row_count;
  assert n = 0, 'Ben edited Ann''s item';
  assert (select count(*) from public.profiles) = 1, 'Ben sees other profiles';
  assert (select count(*) from public.items) = 2, 'Ben cannot see the public listing';
end $$;
do $$ begin
  update public.app_settings set allowed_email_domain = null;
  assert (select allowed_email_domain from public.app_settings) = 'school.ac.th', 'student changed settings';
end $$;

-- ── As admin Cam ──
select set_config('request.jwt.claim.sub', :C, false);
do $$ begin
  assert (select count(*) from public.profiles) = 3, 'admin cannot see all profiles';
  update public.profiles set role = 'admin' where email = 'b@school.ac.th';
  update public.profiles set role = 'student' where email = 'b@school.ac.th';
end $$;

-- ── Anonymous ──
reset role; set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  assert (select count(*) from public.items) = 2, 'anon cannot browse';
  assert (select allowed_email_domain from public.app_settings) = 'school.ac.th', 'anon cannot read settings';
end $$;
do $$ begin  -- anon has no grant on profiles at all
  perform * from public.profiles;
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'anon reads profiles'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'anon reads profiles (wrong error: %)', sqlerrm; end if; end $$;
do $$ begin
  perform public.create_report('lost', 'Hat', '', 'Clothing', 'Red', 'Gym', current_date, null);
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'anon created report'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'anon created report (wrong error: %)', sqlerrm; end if; end $$;

-- Hash check (as postgres): normalized answer matches, wrong one does not
reset role;
do $$ declare h text; begin
  select secret_answer_hash into h from public.item_secrets;
  assert h not like '%fox%', 'answer stored in plain text';
  assert extensions.crypt(public.normalize_answer('a red fox'), h) = h, 'correct answer rejected';
  assert extensions.crypt(public.normalize_answer('a blue fox'), h) <> h, 'wrong answer accepted';
end $$;

\echo ALL RLS TESTS PASSED
