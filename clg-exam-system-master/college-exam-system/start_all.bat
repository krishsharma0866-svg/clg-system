@echo off
title College Exam System - Startup
color 0A

echo.
echo ============================================================
echo    College Examination System - Starting All Services
echo ============================================================
echo.

REM Check if database exists
if not exist "%~dp0database\exam_system.db" (
    echo [1/3] Database not found. Setting up SQLite database...
    cd /d "%~dp0database"
    php setup_sqlite.php
    if errorlevel 1 (
        echo ERROR: Database setup failed!
        pause
        exit /b 1
    )
    echo Database setup complete!
    echo.
) else (
    echo [1/3] Database already exists. Skipping setup.
    echo.
)

REM Start PHP Backend
echo [2/3] Starting PHP Backend on http://localhost:8000...
start "PHP Backend (Port 8000)" cmd /k "cd /d %~dp0backend && echo Starting PHP Backend... && php -S localhost:8000"
timeout /t 2 /nobreak >nul

REM Start Python AI Service
echo [3/3] Starting Python AI Service on http://localhost:5000...
start "Python AI Service (Port 5000)" cmd /k "cd /d %~dp0ai-service && call venv\Scripts\activate && echo Starting Python AI Service... && python app.py"
timeout /t 2 /nobreak >nul

echo.
echo ============================================================
echo    All backend services started!
echo ============================================================
echo.
echo Starting Next.js Frontend...
echo.

cd /d "%~dp0frontend"
call npm run dev
