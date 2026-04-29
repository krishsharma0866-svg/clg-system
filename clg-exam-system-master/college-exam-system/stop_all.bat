@echo off
title College Exam System - Stop Services
color 0C

echo.
echo ============================================================
echo    College Examination System - Stopping All Services
echo ============================================================
echo.

echo Stopping PHP Backend (Port 8000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
    echo Killed process PID %%a
)

echo Stopping Python AI Service (Port 5000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
    echo Killed process PID %%a
)

echo Stopping Next.js Frontend (Port 3000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
    echo Killed process PID %%a
)

echo.
echo ============================================================
echo    All services stopped!
echo ============================================================
echo.
pause
