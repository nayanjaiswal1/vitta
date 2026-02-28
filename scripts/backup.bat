@echo off
setlocal enabledelayedexpansion

REM =============================================
REM  FMS Incremental Backup Script (Windows)
REM  With automatic schema change detection
REM =============================================
REM
REM Usage:
REM   scripts\backup.bat                  Auto-detect and run incremental backup
REM   scripts\backup.bat --full           Force a full backup
REM   scripts\backup.bat --list           List available backups
REM   scripts\backup.bat --restore FILE   Restore from a backup
REM   scripts\backup.bat --prune [days]   Delete old backups (default: 30)
REM   scripts\backup.bat --schema-diff    Show schema changes since last backup
REM   scripts\backup.bat --migrate-check  Check pending TypeORM migrations

set "SCRIPT_DIR=%~dp0"
set "PROJECT_DIR=%SCRIPT_DIR%.."

REM Defaults
set "BACKUP_DIR=%PROJECT_DIR%\backups"
set "DB_USER=fms_user"
set "DB_PASSWORD=fms_password"
set "DB_NAME=fms_db"
set "DB_HOST=localhost"
set "DB_PORT=5433"
set "BACKUP_RETENTION=30"
set "MAX_BACKUPS=100"
set "BACKUP_MODE="
set "DB_CONTAINER="
set "FORCE_FULL=false"
set "SCHEMA_CHANGED=false"

REM Load .env if present
if exist "%PROJECT_DIR%\backend\.env" (
    for /f "usebackq tokens=1,* delims==" %%a in ("%PROJECT_DIR%\backend\.env") do (
        set "line=%%a"
        if not "!line:~0,1!"=="#" (
            if "%%a"=="DATABASE_USER" set "DB_USER=%%b"
            if "%%a"=="DATABASE_PASSWORD" set "DB_PASSWORD=%%b"
            if "%%a"=="DATABASE_NAME" set "DB_NAME=%%b"
            if "%%a"=="DATABASE_HOST" set "DB_HOST=%%b"
            if "%%a"=="DATABASE_PORT" set "DB_PORT=%%b"
            if "%%a"=="DB_USER" set "DB_USER=%%b"
            if "%%a"=="DB_PASSWORD" set "DB_PASSWORD=%%b"
            if "%%a"=="DB_NAME" set "DB_NAME=%%b"
        )
    )
)

REM Timestamp
for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /format:list') do set "DT=%%I"
set "TIMESTAMP=%DT:~0,4%%DT:~4,2%%DT:~6,2%_%DT:~8,2%%DT:~10,2%%DT:~12,2%"
set "DATE_TODAY=%DT:~0,4%%DT:~4,2%%DT:~6,2%"

set "MANIFEST_FILE=%BACKUP_DIR%\.backup_manifest"
set "SCHEMA_MANIFEST=%BACKUP_DIR%\.schema_manifest"
set "FULL_BACKUP_MARKER=%BACKUP_DIR%\.last_full_backup"
set "MIGRATION_LOG=%BACKUP_DIR%\.migration_log"

echo.
echo ==========================================
echo   FMS Incremental Backup
echo   %DATE% %TIME%
echo ==========================================
echo.

REM Create backup directory
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

REM Detect mode
call :detect_mode
if %errorlevel% neq 0 exit /b 1

REM Parse arguments
if "%~1"=="" goto :auto_backup
if /i "%~1"=="--full" goto :full_backup
if /i "%~1"=="-f" goto :full_backup
if /i "%~1"=="--list" goto :list_backups
if /i "%~1"=="-l" goto :list_backups
if /i "%~1"=="--restore" goto :restore_backup
if /i "%~1"=="-r" goto :restore_backup
if /i "%~1"=="--restore-chain" goto :restore_chain
if /i "%~1"=="-rc" goto :restore_chain
if /i "%~1"=="--prune" goto :prune_backups
if /i "%~1"=="-p" goto :prune_backups
if /i "%~1"=="--schema-diff" goto :schema_diff
if /i "%~1"=="-sd" goto :schema_diff
if /i "%~1"=="--migrate-check" goto :migrate_check
if /i "%~1"=="-mc" goto :migrate_check
if /i "%~1"=="--help" goto :show_help
if /i "%~1"=="-h" goto :show_help
echo [ERROR] Unknown option: %~1
goto :show_help

