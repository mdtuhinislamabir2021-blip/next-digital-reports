#!/usr/bin/env bash
# Runs the database migration + RLS tests against a throwaway LOCAL Postgres.
# Usage: PGHOST=... PGPORT=... PGUSER=postgres scripts/test-db.sh
# Never point this at your real Supabase database.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="nd_rls_test_$$"
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/supabase/tests/supabase_stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"; done
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/supabase/tests/rls_test.sql"
