#!/usr/bin/env bash
# Runs LUMEN's migrations and pgTAP tests against a throw-away database on a plain
# PostgreSQL server (no Docker needed). Requires: psql, pg_prove and the pgTAP extension.
#
#   PGHOST / PGPORT / PGUSER  standard libpq variables (default: local socket, user postgres)
#   LUMEN_TEST_DB             database to (re)create (default: lumen_test)
#
# With Docker available, the canonical equivalent is:  supabase db reset && supabase test db
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB="${LUMEN_TEST_DB:-lumen_test}"
export PGUSER="${PGUSER:-postgres}"
PSQL=(psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc)

echo "› Recreating database ${DB}"
"${PSQL[@]}" -d postgres -c "drop database if exists ${DB} with (force)" -c "create database ${DB}"

echo "› Applying local Supabase shim"
"${PSQL[@]}" -d "${DB}" -f "${ROOT}/tests/local/supabase_shim.sql"

echo "› Applying migrations"
for file in "${ROOT}"/migrations/*.sql; do
  echo "  - $(basename "${file}")"
  "${PSQL[@]}" -d "${DB}" -1 -f "${file}"
done

if [[ "${LUMEN_SKIP_SEED:-0}" != "1" ]]; then
  echo "› Applying seed (demo data)"
  for file in "${ROOT}"/seed/*.sql; do
    [[ -e "${file}" ]] || continue
    echo "  - $(basename "${file}")"
    "${PSQL[@]}" -d "${DB}" -1 -f "${file}"
  done
fi

echo "› Running pgTAP tests"
"${PSQL[@]}" -d "${DB}" -c "create extension if not exists pgtap with schema extensions"
pg_prove --dbname "${DB}" --username "${PGUSER}" --ext .sql "${ROOT}"/tests/*.test.sql
