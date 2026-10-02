@echo off
setlocal enabledelayedexpansion
REM Always run from the repo root (where this script lives).
cd /d "%~dp0"

echo ========================================
echo   Stopping All FMS Services
echo ========================================
echo.

REM --- 1/2 Node processes (backend on :3000, frontend on :5173) --------------
echo [1/2] Stopping Node.js processes...
echo.

set "FOUND_BACKEND=0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo [^>] Stopping Backend (PID: %%a)...
    taskkill /F /PID %%a >nul 2>&1
    set "FOUND_BACKEND=1"
)
if "!FOUND_BACKEND!"=="1" (
    echo [OK] Backend stopped
) else (
    echo [OK] Backend not running
)

set "FOUND_FRONTEND=0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do (
    echo [^>] Stopping Frontend (PID: %%a)...
    taskkill /F /PID %%a >nul 2>&1
    set "FOUND_FRONTEND=1"
)
if "!FOUND_FRONTEND!"=="1" (
    echo [OK] Frontend stopped
) else (
    echo [OK] Frontend not running
)

REM Also close the "FMS Backend" / "FMS Frontend" windows opened by start-all.bat.
taskkill /F /FI "WINDOWTITLE eq FMS Backend*" >nul 2>&1
taskkill /F /FI "WINDOWTITLE eq FMS Frontend*" >nul 2>&1
REM Legacy fallback for windows opened by older script versions.
taskkill /F /FI "WINDOWTITLE eq nest*" >nul 2>&1
taskkill /F /FI "WINDOWTITLE eq vite*" >nul 2>&1

REM --- 2/2 Docker containers --------------------------------------------------
echo.
echo [2/2] Stopping Docker containers...
echo.

REM Current containers (see docker-compose.yml + start-all.bat).
docker compose stop postgres redis
if errorlevel 1 (
    echo [WARN] "docker compose stop" reported an issue - trying direct stop...
    docker stop fms-postgres fms-redis >nul 2>&1
) else (
    echo [OK] fms-postgres and fms-redis stopped
)

REM Legacy containers from the old script version (my_postgres/my_redis).
docker stop my_postgres my_redis >nul 2>&1
if not errorlevel 1 (
    echo [OK] Legacy my_postgres/my_redis containers stopped
)

echo.
echo ========================================
echo   All Services Stopped Successfully!
echo ========================================
echo.
echo Note: Docker containers are stopped but not removed.
echo To start again, run: start-all.bat
echo.
pause