REM ── Connection helpers ──────────────────────────────────

:detect_mode
for /f "tokens=*" %%i in ('docker ps --format "{{.Names}}" 2^>nul ^| findstr "fms-postgres"') do (
    set "DB_CONTAINER=%%i"
    set "BACKUP_MODE=docker"
)
if defined DB_CONTAINER (
    echo [INFO]  Detected Docker container: %DB_CONTAINER%
    goto :eof
)
where pg_dump >nul 2>&1
if %errorlevel%==0 (
    set "BACKUP_MODE=local"
    echo [INFO]  Using local pg_dump (host=%DB_HOST%:%DB_PORT%)
    goto :eof
)
echo [ERROR] No pg_dump available and no Docker container found.
echo [ERROR] Install PostgreSQL client tools or start Docker containers.
exit /b 1

REM ── Schema change detection ────────────────────────────

:get_schema_fingerprint
REM Captures an MD5 fingerprint of the entire DB schema
set "SCHEMA_FP_OUT=%~1"
if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% psql -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT md5(string_agg(definition, E'\n' ORDER BY definition)) FROM (SELECT 'TABLE:' || table_schema || '.' || table_name || '.' || column_name || ':' || data_type || ':' || COALESCE(character_maximum_length::text, '') || ':' || is_nullable || ':' || COALESCE(column_default, '') AS definition FROM information_schema.columns WHERE table_schema = 'public' UNION ALL SELECT 'INDEX:' || indexname || ':' || indexdef FROM pg_indexes WHERE schemaname = 'public' UNION ALL SELECT 'CONSTRAINT:' || conname || ':' || contype || ':' || pg_get_constraintdef(c.oid) FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public' UNION ALL SELECT 'ENUM:' || t.typname || ':' || e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' UNION ALL SELECT 'EXT:' || extname || ':' || extversion FROM pg_extension UNION ALL SELECT 'SEQ:' || sequence_schema || '.' || sequence_name || ':' || data_type FROM information_schema.sequences WHERE sequence_schema = 'public' UNION ALL SELECT 'TRIGGER:' || trigger_name || ':' || event_manipulation || ':' || event_object_table FROM information_schema.triggers WHERE trigger_schema = 'public') sub;" > "%SCHEMA_FP_OUT%"
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT md5(string_agg(definition, E'\n' ORDER BY definition)) FROM (SELECT 'TABLE:' || table_schema || '.' || table_name || '.' || column_name || ':' || data_type || ':' || COALESCE(character_maximum_length::text, '') || ':' || is_nullable || ':' || COALESCE(column_default, '') AS definition FROM information_schema.columns WHERE table_schema = 'public' UNION ALL SELECT 'INDEX:' || indexname || ':' || indexdef FROM pg_indexes WHERE schemaname = 'public' UNION ALL SELECT 'CONSTRAINT:' || conname || ':' || contype || ':' || pg_get_constraintdef(c.oid) FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public' UNION ALL SELECT 'ENUM:' || t.typname || ':' || e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' UNION ALL SELECT 'EXT:' || extname || ':' || extversion FROM pg_extension UNION ALL SELECT 'SEQ:' || sequence_schema || '.' || sequence_name || ':' || data_type FROM information_schema.sequences WHERE sequence_schema = 'public' UNION ALL SELECT 'TRIGGER:' || trigger_name || ':' || event_manipulation || ':' || event_object_table FROM information_schema.triggers WHERE trigger_schema = 'public') sub;" > "%SCHEMA_FP_OUT%"
)
goto :eof

