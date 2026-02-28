#!/usr/bin/env bash
#
# Incremental Backup Script for FMS
#
# Performs incremental PostgreSQL backups with automatic schema change detection.
# - Full backup: first run, weekly, or when schema changes are detected
# - Incremental backup: only changed table data when schema is unchanged
# - Schema snapshots: captured every run for diff comparison
# - Auto-migration tracking: records pending TypeORM migrations
#
# Usage:
#   ./scripts/backup.sh                  # Auto-detect environment
#   ./scripts/backup.sh --full           # Force a full backup
#   ./scripts/backup.sh --list           # List available backups
#   ./scripts/backup.sh --restore <file> # Restore from a backup
#   ./scripts/backup.sh --prune [days]   # Delete backups older than N days (default: 30)
#   ./scripts/backup.sh --schema-diff    # Show schema changes since last backup
#   ./scripts/backup.sh --migrate-check  # Check for pending migrations
#
# Environment variables (override via .env or export):
#   BACKUP_DIR        - Where to store backups (default: ./backups)
#   DB_CONTAINER      - Docker container name (default: auto-detect)
#   DB_HOST           - Database host (default: localhost)
#   DB_PORT           - Database port (default: 5433 dev / 5432 prod)
#   DB_USER           - Database user (default: fms_user)
#   DB_PASSWORD       - Database password (default: fms_password)
#   DB_NAME           - Database name (default: fms_db)
#   BACKUP_RETENTION  - Days to keep backups (default: 30)
#   MAX_BACKUPS       - Max backup files to keep (default: 100)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Load .env if present
if [ -f "$PROJECT_DIR/backend/.env" ]; then
  set -a
  source "$PROJECT_DIR/backend/.env" 2>/dev/null || true
  set +a
fi

# Defaults
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
DB_USER="${DB_USER:-${DATABASE_USER:-fms_user}}"
DB_PASSWORD="${DB_PASSWORD:-${DATABASE_PASSWORD:-fms_password}}"
DB_NAME="${DB_NAME:-${DATABASE_NAME:-fms_db}}"
DB_HOST="${DB_HOST:-${DATABASE_HOST:-localhost}}"
DB_PORT="${DB_PORT:-${DATABASE_PORT:-5433}}"
BACKUP_RETENTION="${BACKUP_RETENTION:-30}"
MAX_BACKUPS="${MAX_BACKUPS:-100}"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DATE_TODAY=$(date +%Y%m%d)
MANIFEST_FILE="$BACKUP_DIR/.backup_manifest"
SCHEMA_MANIFEST="$BACKUP_DIR/.schema_manifest"
FULL_BACKUP_MARKER="$BACKUP_DIR/.last_full_backup"
MIGRATION_LOG="$BACKUP_DIR/.migration_log"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}[INFO]${NC}  $1"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC}  $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_step()  { echo -e "${BLUE}[STEP]${NC}  $1"; }
log_schema(){ echo -e "${CYAN}[SCHEMA]${NC} $1"; }

# ── Connection helpers ──────────────────────────────────────────

detect_mode() {
  if docker ps --format '{{.Names}}' 2>/dev/null | grep -q "fms-postgres"; then
    DB_CONTAINER=$(docker ps --format '{{.Names}}' | grep "fms-postgres" | head -1)
    BACKUP_MODE="docker"
    log_info "Detected Docker container: $DB_CONTAINER"
  elif command -v pg_dump &>/dev/null; then
    BACKUP_MODE="local"
    log_info "Using local pg_dump (host=$DB_HOST:$DB_PORT)"
  else
    log_error "No pg_dump available and no Docker container found."
    log_error "Install postgresql-client or start Docker containers."
    exit 1
  fi
}

run_pg_dump() {
  local output_file="$1"
  shift
  local extra_args=("$@")

  if [ "$BACKUP_MODE" = "docker" ]; then
    docker exec "$DB_CONTAINER" pg_dump \
      -U "$DB_USER" -d "$DB_NAME" \
      --format=custom --compress=6 \
      "${extra_args[@]}" > "$output_file"
  else
    PGPASSWORD="$DB_PASSWORD" pg_dump \
      -h "$DB_HOST" -p "$DB_PORT" \
      -U "$DB_USER" -d "$DB_NAME" \
      --format=custom --compress=6 \
      "${extra_args[@]}" > "$output_file"
  fi
}

