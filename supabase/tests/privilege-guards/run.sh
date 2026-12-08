#!/usr/bin/env bash
# Security regression test for the phase 10 privilege guards.
#
# Spins up a throwaway Postgres that mimics Supabase's roles (anon,
# authenticated, service_role, and the `authenticator` login PostgREST uses),
# runs a set of attacks a seller could send straight to the REST API, applies
# the migration, and runs them again. Every attack must flip to BLOCKED and
# every legitimate action must stay ALLOWED.
#
# Usage: supabase/tests/privilege-guards/run.sh   (needs Docker)
set -euo pipefail
cd "$(dirname "$0")"
MIGRATION=../../migrations/20261202151241_phase10_privileged_column_guards.sql
# Phase 15 replaces the seller guard (adds ug_verified_email) and adds the
# server-only ug_email_verifications table.
MIGRATION_UG=../../migrations/20261207180000_phase15_ug_email_verification.sql
NAME=campus-store-guard-test

docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=x \
  -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine >/dev/null
trap 'docker stop "$NAME" >/dev/null' EXIT
until docker exec "$NAME" pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
sleep 1

docker exec -i "$NAME" psql -U postgres -q -v ON_ERROR_STOP=1 < setup.sql >/dev/null
docker exec -i "$NAME" psql -U postgres -q -v ON_ERROR_STOP=1 < "$MIGRATION" 2>/dev/null
docker exec -i "$NAME" psql -U postgres -q -v ON_ERROR_STOP=1 < "$MIGRATION_UG" 2>/dev/null

RESULT=$(docker exec -i "$NAME" psql -U authenticator -d postgres -q < attacks.sql 2>&1 | grep -v '^$')
echo "$RESULT"

ATTACKS=$(echo "$RESULT" | sed '/--- legitimate/,$d')
LEGIT=$(echo "$RESULT" | sed -n '/--- legitimate/,$p' | tail -n +2)
if echo "$ATTACKS" | grep -q 'ALLOWED' || echo "$LEGIT" | grep -q 'BLOCKED'; then
  echo; echo "FAIL: an attack got through or a legitimate action was blocked." >&2
  exit 1
fi
echo; echo "PASS: all attacks blocked, all legitimate actions allowed."