:get_schema_details
REM Captures detailed schema for diffing
set "SCHEMA_DET_OUT=%~1"
if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% psql -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT definition FROM (SELECT 'TABLE:' || table_schema || '.' || table_name || '.' || column_name || ' (' || data_type || ', nullable=' || is_nullable || ')' AS definition FROM information_schema.columns WHERE table_schema = 'public' UNION ALL SELECT 'INDEX:' || indexname || ' ON ' || tablename FROM pg_indexes WHERE schemaname = 'public' UNION ALL SELECT 'CONSTRAINT:' || conname || ' (' || contype || ')' FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public' UNION ALL SELECT 'ENUM:' || t.typname || '.' || e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' UNION ALL SELECT 'SEQ:' || sequence_schema || '.' || sequence_name FROM information_schema.sequences WHERE sequence_schema = 'public' UNION ALL SELECT 'TRIGGER:' || trigger_name || ' ON ' || event_object_table FROM information_schema.triggers WHERE trigger_schema = 'public') sub ORDER BY definition;" > "%SCHEMA_DET_OUT%"
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT definition FROM (SELECT 'TABLE:' || table_schema || '.' || table_name || '.' || column_name || ' (' || data_type || ', nullable=' || is_nullable || ')' AS definition FROM information_schema.columns WHERE table_schema = 'public' UNION ALL SELECT 'INDEX:' || indexname || ' ON ' || tablename FROM pg_indexes WHERE schemaname = 'public' UNION ALL SELECT 'CONSTRAINT:' || conname || ' (' || contype || ')' FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public' UNION ALL SELECT 'ENUM:' || t.typname || '.' || e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' UNION ALL SELECT 'SEQ:' || sequence_schema || '.' || sequence_name FROM information_schema.sequences WHERE sequence_schema = 'public' UNION ALL SELECT 'TRIGGER:' || trigger_name || ' ON ' || event_object_table FROM information_schema.triggers WHERE trigger_schema = 'public') sub ORDER BY definition;" > "%SCHEMA_DET_OUT%"
)
goto :eof

:check_schema_changed
set "SCHEMA_CHANGED=false"
set "CURRENT_FP=%BACKUP_DIR%\.schema_fp_current"
call :get_schema_fingerprint "%CURRENT_FP%"

if not exist "%SCHEMA_MANIFEST%" (
    echo [SCHEMA] No previous schema snapshot (first run).
    copy /y "%CURRENT_FP%" "%SCHEMA_MANIFEST%" >nul
    set "SCHEMA_CHANGED=true"
    del "%CURRENT_FP%" 2>nul
    goto :eof
)

fc /b "%CURRENT_FP%" "%SCHEMA_MANIFEST%" >nul 2>&1
if %errorlevel% neq 0 (
    echo [SCHEMA] Schema change detected - full backup required.
    set "SCHEMA_CHANGED=true"
)
del "%CURRENT_FP%" 2>nul
goto :eof

:save_schema_snapshot
call :get_schema_fingerprint "%SCHEMA_MANIFEST%"
call :get_schema_details "%SCHEMA_MANIFEST%.details"
goto :eof

REM ── Migration tracking ─────────────────────────────────

:check_migrations_internal
set "HAS_MIGRATIONS=0"
if "%BACKUP_MODE%"=="docker" (
    for /f "tokens=*" %%c in ('docker exec %DB_CONTAINER% psql -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '\''public'\'' AND table_name = '\''migrations'\'';" 2^>nul') do (
        if "%%c"=="1" set "HAS_MIGRATIONS=1"
    )
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    for /f "tokens=*" %%c in ('psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'migrations';" 2^>nul') do (
        if "%%c"=="1" set "HAS_MIGRATIONS=1"
    )
)

if "%HAS_MIGRATIONS%"=="0" (
    echo [WARN]  No TypeORM migrations table found.
    goto :eof
)

echo [INFO]  Recent applied migrations:
if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% psql -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT '    ' || name FROM migrations ORDER BY timestamp DESC LIMIT 10;" 2>nul
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT '    ' || name FROM migrations ORDER BY timestamp DESC LIMIT 10;" 2>nul
)

REM Save migration log
echo # Migration state at %TIMESTAMP%> "%MIGRATION_LOG%"
if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% psql -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT name || '|' || timestamp FROM migrations ORDER BY timestamp;" 2>nul >> "%MIGRATION_LOG%"
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT name || '|' || timestamp FROM migrations ORDER BY timestamp;" 2>nul >> "%MIGRATION_LOG%"
)
goto :eof

REM ── Auto backup decision ───────────────────────────────