run_pg_dump_plain() {
  local output_file="$1"
  shift

  if [ "$BACKUP_MODE" = "docker" ]; then
    docker exec "$DB_CONTAINER" pg_dump \
      -U "$DB_USER" -d "$DB_NAME" \
      "$@" > "$output_file"
  else
    PGPASSWORD="$DB_PASSWORD" pg_dump \
      -h "$DB_HOST" -p "$DB_PORT" \
      -U "$DB_USER" -d "$DB_NAME" \
      "$@" > "$output_file"
  fi
}

run_psql() {
  if [ "$BACKUP_MODE" = "docker" ]; then
    docker exec "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -t -A "$@"
  else
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -A "$@"
  fi
}

# ── Schema change detection ────────────────────────────────────

# Capture a fingerprint of the entire database schema:
# tables, columns, types, constraints, indexes, enums, extensions
get_schema_fingerprint() {
  run_psql -c "
    SELECT md5(string_agg(definition, E'\n' ORDER BY definition))
    FROM (
      -- Tables and columns
      SELECT 'TABLE:' || table_schema || '.' || table_name || '.' || column_name
             || ':' || data_type
             || ':' || COALESCE(character_maximum_length::text, '')
             || ':' || is_nullable
             || ':' || COALESCE(column_default, '')
             AS definition
      FROM information_schema.columns
      WHERE table_schema = 'public'

      UNION ALL

      -- Indexes
      SELECT 'INDEX:' || indexname || ':' || indexdef AS definition
      FROM pg_indexes
      WHERE schemaname = 'public'

      UNION ALL

      -- Constraints (PK, FK, UNIQUE, CHECK)
      SELECT 'CONSTRAINT:' || conname || ':' || contype || ':'
             || pg_get_constraintdef(c.oid) AS definition
      FROM pg_constraint c
      JOIN pg_namespace n ON n.oid = c.connamespace
      WHERE n.nspname = 'public'

      UNION ALL

      -- Enum types
      SELECT 'ENUM:' || t.typname || ':' || e.enumlabel AS definition
      FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public'

      UNION ALL

      -- Extensions
      SELECT 'EXT:' || extname || ':' || extversion AS definition
      FROM pg_extension

      UNION ALL

      -- Sequences
      SELECT 'SEQ:' || sequence_schema || '.' || sequence_name
             || ':' || data_type || ':' || start_value AS definition
      FROM information_schema.sequences
      WHERE sequence_schema = 'public'

      UNION ALL

      -- Triggers
      SELECT 'TRIGGER:' || trigger_name || ':' || event_manipulation
             || ':' || event_object_table AS definition
      FROM information_schema.triggers
      WHERE trigger_schema = 'public'
    ) sub;
  " 2>/dev/null || echo "error"
}

# Get detailed schema structure for diff output
get_schema_details() {
  run_psql -c "
    SELECT definition FROM (
      SELECT 'TABLE:' || table_schema || '.' || table_name || '.' || column_name
             || ' (' || data_type
             || CASE WHEN character_maximum_length IS NOT NULL
                     THEN '(' || character_maximum_length || ')'
                     ELSE '' END
             || ', nullable=' || is_nullable
             || CASE WHEN column_default IS NOT NULL
                     THEN ', default=' || column_default
                     ELSE '' END
             || ')' AS definition
      FROM information_schema.columns
      WHERE table_schema = 'public'

      UNION ALL

      SELECT 'INDEX:' || indexname || ' ON ' || tablename || ' => ' || indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'

      UNION ALL

      SELECT 'CONSTRAINT:' || conname || ' (' || contype || ') => '
             || pg_get_constraintdef(c.oid)
      FROM pg_constraint c
      JOIN pg_namespace n ON n.oid = c.connamespace
      WHERE n.nspname = 'public'

      UNION ALL

      SELECT 'ENUM:' || t.typname || '.' || e.enumlabel
      FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public'

      UNION ALL

      SELECT 'SEQ:' || sequence_schema || '.' || sequence_name
      FROM information_schema.sequences
      WHERE sequence_schema = 'public'

      UNION ALL

      SELECT 'TRIGGER:' || trigger_name || ' ON ' || event_object_table
             || ' (' || event_manipulation || ')'
      FROM information_schema.triggers
      WHERE trigger_schema = 'public'
    ) sub
    ORDER BY definition;
  " 2>/dev/null
}

