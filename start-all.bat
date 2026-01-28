@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Starting All FMS Services
echo ========================================
echo.

REM Start Docker containers (PostgreSQL and Redis)
echo [1/3] Starting Docker containers...
echo.

REM Check if PostgreSQL container exists and handle accordingly
docker ps -a --filter "name=my_postgres" --format "{{.Names}}" | findstr /C:"my_postgres" >nul 2>&1
if !errorlevel! equ 0 (
    docker ps --filter "name=my_postgres" --format "{{.Names}}" | findstr /C:"my_postgres" >nul 2>&1
    if !errorlevel! equ 0 (
        echo [OK] PostgreSQL container is already running
    ) else (
        echo [^>] Starting existing PostgreSQL container...
        docker start my_postgres
        echo [OK] PostgreSQL container started
    )
) else (
    echo [^>] Creating and starting PostgreSQL container...
    docker run -d --name my_postgres -e POSTGRES_USER=fms_user -e POSTGRES_PASSWORD=fms_password -e POSTGRES_DB=fms_db -p 5432:5432 postgres:15
    echo [OK] PostgreSQL container created and started
)

REM Check if Redis container exists and handle accordingly
docker ps -a --filter "name=my_redis" --format "{{.Names}}" | findstr /C:"my_redis" >nul 2>&1
if !errorlevel! equ 0 (
    docker ps --filter "name=my_redis" --format "{{.Names}}" | findstr /C:"my_redis" >nul 2>&1
    if !errorlevel! equ 0 (
        echo [OK] Redis container is already running
    ) else (
        echo [^>] Starting existing Redis container...
        docker start my_redis
        echo [OK] Redis container started
    )
) else (
    echo [^>] Creating and starting Redis container...
    docker run -d --name my_redis -p 6379:6379 redis:7-alpine
    echo [OK] Redis container created and started
)

echo.
echo [2/3] Starting Backend (NestJS)...
cd backend
start /B pnpm run start:dev
echo [OK] Backend started
cd ..

echo.
echo [3/3] Starting Frontend (Vite/React)...
cd frontend
start /B pnpm run dev
echo [OK] Frontend started
cd ..

echo.
echo ========================================
echo   All Services Started Successfully!
echo ========================================
echo.
echo Service Status:
echo   PostgreSQL: Running (localhost:5432)
echo   Redis:      Running (localhost:6379)
echo   Backend:    Running (will be on port 3000)
echo   Frontend:   Running (will be on port 5173)
echo.
echo To stop all services, run: stop-all.bat
echo.
pause