:auto_backup
call :check_needs_full
if "%NEEDS_FULL%"=="true" (
    echo [INFO]  Full backup required.
    goto :full_backup
)
goto :incremental_backup

:check_needs_full
set "NEEDS_FULL=false"

REM No manifest = first run
if not exist "%MANIFEST_FILE%" (
    set "NEEDS_FULL=true"
    goto :eof
)

REM Check schema changes
call :check_schema_changed
if "%SCHEMA_CHANGED%"=="true" (
    set "NEEDS_FULL=true"
    goto :eof
)

REM No full backup marker
if not exist "%FULL_BACKUP_MARKER%" (
    set "NEEDS_FULL=true"
    goto :eof
)

REM Check if 7+ days since last full backup
set /p LAST_FULL=<"%FULL_BACKUP_MARKER%"
set "LAST_MONTH=!LAST_FULL:~4,2!"
set "TODAY_MONTH=%DATE_TODAY:~4,2%"
if not "!LAST_MONTH!"=="%TODAY_MONTH%" (
    set "NEEDS_FULL=true"
    echo [INFO]  Monthly full backup triggered.
    goto :eof
)
set "LAST_DAY=!LAST_FULL:~6,2!"
set "TODAY_DAY=%DATE_TODAY:~6,2%"
set /a "DAY_DIFF=%TODAY_DAY% - !LAST_DAY!"
if %DAY_DIFF% geq 7 (
    set "NEEDS_FULL=true"
    echo [INFO]  Weekly full backup triggered.
)
goto :eof

REM ── Full backup ────────────────────────────────────────

:full_backup
set "BACKUP_FILE=%BACKUP_DIR%\fms_full_%TIMESTAMP%.dump"
echo [STEP]  Creating full backup (schema + data)...

if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% pg_dump -U %DB_USER% -d %DB_NAME% --format=custom --compress=6 > "%BACKUP_FILE%"
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    pg_dump -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --format=custom --compress=6 > "%BACKUP_FILE%"
)
if %errorlevel% neq 0 (
    echo [ERROR] Full backup failed!
    exit /b 1
)
for %%A in ("%BACKUP_FILE%") do echo [INFO]  Full backup created: %%~nxA (%%~zA bytes)

REM Schema-only backup
set "SCHEMA_FILE=%BACKUP_DIR%\fms_schema_%TIMESTAMP%.sql"
if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% pg_dump -U %DB_USER% -d %DB_NAME% --schema-only > "%SCHEMA_FILE%"
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    pg_dump -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --schema-only > "%SCHEMA_FILE%"
)
echo [INFO]  Schema backup saved.

REM Update manifests
call :save_manifest
call :save_schema_snapshot
echo %DATE_TODAY%> "%FULL_BACKUP_MARKER%"

REM Record migration state
call :check_migrations_internal 2>nul
if exist "%MIGRATION_LOG%" copy /y "%MIGRATION_LOG%" "%BACKUP_DIR%\fms_migrations_%TIMESTAMP%.log" >nul

REM Write metadata
(
    echo type=full
    echo timestamp=%TIMESTAMP%
    echo schema_file=fms_schema_%TIMESTAMP%.sql
    echo migration_log=fms_migrations_%TIMESTAMP%.log
) > "%BACKUP_DIR%\fms_full_%TIMESTAMP%.meta"

call :prune_auto
goto :done

REM ── Incremental backup ─────────────────────────────────

:incremental_backup
REM Check schema before incremental
call :check_schema_changed
if "%SCHEMA_CHANGED%"=="true" (
    echo [SCHEMA] Schema changed since last backup. Upgrading to full backup.
    goto :full_backup
)

echo [STEP]  Checking for changed tables...

set "CURRENT_STATS=%BACKUP_DIR%\.current_stats"
call :get_table_stats "%CURRENT_STATS%"

if not exist "%MANIFEST_FILE%" (
    echo [INFO]  No manifest found. Running full backup instead.
    del "%CURRENT_STATS%" 2>nul
    goto :full_backup
)

REM Compare with manifest
fc /b "%CURRENT_STATS%" "%MANIFEST_FILE%" >nul 2>&1
if %errorlevel%==0 (
    echo [INFO]  No tables changed since last backup. Skipping.
    del "%CURRENT_STATS%" 2>nul
    goto :done
)