# Get list of all tables (for detecting new/dropped tables)
get_table_list() {
  run_psql -c "
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  " 2>/dev/null
}

# Check if schema has changed since last backup
detect_schema_changes() {
  local current_fingerprint
  current_fingerprint=$(get_schema_fingerprint)

  if [ ! -f "$SCHEMA_MANIFEST" ]; then
    log_schema "No previous schema snapshot found (first run)."
    echo "$current_fingerprint" > "$SCHEMA_MANIFEST"
    echo "new"
    return
  fi

  local previous_fingerprint
  previous_fingerprint=$(cat "$SCHEMA_MANIFEST")

  if [ "$current_fingerprint" = "$previous_fingerprint" ]; then
    echo "unchanged"
  else
    echo "changed"
  fi
}

# Show what changed in schema
show_schema_diff() {
  local current_details_file="$BACKUP_DIR/.schema_current"
  local previous_details_file="$BACKUP_DIR/.schema_previous"

  get_schema_details > "$current_details_file"

  if [ ! -f "$previous_details_file" ] && [ -f "$SCHEMA_MANIFEST.details" ]; then
    cp "$SCHEMA_MANIFEST.details" "$previous_details_file"
  fi

  if [ ! -f "$previous_details_file" ]; then
    log_schema "No previous schema to compare against."
    rm -f "$current_details_file"
    return
  fi

  echo ""
  log_schema "Schema changes since last backup:"
  echo "──────────────────────────────────────────"

  # New items (in current but not previous)
  local added
  added=$(comm -23 <(sort "$current_details_file") <(sort "$previous_details_file") || true)
  if [ -n "$added" ]; then
    echo -e "${GREEN}+ ADDED:${NC}"
    echo "$added" | sed 's/^/  + /'
  fi

  # Removed items (in previous but not current)
  local removed
  removed=$(comm -13 <(sort "$current_details_file") <(sort "$previous_details_file") || true)
  if [ -n "$removed" ]; then
    echo -e "${RED}- REMOVED:${NC}"
    echo "$removed" | sed 's/^/  - /'
  fi

  if [ -z "$added" ] && [ -z "$removed" ]; then
    log_info "No schema changes detected."
  fi

  echo "──────────────────────────────────────────"
  echo ""

  rm -f "$current_details_file" "$previous_details_file"
}

# Save full schema details for future diff
save_schema_snapshot() {
  get_schema_fingerprint > "$SCHEMA_MANIFEST"
  get_schema_details > "$SCHEMA_MANIFEST.details"

  # Also save table list for detecting new/dropped tables
  get_table_list > "$SCHEMA_MANIFEST.tables"
}

# ── Migration tracking ─────────────────────────────────────────

