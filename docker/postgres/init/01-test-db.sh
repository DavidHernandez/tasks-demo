#!/bin/sh
# Creates the test database next to the development database.
# Runs only when the Postgres volume is initialised for the first time.
set -eu

: "${POSTGRES_TEST_DB:=tasks_test}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v test_db="$POSTGRES_TEST_DB" <<'SQL'
SELECT format('CREATE DATABASE %I', :'test_db')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'test_db')\gexec
SQL