REM Tables changed - create incremental
set "BACKUP_FILE=%BACKUP_DIR%\fms_incr_%TIMESTAMP%.dump"
echo [STEP]  Changes detected. Creating incremental backup...

if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% pg_dump -U %DB_USER% -d %DB_NAME% --format=custom --compress=6 --data-only > "%BACKUP_FILE%"
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    pg_dump -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --format=custom --compress=6 --data-only > "%BACKUP_FILE%"
)
if %errorlevel% neq 0 (
    echo [ERROR] Incremental backup failed!
    del "%CURRENT_STATS%" 2>nul
    exit /b 1
)
for %%A in ("%BACKUP_FILE%") do echo [INFO]  Incremental backup created: %%~nxA (%%~zA bytes)

REM Find parent full backup for metadata
set "PARENT_FULL=unknown"
for %%f in ("%BACKUP_DIR%\fms_full_*.dump") do set "PARENT_FULL=%%~nxf"

REM Write metadata
(
    echo type=incremental
    echo timestamp=%TIMESTAMP%
    echo parent_backup=%PARENT_FULL%
) > "%BACKUP_DIR%\fms_incr_%TIMESTAMP%.meta"

REM Update manifests
copy /y "%CURRENT_STATS%" "%MANIFEST_FILE%" >nul
del "%CURRENT_STATS%" 2>nul
call :save_schema_snapshot

call :prune_auto
goto :done

REM ── Restore ────────────────────────────────────────────

:restore_backup
if "%~2"=="" (
    echo [ERROR] Usage: %~0 --restore ^<backup_file^>
    exit /b 1
)
set "RESTORE_FILE=%~2"
if not exist "%RESTORE_FILE%" set "RESTORE_FILE=%BACKUP_DIR%\%~2"
if not exist "!RESTORE_FILE!" (
    echo [ERROR] Backup file not found: %~2
    exit /b 1
)

set "IS_INCREMENTAL=false"
echo %~2 | findstr /i "incr" >nul && set "IS_INCREMENTAL=true"

echo [WARN]  This will restore data from: %~nx2
if "%IS_INCREMENTAL%"=="true" (
    echo [WARN]  This is an INCREMENTAL backup.
    if exist "!RESTORE_FILE:.dump=.meta!" (
        for /f "tokens=1,* delims==" %%a in ('findstr "parent_backup" "!RESTORE_FILE:.dump=.meta!"') do echo [WARN]  Parent full backup: %%b
    )
    echo [WARN]  Restore the parent FULL backup first if needed.
)
echo [WARN]  Existing data in affected tables will be OVERWRITTEN.
set /p CONFIRM="Continue? (y/N) "
if /i not "%CONFIRM%"=="y" (
    echo [INFO]  Restore cancelled.
    goto :done
)

REM For full backups, restore schema first
if "%IS_INCREMENTAL%"=="false" (
    set "SCHEMA_RESTORE=%BACKUP_DIR%\fms_schema_%~2"
    set "SCHEMA_RESTORE=!SCHEMA_RESTORE:fms_full_=!"
    set "SCHEMA_RESTORE=!SCHEMA_RESTORE:.dump=.sql!"
    set "SCHEMA_RESTORE=%BACKUP_DIR%\fms_schema_!SCHEMA_RESTORE!"
    REM Try to find matching schema file
    for %%f in ("%BACKUP_DIR%\fms_schema_*.sql") do (
        echo [STEP]  Restoring schema from %%~nxf...
        if "%BACKUP_MODE%"=="docker" (
            docker exec -i %DB_CONTAINER% psql -U %DB_USER% -d %DB_NAME% < "%%f" 2>nul
        ) else (
            set "PGPASSWORD=%DB_PASSWORD%"
            psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% < "%%f" 2>nul
        )
        goto :restore_data
    )
)

:restore_data
echo [STEP]  Restoring data from %~nx2...
if "%BACKUP_MODE%"=="docker" (
    docker exec -i %DB_CONTAINER% pg_restore -U %DB_USER% -d %DB_NAME% --clean --if-exists --no-owner < "!RESTORE_FILE!" 2>nul
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    pg_restore -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --clean --if-exists --no-owner "!RESTORE_FILE!" 2>nul
)

