@echo off
setlocal enabledelayedexpansion
REM Always run from the repo root (where this script lives),
REM so double-click works regardless of the current directory.
cd /d "%~dp0"

echo ========================================
echo   Starting All FMS Services
echo ========================================
echo.

REM --- Prerequisite checks -------------------------------------------------
where docker >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker not found in PATH. Install Docker Desktop and try again.
    pause
    exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker daemon is not running. Start Docker Desktop and try again.
    pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found in PATH. Install Node 22+ and try again.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm not found in PATH. Reinstall Node.js and try again.
    pause
    exit /b 1
)

REM --- 1/3 Docker containers (single source of truth: docker-compose.yml) ---
echo [1/3] Starting Docker containers via docker compose...
echo   (postgres =^> fms-postgres on 5433, redis =^> fms-redis on 6380)
echo.

REM Remove stale containers from the old script version (wrong names/ports:
REM my_postgres on 5432 / my_redis on 6379). They were never used by the
REM backend (backend/.env expects 5433/6380) and only cause confusion.
REM NOTE: they were created without a volume, so no persistent data is lost.
docker rm -f my_postgres my_redis >nul 2>&1

docker compose up -d postgres redis
if errorlevel 1 (
    echo [ERROR] "docker compose up -d postgres redis" failed. See output above.
    pause
    exit /b 1
)

REM Wait until both backends dependencies are actually ready.
REM Starting the API before this causes ECONNREFUSED crash loops.
echo [^>] Waiting for PostgreSQL (fms-postgres) to accept connections...
set "READY=0"
for /l %%i in (1,1,30) do (
    docker exec fms-postgres pg_isready -U fms_user -d fms_db >nul 2>&1
    if not errorlevel 1 (
        set "READY=1"
    )
    if "!READY!"=="1" (
        echo [OK] PostgreSQL is ready
        goto :redis_wait
    )
    timeout /t 2 /nobreak >nul
)
echo [ERROR] PostgreSQL did not become ready in ~60s. Check "docker logs fms-postgres".
pause
exit /b 1

:redis_wait
echo [^>] Waiting for Redis (fms-redis) to accept connections...
set "READY=0"
for /l %%i in (1,1,30) do (
    docker exec fms-redis redis-cli ping >nul 2>&1
    if not errorlevel 1 (
        set "READY=1"
    )
    if "!READY!"=="1" (
        echo [OK] Redis is ready
        goto :node_deps
    )
    timeout /t 2 /nobreak >nul
)
echo [ERROR] Redis did not become ready in ~60s. Check "docker logs fms-redis".
pause
exit /b 1

:node_deps
REM --- 2/4 Install dependencies if node_modules is missing ------------------
if not exist "backend\node_modules" (
    echo.
    echo [^>] backend\node_modules missing - running "npm ci" in backend...
    pushd backend
    call npm ci
    if errorlevel 1 (
        popd
        echo [ERROR] Backend "npm ci" failed. See output above.
        pause
        exit /b 1
    )
    popd
    echo [OK] Backend dependencies installed
)

if not exist "frontend\node_modules" (
    echo.
    echo [^>] frontend\node_modules missing - running "npm ci" in frontend...
    pushd frontend
    call npm ci
    if errorlevel 1 (
        popd
        echo [ERROR] Frontend "npm ci" failed. See output above.
        pause
        exit /b 1
    )
    popd
    echo [OK] Frontend dependencies installed
)

REM --- Prod data + migrations (before the API starts) -----------------------
REM Dumps prod (falls back to the last saved dump), loads it into local postgres,
REM then runs every migration. Needs bash (Git Bash) on PATH.
where bash >nul 2>&1
if errorlevel 1 (
    echo [ERROR] bash not found in PATH ^(install Git for Windows^). Needed for scripts\sync-prod-db.sh.
    pause
    exit /b 1
)
echo.
echo [^>] Loading prod data and running migrations...
bash scripts/sync-prod-db.sh --db-only
if errorlevel 1 (
    echo [ERROR] Prod data load / migrations failed. See output above.
    pause
    exit /b 1
)

REM --- 3/4 Backend (own window so logs stay visible and it survives) ---------
echo.
echo [2/3] Starting Backend (NestJS) in a new window...
start "FMS Backend" cmd /k "cd /d "%~dp0backend" && npm run start:dev"
echo [OK] Backend starting (http://localhost:3000/api when ready)

REM --- 4/4 Frontend ----------------------------------------------------------
echo.
echo [3/3] Starting Frontend (Vite/React) in a new window...
start "FMS Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
echo [OK] Frontend starting (http://localhost:5173 when ready)

echo.
echo ========================================
echo   All Services Started Successfully!
echo ========================================
echo.
echo Service Status:
echo   PostgreSQL: fms-postgres (localhost:5433)
echo   Redis:      fms-redis    (localhost:6380)
echo   Backend:    "FMS Backend" window  (http://localhost:3000/api)
echo   Frontend:   "FMS Frontend" window (http://localhost:5173)
echo.
echo NOTE: Backend/Frontend run in their own windows. Closing a window stops it.
echo To stop everything, run: stop-all.bat
echo.
pause
