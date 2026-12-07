-- Claim workflow tests. Local only: runs after rls_test.sql in the same database.
\set ON_ERROR_STOP 1
\set F '''dddddddd-0000-0000-0000-000000000004'''
\set O '''eeeeeeee-0000-0000-0000-000000000005'''
\set X '''ffffffff-0000-0000-0000-000000000006'''

reset role;
insert into auth.users values (:F, 'finder@school.ac.th', '{"full_name":"Fah"}'),
                              (:O, 'owner@school.ac.th',  '{"full_name":"Oat"}'),
                              (:X, 'guess@school.ac.th',  '{"full_name":"Xen"}');
set role authenticated;

-- Finder reports a found item
select set_config('request.jwt.claim.sub', :F, false);
select public.create_report('found', 'Grey hoodie', '', 'Clothing', 'Gray', 'Gym', current_date, null,
  'What is written on the sleeve?', 'Class of 2027') as item \gset
select set_config('test.item', :'item', false);  -- psql variables don't reach inside $$ blocks
-- New found items always go to the office (0005). This test covers items reported
-- before that, which the finder kept: mark it so as the database owner.
reset role;
alter table public.items disable trigger items_protect;
update public.items set custody = 'finder' where id = :'item';
alter table public.items enable trigger items_protect;
set role authenticated;

do $$ begin  -- finder cannot claim their own item
  perform public.submit_claim(current_setting('test.item')::uuid, 'class of 2027');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'self claim allowed'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'self claim allowed (wrong error: %)', sqlerrm; end if; end $$;

-- Guesser: wrong answers are recorded as rejected and stop after 3
select set_config('request.jwt.claim.sub', :X, false);
do $$ begin
  assert public.get_secret_question(current_setting('test.item')::uuid) = 'What is written on the sleeve?', 'question not shown';
  assert public.submit_claim(current_setting('test.item')::uuid, 'nike') = false, 'wrong answer accepted';
  assert public.submit_claim(current_setting('test.item')::uuid, 'adidas') = false, 'wrong answer accepted';
  assert public.submit_claim(current_setting('test.item')::uuid, 'puma') = false, 'wrong answer accepted';
  assert (select count(*) from public.claims where claimant_id = auth.uid() and status = 'rejected') = 3, 'guesses not recorded';
end $$;
do $$ begin  -- 4th attempt blocked, even with the right answer
  perform public.submit_claim(current_setting('test.item')::uuid, 'class of 2027');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'attempt limit not enforced'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'attempt limit not enforced (wrong error: %)', sqlerrm; end if; end $$;
do $$ begin  -- claimant cannot approve anything
  perform public.review_claim((select id from public.claims where claimant_id = auth.uid() limit 1), true);
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'claimant reviewed a claim'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'claimant reviewed a claim (wrong error: %)', sqlerrm; end if; end $$;
do $$ begin  -- claims cannot be written directly
  insert into public.claims (item_id, claimant_id, verified, status) values (current_setting('test.item')::uuid, auth.uid(), true, 'approved');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'direct claim insert allowed'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'direct claim insert allowed (wrong error: %)', sqlerrm; end if; end $$;

-- Owner: right answer, messy spacing and case
select set_config('request.jwt.claim.sub', :O, false);
do $$ begin
  assert public.submit_claim(current_setting('test.item')::uuid, '  CLASS   of 2027 ', 'It has a coffee stain on the pocket') = true, 'right answer rejected';
  assert (select count(*) from public.get_my_claims() where finder_email is not null) = 0, 'finder email shown before approval';
end $$;
do $$ begin  -- no second pending claim
  perform public.submit_claim(current_setting('test.item')::uuid, 'class of 2027');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'duplicate pending claim'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'duplicate pending claim (wrong error: %)', sqlerrm; end if; end $$;
do $$ begin  -- owner cannot review their own claim
  perform public.review_claim((select id from public.claims where claimant_id = auth.uid()), true);
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'claimant approved own claim'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'claimant approved own claim (wrong error: %)', sqlerrm; end if; end $$;
do $$ begin
  assert (select count(*) from public.get_item_claims(current_setting('test.item')::uuid)) = 0, 'claimant sees all claims on item';
end $$;

-- Finder reviews: sees the claim and a notification; email hidden until approval
select set_config('request.jwt.claim.sub', :F, false);
do $$ declare cid uuid; begin
  assert (select count(*) from public.notifications where user_id = auth.uid()) = 1, 'finder not notified';
  select id into cid from public.get_item_claims(current_setting('test.item')::uuid) where status = 'pending';
  assert cid is not null, 'finder cannot see pending claim';
  assert (select claimant_email from public.get_item_claims(current_setting('test.item')::uuid) where id = cid) is null, 'email shown before approval';
  perform public.confirm_return(cid) ;
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'returned before approval'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'returned before approval (wrong error: %)', sqlerrm; end if; end $$;
do $$ declare cid uuid; begin
  select id into cid from public.get_item_claims(current_setting('test.item')::uuid) where status = 'pending';
  perform public.review_claim(cid, true);
  assert (select status from public.items where id = current_setting('test.item')::uuid) = 'pending', 'item not on hold';
  assert (select claimant_email from public.get_item_claims(current_setting('test.item')::uuid) where id = cid) = 'owner@school.ac.th', 'email hidden after approval';
  perform public.confirm_return(cid);
  assert (select status from public.items where id = current_setting('test.item')::uuid) = 'returned', 'item not returned';
end $$;

-- Owner sees the result and the finder's contact
select set_config('request.jwt.claim.sub', :O, false);
do $$ begin
  assert (select status from public.get_my_claims() limit 1) = 'returned', 'claim not returned';
  assert (select finder_email from public.get_my_claims() limit 1) = 'finder@school.ac.th', 'finder contact missing';
  assert (select count(*) from public.notifications where user_id = auth.uid()) = 2, 'owner not notified';
end $$;
do $$ begin  -- returned items take no more claims
  perform public.submit_claim(current_setting('test.item')::uuid, 'class of 2027');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'claim on returned item'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'claim on returned item (wrong error: %)', sqlerrm; end if; end $$;

-- Anonymous users can't call claim functions
reset role; set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  perform public.get_secret_question(current_setting('test.item')::uuid);
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'anon read question'; end if;
  if sqlstate not in ('P0001', '42501') then raise 'anon read question (wrong error: %)', sqlerrm; end if; end $$;
reset role;

\echo ALL CLAIM TESTS PASSED
