-- Discipline-office tests. Local only: runs after admin_test.sql in the same database.
-- Cam (C) is admin; Fah (F) finds, Oat (O) owns, Xen (X) is a bystander.
\set ON_ERROR_STOP 1
\set C '''cccccccc-0000-0000-0000-000000000003'''
\set F '''dddddddd-0000-0000-0000-000000000004'''
\set O '''eeeeeeee-0000-0000-0000-000000000005'''
\set X '''ffffffff-0000-0000-0000-000000000006'''

set role authenticated;

-- Fah brings a calculator to the office and reports it from the QR form
select set_config('request.jwt.claim.sub', :F, false);
select public.create_report('found', 'Calculator', '', 'Electronics', 'Black', 'Library', current_date, null,
  'Whose name is on the back?', 'Ploy', 'office_pending') as item \gset
select set_config('test.item', :'item', false);
do $$ begin
  assert (select custody from public.items where id = current_setting('test.item')::uuid) = 'office_pending', 'not pending office';
end $$;
do $$ begin  -- a student cannot mark it received by editing the row
  update public.items set custody = 'office' where id = current_setting('test.item')::uuid;
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'student changed custody'; end if; end $$;
do $$ begin  -- nor through the staff function
  perform public.receive_item(current_setting('test.item')::uuid);
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'student received item'; end if;
  if sqlstate <> 'P0001' then raise 'wrong error: %', sqlerrm; end if; end $$;
do $$ begin  -- only finder/office_pending may be chosen at report time
  perform public.create_report('found', 'Pen', '', 'Stationery', 'Blue', 'Library', current_date, null, 'q', 'a', 'office');
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'student created an office item'; end if; end $$;

-- Anyone can see it straight away, even signed out
reset role; set role anon;
do $$ begin
  assert exists (select 1 from public.items where id = current_setting('test.item')::uuid), 'not public';
end $$;
reset role; set role authenticated;

-- Staff was told, and logs it in
select set_config('request.jwt.claim.sub', :C, false);
do $$ begin
  assert exists (select 1 from public.notifications where user_id = auth.uid() and title = 'มีของรอรับเข้าห้องปกครอง'), 'staff not notified';
  perform public.receive_item(current_setting('test.item')::uuid);
  assert (select custody from public.items where id = current_setting('test.item')::uuid) = 'office', 'not received';
  assert (select received_by from public.items where id = current_setting('test.item')::uuid) = auth.uid(), 'receiver not recorded';
end $$;

-- Oat claims it with the right answer
select set_config('request.jwt.claim.sub', :O, false);
do $$ begin
  assert public.submit_claim(current_setting('test.item')::uuid, 'ploy', 'My calculator') = true, 'right answer rejected';
end $$;

-- Fah found it but no longer decides: office items are staff-only
select set_config('request.jwt.claim.sub', :F, false);
do $$ begin
  assert (select count(*) from public.get_item_claims(current_setting('test.item')::uuid)) = 0, 'finder sees office claims';
  perform public.review_claim((select id from public.claims where item_id = current_setting('test.item')::uuid limit 1), true);
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'finder reviewed an office claim'; end if; end $$;
do $$ begin
  assert exists (select 1 from public.notifications where user_id = auth.uid() and title = 'ห้องปกครองรับของแล้ว'), 'finder not thanked';
  assert not exists (select 1 from public.notifications where user_id = auth.uid() and title = 'มีคนขอรับของที่คุณพบ'
                     and message like '%Calculator%'), 'finder told about an office claim';
end $$;

-- A student sees no office queue
select set_config('request.jwt.claim.sub', :X, false);
do $$ begin assert (select count(*) from public.get_office_queue()) = 0, 'student sees office queue'; end $$;

-- Staff approves
select set_config('request.jwt.claim.sub', :C, false);
do $$ begin
  assert (select count(*) from public.get_office_queue() where item_id = current_setting('test.item')::uuid and claim_status = 'pending') = 1, 'claim not in queue';
  perform public.review_claim((select claim_id from public.get_office_queue() where item_id = current_setting('test.item')::uuid), true);
end $$;

-- Oat gets a pickup code and no one's email
select set_config('request.jwt.claim.sub', :O, false);
do $$ declare r record; begin
  select * into r from public.get_my_claims() where item_id = current_setting('test.item')::uuid;
  assert r.status = 'approved' and r.custody = 'office', 'claim not approved';
  assert r.pickup_code ~ '^[0-9A-F]{6}$', 'no pickup code';
  assert r.finder_email is null and r.finder_name is null, 'finder contact leaked';
  assert exists (select 1 from public.notifications where user_id = auth.uid() and message like '%' || r.pickup_code || '%'), 'code not in notification';
end $$;

-- Staff hands it over at the desk
select set_config('request.jwt.claim.sub', :C, false);
do $$ begin
  assert (select claimant_email from public.get_office_queue() where item_id = current_setting('test.item')::uuid) = 'owner@school.ac.th', 'staff cannot see who to hand to';
  perform public.confirm_return((select claim_id from public.get_office_queue() where item_id = current_setting('test.item')::uuid));
  assert (select status from public.items where id = current_setting('test.item')::uuid) = 'returned', 'not returned';
  assert (select handled_by from public.claims where item_id = current_setting('test.item')::uuid and status = 'returned') = auth.uid(), 'staff not recorded';
end $$;

reset role;
-- A finder can no longer choose to keep an item: it goes to the office anyway
set role authenticated;
select set_config('request.jwt.claim.sub', :F, false);
do $$ declare i uuid; begin
  i := public.create_report('found', 'Umbrella', '', 'Other', 'Black', 'Library', current_date, null, 'Colour of the handle?', 'red', 'finder');
  assert (select custody from public.items where id = i) = 'office_pending', 'finder kept an item';
  perform set_config('test.umbrella', i::text, false);
end $$;

-- Oat words the answer differently: the claim still reaches staff, flagged
select set_config('request.jwt.claim.sub', :O, false);
do $$ begin
  assert public.submit_claim(current_setting('test.umbrella')::uuid, 'dark red', 'Mine, the handle is maroon') = false, 'should not match';
  assert (select status from public.claims where item_id = current_setting('test.umbrella')::uuid and claimant_id = auth.uid()) = 'pending', 'office claim auto-rejected';
end $$;
do $$ begin  -- students read neither answer table
  perform 1 from public.claim_answers;
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'claimant answers readable'; end if; end $$;
do $$ begin
  perform 1 from public.item_secrets;
  raise exception 'SHOULD_FAIL';
exception when others then if sqlerrm = 'SHOULD_FAIL' then raise 'secret answers readable'; end if; end $$;

-- Fah found it but cannot read claims on an office item, even directly
select set_config('request.jwt.claim.sub', :F, false);
do $$ begin
  assert (select count(*) from public.claims where item_id = current_setting('test.umbrella')::uuid) = 0, 'finder reads office claims';
end $$;

-- Staff see both answers side by side, the matched ones listed first
select set_config('request.jwt.claim.sub', :C, false);
do $$ declare r record; begin
  select * into r from public.get_office_queue() where item_id = current_setting('test.umbrella')::uuid;
  assert r.verified = false and r.claim_status = 'pending', 'flag missing';
  assert r.claimant_answer = 'dark red' and r.secret_answer = 'red' and r.secret_question = 'Colour of the handle?', 'answers missing';
  assert exists (select 1 from public.notifications where user_id = auth.uid() and message like '%Umbrella%ตอบไม่ตรง%'), 'staff not told it did not match';
end $$;
reset role;
\echo ALL OFFICE TESTS PASSED
