-- Admin tests. Local only: runs after claims_test.sql in the same database.
-- Reuses users from earlier tests: Cam (C) is admin, Xen (X) used up 3 wrong answers.
\set ON_ERROR_STOP 1
\set C '''cccccccc-0000-0000-0000-000000000003'''
\set X '''ffffffff-0000-0000-0000-000000000006'''

set role authenticated;

-- A student cannot delete claims, even their own wrong guesses
select set_config('request.jwt.claim.sub', :X, false);
do $$ declare n int; begin
  delete from public.claims where claimant_id = auth.uid(); get diagnostics n = row_count;
  assert n = 0, 'student deleted claims';
end $$;

-- Admin sees everything and can reset Xen's attempts, manage roles and settings
select set_config('request.jwt.claim.sub', :C, false);
do $$ declare n int; begin
  assert (select count(*) from public.claims) >= 4, 'admin cannot see all claims';
  delete from public.claims where claimant_id = 'ffffffff-0000-0000-0000-000000000006' and status = 'rejected' and not verified;
  get diagnostics n = row_count;
  assert n = 3, 'admin could not reset attempts';
  update public.profiles set role = 'admin' where id = 'ffffffff-0000-0000-0000-000000000006';
  update public.profiles set role = 'student' where id = 'ffffffff-0000-0000-0000-000000000006';
  update public.app_settings set allowed_email_domain = 'school.ac.th';
  delete from public.items where title = 'Black wallet'; get diagnostics n = row_count;
  assert n = 1, 'admin could not delete an item';
end $$;

reset role;
\echo ALL ADMIN TESTS PASSED
