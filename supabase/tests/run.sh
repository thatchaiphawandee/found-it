#!/bin/sh
# Local test: fresh cluster-wide roles + DB, then migrations, then RLS tests.
P="psql -h ${PGHOST:-/tmp} -p ${PGPORT:-5499} -U postgres -v ON_ERROR_STOP=1 -q"
cd "$(dirname "$0")/.."
$P -c "drop database if exists found_it_test" -c "drop role if exists anon" -c "drop role if exists authenticated" -c "create database found_it_test" || exit 1
$P -d found_it_test -f tests/supabase_stub.sql || exit 1
for f in migrations/*.sql; do $P -d found_it_test -f "$f" || exit 1; done
for t in tests/rls_test.sql tests/claims_test.sql tests/admin_test.sql tests/office_test.sql; do $P -d found_it_test -f "$t" -o /dev/null || exit 1; done