echo [STEP]  Checking migration state after restore...
call :check_migrations_internal 2>nul
echo [INFO]  Restore completed.
goto :done

REM ── Restore chain ──────────────────────────────────────

:restore_chain
echo [STEP]  Building restore chain...

set "FULL_BK="
for %%f in ("%BACKUP_DIR%\fms_full_*.dump") do set "FULL_BK=%%f"

if not defined FULL_BK (
    echo [ERROR] No full backup found.
    exit /b 1
)

echo [INFO]  Full backup: %FULL_BK%

set "INCR_COUNT=0"
for %%f in ("%BACKUP_DIR%\fms_incr_*.dump") do set /a "INCR_COUNT+=1"

echo [INFO]  Found %INCR_COUNT% incremental backup(s).
echo [WARN]  This will restore the full backup + all incrementals.
set /p CONFIRM="Continue? (y/N) "
if /i not "%CONFIRM%"=="y" (
    echo [INFO]  Restore cancelled.
    goto :done
)

echo [STEP]  Restoring full backup...
if "%BACKUP_MODE%"=="docker" (
    docker exec -i %DB_CONTAINER% pg_restore -U %DB_USER% -d %DB_NAME% --clean --if-exists --no-owner < "%FULL_BK%" 2>nul
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    pg_restore -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --clean --if-exists --no-owner "%FULL_BK%" 2>nul
)

for %%f in ("%BACKUP_DIR%\fms_incr_*.dump") do (
    echo [STEP]  Restoring incremental: %%~nxf...
    if "%BACKUP_MODE%"=="docker" (
        docker exec -i %DB_CONTAINER% pg_restore -U %DB_USER% -d %DB_NAME% --data-only --no-owner --disable-triggers < "%%f" 2>nul
    ) else (
        set "PGPASSWORD=%DB_PASSWORD%"
        pg_restore -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% --data-only --no-owner --disable-triggers "%%f" 2>nul
    )
)

echo [STEP]  Checking migration state...
call :check_migrations_internal 2>nul
echo [INFO]  Chain restore completed.
goto :done

REM ── Schema diff ────────────────────────────────────────

:schema_diff
set "CUR_DET=%BACKUP_DIR%\.schema_current_det"
call :get_schema_details "%CUR_DET%"

if not exist "%SCHEMA_MANIFEST%.details" (
    echo [SCHEMA] No previous schema to compare against.
    del "%CUR_DET%" 2>nul
    goto :done
)

echo.
echo [SCHEMA] Schema changes since last backup:
echo ------------------------------------------

REM Simple comparison using fc
fc "%CUR_DET%" "%SCHEMA_MANIFEST%.details" 2>nul
if %errorlevel%==0 (
    echo [INFO]  No schema changes detected.
) else (
    echo.
    echo [INFO]  Differences shown above.
)

echo ------------------------------------------
del "%CUR_DET%" 2>nul
goto :done

REM ── Migration check ────────────────────────────────────

:migrate_check
call :check_migrations_internal
goto :done

REM ── Helper functions ───────────────────────────────────

:get_table_stats
set "STATS_OUT=%~1"
if "%BACKUP_MODE%"=="docker" (
    docker exec %DB_CONTAINER% psql -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT schemaname || '.' || relname || ':' || n_tup_ins || ':' || n_tup_upd || ':' || n_tup_del || ':' || n_live_tup FROM pg_stat_user_tables ORDER BY schemaname, relname;" > "%STATS_OUT%"
) else (
    set "PGPASSWORD=%DB_PASSWORD%"
    psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -t -A -c "SELECT schemaname || '.' || relname || ':' || n_tup_ins || ':' || n_tup_upd || ':' || n_tup_del || ':' || n_live_tup FROM pg_stat_user_tables ORDER BY schemaname, relname;" > "%STATS_OUT%"
)
goto :eof

:save_manifest
call :get_table_stats "%MANIFEST_FILE%"
goto :eof

REM ── List backups ───────────────────────────────────────

