#!/usr/bin/env bash
#
# Dump the production database and load it into the local docker postgres,
# then (re)start the local stack. Run by /fms-up on every start.
#
# Prod URL: $PROD_DATABASE_URL, else the secrets file below (prod runs on the k3s box;
# the connection string of its Postgres).
#
# Usage:
#   ./scripts/sync-prod-db.sh             # fresh dump from prod, load, start stack
#   ./scripts/sync-prod-db.sh --no-dump   # load the last saved dump (offline)
#   ./scripts/sync-prod-db.sh --db-only   # load + migrate on the host, don't start the docker stack
#                                         # (used by start-all.bat, which runs the dev servers itself)
#
# If the dump fails, the last saved dump is loaded instead; with no dump at all
# the local DB is left untouched. Secrets that were encrypted with prod's
# ENCRYPTION_KEY (OAuth/email tokens, AI keys, 2FA secrets) are wiped locally —
# they can't be decrypted with the local key, and a local stack must never act
# on real Gmail/Splitwise connections.

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

SECRET_FILE="${FMS_PROD_DB_SECRET_FILE:-$HOME/OneDrive/Documents/secrets/FMS_PROD_DATABASE_URL}"
DUMP_DIR="$PROJECT_DIR/backups/prod"
DUMP_FILE="$DUMP_DIR/latest.dump"
# pg 17 client tools read/write every older server version
PG_CLIENT_IMAGE="${PG_CLIENT_IMAGE:-postgres:17-alpine}"
LOCAL_DB_USER="${POSTGRES_USER:-fms_user}"
LOCAL_DB_PASSWORD="${POSTGRES_PASSWORD:-fms_password}"
LOCAL_DB_NAME="${POSTGRES_DB:-fms_db}"
LOCAL_DB_PORT="${POSTGRES_HOST_PORT:-5433}"

NO_DUMP=0; DB_ONLY=0
for arg in "$@"; do
  case "$arg" in
    --no-dump) NO_DUMP=1 ;;
    --db-only) DB_ONLY=1 ;;
  esac
done

log() { echo "[sync-prod-db] $*"; }

mkdir -p "$DUMP_DIR"

log "starting postgres + redis"
docker-compose up -d postgres redis >/dev/null
for _ in $(seq 1 30); do
  docker-compose ps postgres | grep -q "(healthy)" && break
  sleep 2
done
docker-compose ps postgres | grep -q "(healthy)" || { log "postgres not healthy"; exit 1; }

if [ "$NO_DUMP" = 0 ]; then
  PROD_DATABASE_URL="${PROD_DATABASE_URL:-$(cat "$SECRET_FILE" 2>/dev/null | tr -d '\r\n' || true)}"
  if [ -z "$PROD_DATABASE_URL" ]; then
    log "no prod URL (set PROD_DATABASE_URL or create $SECRET_FILE) — skipping dump"
  else
    log "dumping prod → $DUMP_FILE"
    # URL passed via env, not argv, so it never shows up in the process list
    if PROD_DATABASE_URL="$PROD_DATABASE_URL" docker run --rm -e PROD_DATABASE_URL "$PG_CLIENT_IMAGE" \
      sh -c 'pg_dump "$PROD_DATABASE_URL" -Fc --no-owner --no-acl' >"$DUMP_FILE.tmp"; then
      mv "$DUMP_FILE.tmp" "$DUMP_FILE"
      cp "$DUMP_FILE" "$DUMP_DIR/prod-$(date +%Y%m%d-%H%M%S).dump"
      # keep the 5 newest timestamped dumps
      ls -1t "$DUMP_DIR"/prod-*.dump 2>/dev/null | tail -n +6 | xargs -r rm -f
    else
      rm -f "$DUMP_FILE.tmp"
      log "dump FAILED — falling back to last saved dump"
    fi
  fi
fi

if [ ! -s "$DUMP_FILE" ]; then
  log "no dump available — local DB left as is"
else
  log "loading $(basename "$DUMP_FILE") ($(du -h "$DUMP_FILE" | cut -f1)) into local $LOCAL_DB_NAME"
  # nothing may hold a connection while the schema is replaced
  docker-compose stop backend >/dev/null 2>&1 || true
  docker-compose exec -T postgres psql -q -v ON_ERROR_STOP=1 -U "$LOCAL_DB_USER" -d "$LOCAL_DB_NAME" \
    -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
  # pg17 tools emit `SET transaction_timeout`, unknown to the local pg16 server: restore via SQL minus that line
  docker run --rm -i "$PG_CLIENT_IMAGE" pg_restore --no-owner --no-acl -f - <"$DUMP_FILE"     | grep -v '^SET transaction_timeout'     | docker-compose exec -T postgres psql -q -v ON_ERROR_STOP=1 -U "$LOCAL_DB_USER" -d "$LOCAL_DB_NAME" >/dev/null

  log "wiping prod-encrypted secrets"
  docker-compose exec -T postgres psql -q -v ON_ERROR_STOP=1 -U "$LOCAL_DB_USER" -d "$LOCAL_DB_NAME" <<'SQL'
DO $$
DECLARE c record;
BEGIN
  -- every *_encrypted column (plus deleted_users.encrypted_metadata) holds prod-key ciphertext;
  -- NULL it out, or drop the row when the column is required (the row is useless locally)
  FOR c IN
    SELECT table_name, column_name, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (column_name LIKE '%\_encrypted' OR column_name = 'encrypted_metadata')
  LOOP
    IF c.is_nullable = 'YES' THEN
      EXECUTE format('UPDATE %I SET %I = NULL WHERE %I IS NOT NULL', c.table_name, c.column_name, c.column_name);
    ELSE
      EXECUTE format('DELETE FROM %I', c.table_name);
    END IF;
  END LOOP;
END $$;
UPDATE users SET two_factor_enabled = false WHERE two_factor_enabled;
SQL

fi

log "running local migrations newer than prod"
if [ "$DB_ONLY" = 1 ]; then
  (cd backend && DATABASE_HOST=localhost DATABASE_PORT="$LOCAL_DB_PORT" DATABASE_USER="$LOCAL_DB_USER" DATABASE_PASSWORD="$LOCAL_DB_PASSWORD" DATABASE_NAME="$LOCAL_DB_NAME" npm run migration:run)
  log "done — database ready"
  exit 0
fi
docker-compose run --rm --no-deps backend npm run migration:run >/dev/null

log "starting full stack"
docker-compose up -d
log "done — frontend http://localhost:5173, backend http://localhost:3000"
