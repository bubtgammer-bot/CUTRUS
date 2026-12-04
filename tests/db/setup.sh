#!/usr/bin/env bash
# Starts a throwaway PostgreSQL cluster and applies all migrations. Usage: tests/db/setup.sh [dbname]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; DB="${1:-cutrus_test}"
export PGHOST="${PGHOST:-/tmp/cutrus-pg}" PGPORT="${PGPORT:-55432}" PGUSER=postgres
BIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
if ! pg_isready -q; then
  mkdir -p "$PGHOST"; AS=""
  if [ "$(id -u)" = 0 ]; then chown postgres "$PGHOST"; AS="runuser -u postgres --"; fi
  [ -f "$PGHOST/data/PG_VERSION" ] || $AS "$BIN/initdb" -D "$PGHOST/data" -A trust -U postgres >/dev/null
  $AS "$BIN/pg_ctl" -D "$PGHOST/data" -o "-k $PGHOST -p $PGPORT -c listen_addresses=''" -l "$PGHOST/log" -w start >/dev/null
fi
psql -qd postgres -c "drop database if exists $DB" -c "create database $DB"
for f in "$ROOT/tests/db/supabase_stub.sql" "$ROOT"/supabase/migrations/*.sql; do
  psql -qd "$DB" -v ON_ERROR_STOP=1 -f "$f" >/dev/null || { echo "FAILED: $f"; exit 1; }
done
echo "migrations applied to $DB"