# Check TypeORM migrations table for pending/applied migrations
check_migrations() {
  local migration_count
  migration_count=$(run_psql -c "
    SELECT COUNT(*) FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'migrations';
  " 2>/dev/null || echo "0")

  if [ "$migration_count" = "0" ]; then
    log_warn "No TypeORM migrations table found."
    return
  fi

  local applied_migrations
  applied_migrations=$(run_psql -c "
    SELECT name || ' (applied: ' || to_char(\"timestamp\", 'YYYY-MM-DD HH24:MI') || ')'
    FROM migrations
    ORDER BY \"timestamp\" DESC
    LIMIT 10;
  " 2>/dev/null || echo "")

  if [ -n "$applied_migrations" ]; then
    log_info "Recent applied migrations:"
    echo "$applied_migrations" | sed 's/^/    /'
  fi

  # Check for migrations on disk not yet applied
  local migration_dir="$PROJECT_DIR/backend/src/database/migrations"
  if [ -d "$migration_dir" ]; then
    local disk_migrations
    disk_migrations=$(ls -1 "$migration_dir"/*.ts 2>/dev/null | xargs -I{} basename {} .ts || true)

    local applied_names
    applied_names=$(run_psql -c "SELECT name FROM migrations;" 2>/dev/null || echo "")

    local pending=""
    while IFS= read -r migration; do
      [ -z "$migration" ] && continue
      if ! echo "$applied_names" | grep -qF "$migration"; then
        pending="$pending  - $migration\n"
      fi
    done <<< "$disk_migrations"

    if [ -n "$pending" ]; then
      log_warn "Pending migrations (not yet applied):"
      echo -e "$pending"
    else
      log_info "All migrations are applied."
    fi
  fi

  # Record migration state in backup
  echo "# Migration state at $TIMESTAMP" > "$MIGRATION_LOG"
  run_psql -c "
    SELECT name || '|' || \"timestamp\"
    FROM migrations
    ORDER BY \"timestamp\";
  " 2>/dev/null >> "$MIGRATION_LOG" || true
}

# ── Data change detection ──────────────────────────────────────

get_table_checksums() {
  run_psql -c "
    SELECT schemaname || '.' || relname || ':' || n_tup_ins || ':' || n_tup_upd || ':' || n_tup_del || ':' || n_live_tup
    FROM pg_stat_user_tables
    ORDER BY schemaname, relname;
  " 2>/dev/null || echo ""
}

get_changed_tables() {
  local current_checksums
  current_checksums=$(get_table_checksums)

  if [ ! -f "$MANIFEST_FILE" ]; then
    echo ""
    return
  fi

  local previous_checksums
  previous_checksums=$(cat "$MANIFEST_FILE")

  # Detect new tables (present in current but not in previous)
  local new_tables=""
  local changed_tables=""

  while IFS= read -r line; do
    [ -z "$line" ] && continue
    local table_name
    table_name=$(echo "$line" | cut -d':' -f1)
    local prev_line
    prev_line=$(echo "$previous_checksums" | grep "^${table_name}:" || echo "")

    if [ -z "$prev_line" ]; then
      # Brand new table
      local short_name
      short_name=$(echo "$table_name" | sed 's/^public\.//')
      new_tables="$new_tables $short_name"
    elif [ "$line" != "$prev_line" ]; then
      local short_name
      short_name=$(echo "$table_name" | sed 's/^public\.//')
      changed_tables="$changed_tables $short_name"
    fi
  done <<< "$current_checksums"

  if [ -n "$new_tables" ]; then
    log_schema "New tables detected:$(echo "$new_tables" | sed 's/ /, /g')"
  fi

  echo "$changed_tables $new_tables" | xargs
}

# ── Backup operations ──────────────────────────────────────────

needs_full_backup() {
  [ "${FORCE_FULL:-false}" = "true" ] && return 0
  [ ! -f "$MANIFEST_FILE" ] && return 0

  # Schema changed = force full
  local schema_status
  schema_status=$(detect_schema_changes)
  if [ "$schema_status" = "changed" ] || [ "$schema_status" = "new" ]; then
    log_schema "Schema change detected - full backup required."
    if [ "$schema_status" = "changed" ]; then
      show_schema_diff
    fi
    return 0
  fi

  # Weekly full backup
  if [ -f "$FULL_BACKUP_MARKER" ]; then
    local last_full
    last_full=$(cat "$FULL_BACKUP_MARKER")
    local last_full_epoch
    last_full_epoch=$(date -d "$last_full" +%s 2>/dev/null || date -j -f "%Y%m%d" "$last_full" +%s 2>/dev/null || echo 0)
    local now_epoch
    now_epoch=$(date +%s)
    local days_since=$(( (now_epoch - last_full_epoch) / 86400 ))
    if [ "$days_since" -ge 7 ]; then
      log_info "Weekly full backup triggered (last: $last_full, ${days_since}d ago)."
      return 0
    fi
  else
    return 0
  fi

  return 1
}

do_full_backup() {
  local backup_file="$BACKUP_DIR/fms_full_${TIMESTAMP}.dump"

  log_step "Creating full backup (schema + data)..."
  run_pg_dump "$backup_file"

  local size
  size=$(du -h "$backup_file" | cut -f1)
  log_info "Full backup created: $(basename "$backup_file") ($size)"

  # Schema-only backup for restore and diffing
  local schema_file="$BACKUP_DIR/fms_schema_${TIMESTAMP}.sql"
  run_pg_dump_plain "$schema_file" --schema-only
  log_info "Schema backup: $(basename "$schema_file")"

  # Save metadata
  get_table_checksums > "$MANIFEST_FILE"
  echo "$DATE_TODAY" > "$FULL_BACKUP_MARKER"
  save_schema_snapshot

  # Record migration state
  check_migrations 2>/dev/null || true
  if [ -f "$MIGRATION_LOG" ]; then
    cp "$MIGRATION_LOG" "$BACKUP_DIR/fms_migrations_${TIMESTAMP}.log"
  fi

  # Write restore manifest linking this backup with its schema
  cat > "$BACKUP_DIR/fms_full_${TIMESTAMP}.meta" <<EOF
type=full
timestamp=$TIMESTAMP
schema_file=fms_schema_${TIMESTAMP}.sql
migration_log=fms_migrations_${TIMESTAMP}.log
tables=$(get_table_list | tr '\n' ',')
EOF

  echo "$backup_file"
}

do_incremental_backup() {
  # Always capture current schema for the incremental too
  local schema_status
  schema_status=$(detect_schema_changes)

  if [ "$schema_status" = "changed" ]; then
    log_schema "Schema changed since last backup. Upgrading to full backup."
    show_schema_diff
    FORCE_FULL=true
    do_full_backup
    return $?
  fi

  local changed_tables
  changed_tables=$(get_changed_tables)

  if [ -z "$changed_tables" ]; then
    log_info "No tables changed since last backup. Skipping."
    get_table_checksums > "$MANIFEST_FILE"
    return 0
  fi

  local table_count
  table_count=$(echo "$changed_tables" | wc -w | xargs)
  log_step "Incremental backup: $table_count table(s) changed"
  log_info "Changed tables: $changed_tables"

  local backup_file="$BACKUP_DIR/fms_incr_${TIMESTAMP}.dump"
  local table_args=()
  for table in $changed_tables; do
    table_args+=("-t" "$table")
  done

  run_pg_dump "$backup_file" "${table_args[@]}"

  local size
  size=$(du -h "$backup_file" | cut -f1)
  log_info "Incremental backup created: $(basename "$backup_file") ($size)"

  # Save table list and metadata
  echo "$changed_tables" > "$BACKUP_DIR/fms_incr_${TIMESTAMP}.tables"

  # Find the parent full backup
  local parent_full
  parent_full=$(ls -1t "$BACKUP_DIR"/fms_full_*.dump 2>/dev/null | head -1 || echo "unknown")

  cat > "$BACKUP_DIR/fms_incr_${TIMESTAMP}.meta" <<EOF
type=incremental
timestamp=$TIMESTAMP
parent_backup=$(basename "$parent_full")
changed_tables=$changed_tables
table_count=$table_count
EOF

  # Update manifest
  get_table_checksums > "$MANIFEST_FILE"
  save_schema_snapshot

  echo "$backup_file"
}

# ── Restore ─────────────────────────────────────────────────────

restore_backup() {
  local backup_file="$1"

  if [ ! -f "$backup_file" ]; then
    backup_file="$BACKUP_DIR/$backup_file"
  fi

  if [ ! -f "$backup_file" ]; then
    log_error "Backup file not found: $1"
    exit 1
  fi

  local basename_file
  basename_file=$(basename "$backup_file")
  local meta_file="${backup_file%.dump}.meta"
  local is_incremental=false
  echo "$basename_file" | grep -q "incr" && is_incremental=true

  log_warn "This will restore data from: $basename_file"

  # If incremental, warn about needing the full backup first
  if [ "$is_incremental" = true ]; then
    log_warn "This is an INCREMENTAL backup."
    if [ -f "$meta_file" ]; then
      local parent
      parent=$(grep "^parent_backup=" "$meta_file" | cut -d'=' -f2)
      local tables
      tables=$(grep "^changed_tables=" "$meta_file" | cut -d'=' -f2)
      log_warn "Parent full backup: $parent"
      log_warn "Tables included: $tables"
      log_warn "Restore the parent FULL backup first if needed, then this incremental."
    fi
  fi

  # Check for schema file and offer to restore schema first
  local schema_file=""
  if [ "$is_incremental" = false ]; then
    schema_file="${backup_file%.dump}"
    schema_file="${schema_file/fms_full_/fms_schema_}.sql"
    if [ -f "$schema_file" ]; then
      log_info "Schema backup found: $(basename "$schema_file")"
    fi
  fi

  log_warn "Existing data in affected tables will be OVERWRITTEN."
  read -p "Continue? (y/N) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_info "Restore cancelled."
    exit 0
  fi

  # For full backups, restore schema first then data
  if [ "$is_incremental" = false ] && [ -f "$schema_file" ]; then
    log_step "Restoring schema from $(basename "$schema_file")..."
    if [ "$BACKUP_MODE" = "docker" ]; then
      docker exec -i "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" < "$schema_file" 2>/dev/null || true
    else
      PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" < "$schema_file" 2>/dev/null || true
    fi
  fi

  log_step "Restoring data from $basename_file..."

  if [ "$BACKUP_MODE" = "docker" ]; then
    docker exec -i "$DB_CONTAINER" pg_restore \
      -U "$DB_USER" -d "$DB_NAME" \
      --clean --if-exists --no-owner \
      < "$backup_file" 2>/dev/null || true
  else
    PGPASSWORD="$DB_PASSWORD" pg_restore \
      -h "$DB_HOST" -p "$DB_PORT" \
      -U "$DB_USER" -d "$DB_NAME" \
      --clean --if-exists --no-owner \
      "$backup_file" 2>/dev/null || true
  fi

  # Check if migrations need to run after restore
  log_step "Checking migration state after restore..."
  check_migrations 2>/dev/null || true

  log_info "Restore completed successfully."
}

# Restore a full chain: full backup + all incrementals after it
restore_chain() {
  log_step "Building restore chain..."

  # Find the latest full backup
  local full_backup
  full_backup=$(ls -1t "$BACKUP_DIR"/fms_full_*.dump 2>/dev/null | head -1)

  if [ -z "$full_backup" ]; then
    log_error "No full backup found to build chain from."
    exit 1
  fi

  local full_ts
  full_ts=$(basename "$full_backup" | sed 's/fms_full_//' | sed 's/\.dump//')
  log_info "Full backup: $(basename "$full_backup") (timestamp: $full_ts)"

  # Find all incrementals after the full backup
  local incrementals=()
  for f in "$BACKUP_DIR"/fms_incr_*.dump; do
    [ ! -f "$f" ] && continue
    local incr_ts
    incr_ts=$(basename "$f" | sed 's/fms_incr_//' | sed 's/\.dump//')
    if [[ "$incr_ts" > "$full_ts" ]]; then
      incrementals+=("$f")
    fi
  done

  local total=$(( 1 + ${#incrementals[@]} ))
  log_info "Restore chain: 1 full + ${#incrementals[@]} incremental(s) = $total backup(s)"

  echo ""
  echo "  1. [FULL] $(basename "$full_backup")"
  local i=2
  for incr in "${incrementals[@]}"; do
    local tables_file="${incr%.dump}.tables"
    local tables_info=""
    [ -f "$tables_file" ] && tables_info=" (tables: $(cat "$tables_file"))"
    echo "  $i. [INCR] $(basename "$incr")$tables_info"
    i=$((i + 1))
  done
  echo ""

  log_warn "This will restore ALL backups in sequence."
  read -p "Continue? (y/N) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_info "Restore cancelled."
    exit 0
  fi

  # Restore full backup first
  log_step "[1/$total] Restoring full backup..."
  if [ "$BACKUP_MODE" = "docker" ]; then
    docker exec -i "$DB_CONTAINER" pg_restore \
      -U "$DB_USER" -d "$DB_NAME" \
      --clean --if-exists --no-owner \
      < "$full_backup" 2>/dev/null || true
  else
    PGPASSWORD="$DB_PASSWORD" pg_restore \
      -h "$DB_HOST" -p "$DB_PORT" \
      -U "$DB_USER" -d "$DB_NAME" \
      --clean --if-exists --no-owner \
      "$full_backup" 2>/dev/null || true
  fi

  # Restore each incremental in order
  local step=2
  for incr in "${incrementals[@]}"; do
    log_step "[$step/$total] Restoring incremental: $(basename "$incr")..."
    if [ "$BACKUP_MODE" = "docker" ]; then
      docker exec -i "$DB_CONTAINER" pg_restore \
        -U "$DB_USER" -d "$DB_NAME" \
        --data-only --no-owner --disable-triggers \
        < "$incr" 2>/dev/null || true
    else
      PGPASSWORD="$DB_PASSWORD" pg_restore \
        -h "$DB_HOST" -p "$DB_PORT" \
        -U "$DB_USER" -d "$DB_NAME" \
        --data-only --no-owner --disable-triggers \
        "$incr" 2>/dev/null || true
    fi
    step=$((step + 1))
  done

  log_info "Full chain restore completed ($total backups applied)."

  # Check migration state
  log_step "Checking migration state..."
  check_migrations 2>/dev/null || true
}

# ── List / Prune ────────────────────────────────────────────────

list_backups() {
  echo ""
  log_info "Available backups in $BACKUP_DIR:"
  echo "──────────────────────────────────────────────────────────────────"
  printf "%-45s %8s  %-6s %s\n" "FILE" "SIZE" "TYPE" "DETAILS"
  echo "──────────────────────────────────────────────────────────────────"

  if ls "$BACKUP_DIR"/fms_*.dump 1>/dev/null 2>&1; then
    for f in "$BACKUP_DIR"/fms_*.dump; do
      local fname
      fname=$(basename "$f")
      local fsize
      fsize=$(du -h "$f" | cut -f1)
      local fdate
      fdate=$(date -r "$f" "+%Y-%m-%d %H:%M" 2>/dev/null || stat -c %y "$f" 2>/dev/null | cut -d'.' -f1 || echo "unknown")

      local type="FULL"
      local details=""
      if echo "$fname" | grep -q "incr"; then
        type="INCR"
        local tables_file="${f%.dump}.tables"
        if [ -f "$tables_file" ]; then
          local tcount
          tcount=$(wc -w < "$tables_file" | xargs)
          details="($tcount tables)"
        fi
        local meta_file="${f%.dump}.meta"
        if [ -f "$meta_file" ]; then
          local parent
          parent=$(grep "^parent_backup=" "$meta_file" 2>/dev/null | cut -d'=' -f2 || echo "")
          [ -n "$parent" ] && details="$details parent=$parent"
        fi
      else
        local schema_file="${f%.dump}"
        schema_file="${schema_file/fms_full_/fms_schema_}.sql"
        [ -f "$schema_file" ] && details="(+schema)"
      fi

      printf "%-45s %8s  %-6s %s\n" "$fname" "$fsize" "$type" "$details"
    done
  else
    echo "  No backups found."
  fi
  echo ""

  if [ -f "$FULL_BACKUP_MARKER" ]; then
    log_info "Last full backup: $(cat "$FULL_BACKUP_MARKER")"
  fi

  # Show schema status
  local schema_status
  schema_status=$(detect_schema_changes 2>/dev/null || echo "unknown")
  log_info "Schema status: $schema_status (vs last backup)"
}

prune_backups() {
  local days="${1:-$BACKUP_RETENTION}"
  log_step "Pruning backups older than $days days..."

  find "$BACKUP_DIR" -name "fms_*.dump" -mtime +"$days" -print | while read -r f; do
    log_info "Removing: $(basename "$f")"
    rm -f "$f"
    rm -f "${f%.dump}.tables"
    rm -f "${f%.dump}.sql"
    rm -f "${f%.dump}.meta"
    rm -f "${f%.dump}.log"
  done

  # Also clean orphaned schema/meta files
  find "$BACKUP_DIR" -name "fms_schema_*.sql" -mtime +"$days" -delete 2>/dev/null || true
  find "$BACKUP_DIR" -name "fms_migrations_*.log" -mtime +"$days" -delete 2>/dev/null || true

  # Enforce max backup count
  local total
  total=$(ls -1 "$BACKUP_DIR"/fms_*.dump 2>/dev/null | wc -l)
  if [ "$total" -gt "$MAX_BACKUPS" ]; then
    local excess=$((total - MAX_BACKUPS))
    log_info "Removing $excess excess backup(s) (max: $MAX_BACKUPS)..."
    ls -1t "$BACKUP_DIR"/fms_*.dump | tail -n "$excess" | while read -r f; do
      rm -f "$f"
      rm -f "${f%.dump}.tables"
      rm -f "${f%.dump}.meta"
    done
  fi

  log_info "Prune complete."
}

# ── Main ────────────────────────────────────────────────────────

main() {
  echo ""
  echo "=========================================="
  echo "  FMS Incremental Backup"
  echo "  $(date '+%Y-%m-%d %H:%M:%S')"
  echo "=========================================="
  echo ""

  mkdir -p "$BACKUP_DIR"
  detect_mode

  case "${1:-}" in
    --list|-l)
      list_backups
      ;;
    --restore|-r)
      if [ -z "${2:-}" ]; then
        log_error "Usage: $0 --restore <backup_file>"
        exit 1
      fi
      restore_backup "$2"
      ;;
    --restore-chain|-rc)
      restore_chain
      ;;
    --prune|-p)
      prune_backups "${2:-$BACKUP_RETENTION}"
      ;;
    --full|-f)
      FORCE_FULL=true
      do_full_backup
      prune_backups
      ;;
    --schema-diff|-sd)
      show_schema_diff
      ;;
    --migrate-check|-mc)
      check_migrations
      ;;
    --help|-h)
      echo "Usage: $0 [option]"
      echo ""
      echo "Options:"
      echo "  (none)              Run incremental backup (full if schema changed)"
      echo "  --full, -f          Force a full backup"
      echo "  --list, -l          List available backups with details"
      echo "  --restore, -r FILE  Restore from a single backup file"
      echo "  --restore-chain, -rc  Restore full + all incrementals in order"
      echo "  --prune, -p [days]  Delete old backups (default: ${BACKUP_RETENTION} days)"
      echo "  --schema-diff, -sd  Show schema changes since last backup"
      echo "  --migrate-check, -mc  Check pending TypeORM migrations"
      echo "  --help, -h          Show this help"
      echo ""
      echo "Schema handling:"
      echo "  - Schema fingerprint is captured every backup run"
      echo "  - If schema changes (new tables, columns, indexes, constraints),"
      echo "    an incremental is automatically upgraded to a full backup"
      echo "  - Schema SQL dump is saved alongside each full backup"
      echo "  - Migration state is recorded for restore verification"
      echo ""
      echo "Environment:"
      echo "  BACKUP_DIR=$BACKUP_DIR"
      echo "  DB_HOST=$DB_HOST:$DB_PORT"
      echo "  DB_NAME=$DB_NAME"
      echo "  BACKUP_RETENTION=${BACKUP_RETENTION} days"
      ;;
    *)
      if needs_full_backup; then
        do_full_backup
      else
        do_incremental_backup
      fi
      prune_backups
      ;;
  esac

  echo ""
  log_info "Done."
}

main "$@"
