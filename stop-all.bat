@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Stopping All FMS Services
echo ========================================
echo.

REM Stop Node processes (backend and frontend)
echo [1/2] Stopping Node.js processes...
echo.

REM Find and kill processes on port 3000 (backend)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo [^>] Stopping Backend (PID: %%a)...
    taskkill /F /PID %%a >nul 2>&1
    echo [OK] Backend stopped
)

REM Find and kill processes on port 5173 (frontend)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do (
    echo [^>] Stopping Frontend (PID: %%a)...
    taskkill /F /PID %%a >nul 2>&1
    echo [OK] Frontend stopped
)

REM Kill all node processes related to nest and vite
taskkill /F /FI "WINDOWTITLE eq nest*" >nul 2>&1
taskkill /F /FI "WINDOWTITLE eq vite*" >nul 2>&1

echo.
echo [2/2] Stopping Docker containers...
echo.

REM Stop PostgreSQL container
docker ps --filter "name=my_postgres" --format "{{.Names}}" | findstr /C:"my_postgres" >nul 2>&1
if !errorlevel! equ 0 (
    echo [^>] Stopping PostgreSQL container...
    docker stop my_postgres
    echo [OK] PostgreSQL stopped
) else (
    echo [OK] PostgreSQL not running
)

REM Stop Redis container
docker ps --filter "name=my_redis" --format "{{.Names}}" | findstr /C:"my_redis" >nul 2>&1
if !errorlevel! equ 0 (
    echo [^>] Stopping Redis container...
    docker stop my_redis
    echo [OK] Redis stopped
) else (
    echo [OK] Redis not running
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