:list_backups
echo.
echo [INFO]  Available backups in %BACKUP_DIR%:
echo ------------------------------------------------------------------
echo FILE                                          SIZE       TYPE   DETAILS
echo ------------------------------------------------------------------

set "FOUND=0"
for %%f in ("%BACKUP_DIR%\fms_*.dump") do (
    set "FOUND=1"
    set "FNAME=%%~nxf"
    set "FSIZE=%%~zf"
    set "TYPE=FULL"
    set "DETAILS="
    echo %%~nxf | findstr /i "incr" >nul && (
        set "TYPE=INCR"
        if exist "%%~dpnf.meta" (
            for /f "tokens=1,* delims==" %%a in ('findstr "parent_backup" "%%~dpnf.meta"') do set "DETAILS=parent=%%b"
        )
    )
    if "!TYPE!"=="FULL" (
        if exist "%%~dpf\fms_schema_%%~nf.sql" set "DETAILS=(+schema)"
    )
    echo !FNAME!    !FSIZE! bytes    [!TYPE!]  !DETAILS!
)

if "%FOUND%"=="0" echo   No backups found.
echo.

if exist "%FULL_BACKUP_MARKER%" (
    set /p LAST_FULL=<"%FULL_BACKUP_MARKER%"
    echo [INFO]  Last full backup: !LAST_FULL!
)

REM Show schema status
call :check_schema_changed 2>nul
echo [INFO]  Schema status: %SCHEMA_CHANGED% (changed vs last backup)
goto :done

REM ── Prune ──────────────────────────────────────────────

:prune_backups
set "PRUNE_DAYS=%~2"
if "%PRUNE_DAYS%"=="" set "PRUNE_DAYS=%BACKUP_RETENTION%"
echo [STEP]  Pruning backups older than %PRUNE_DAYS% days...
call :do_prune %PRUNE_DAYS%
goto :done

:prune_auto
call :do_prune %BACKUP_RETENTION%
goto :eof

:do_prune
set "PRUNE_DAYS=%~1"
forfiles /p "%BACKUP_DIR%" /m "fms_*.dump" /d -%PRUNE_DAYS% /c "cmd /c echo [INFO]  Removing: @file && del @path" 2>nul
forfiles /p "%BACKUP_DIR%" /m "fms_*.tables" /d -%PRUNE_DAYS% /c "cmd /c del @path" 2>nul
forfiles /p "%BACKUP_DIR%" /m "fms_*.sql" /d -%PRUNE_DAYS% /c "cmd /c del @path" 2>nul
forfiles /p "%BACKUP_DIR%" /m "fms_*.meta" /d -%PRUNE_DAYS% /c "cmd /c del @path" 2>nul
forfiles /p "%BACKUP_DIR%" /m "fms_*.log" /d -%PRUNE_DAYS% /c "cmd /c del @path" 2>nul
echo [INFO]  Prune complete.
goto :eof

REM ── Help ───────────────────────────────────────────────

:show_help
echo.
echo Usage: %~0 [option]
echo.
echo Options:
echo   (none)                Run incremental backup (full if schema changed)
echo   --full, -f            Force a full backup
echo   --list, -l            List available backups with details
echo   --restore, -r FILE    Restore from a single backup file
echo   --restore-chain, -rc  Restore full + all incrementals in order
echo   --prune, -p [days]    Delete old backups (default: %BACKUP_RETENTION% days)
echo   --schema-diff, -sd    Show schema changes since last backup
echo   --migrate-check, -mc  Check pending TypeORM migrations
echo   --help, -h            Show this help
echo.
echo Schema handling:
echo   - Schema fingerprint is captured every backup run
echo   - If schema changes (new tables, columns, indexes, constraints),
echo     an incremental is automatically upgraded to a full backup
echo   - Schema SQL dump is saved alongside each full backup
echo   - Migration state is recorded for restore verification
echo.
echo Environment:
echo   BACKUP_DIR=%BACKUP_DIR%
echo   DB_HOST=%DB_HOST%:%DB_PORT%
echo   DB_NAME=%DB_NAME%
echo   BACKUP_RETENTION=%BACKUP_RETENTION% days
goto :done

:done
echo.
echo [INFO]  Done.
endlocal
