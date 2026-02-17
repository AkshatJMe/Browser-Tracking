@echo off
REM Quick Start Script for Custom Analytics (Windows)

echo.
echo 📊 Custom Web Analytics - Quick Start (Windows)
echo =============================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js is not installed
    echo    Download from: https://nodejs.org/
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo ✓ Node.js found: %NODE_VERSION%
echo.

REM Install dependencies
echo 📦 Installing dependencies...
call npm install

if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed to install dependencies
    exit /b 1
)

echo ✓ Dependencies installed
echo.

REM Create .env if it doesn't exist
if not exist .env (
    echo ⚙️  Creating .env from .env.example...
    copy .env.example .env
    echo ✓ .env created
    echo    Edit .env to configure allowed domains
) else (
    echo ✓ .env already exists
)

echo.
echo ✅ Setup complete!
echo.
echo To start the server, run:
echo   npm start         (production)
echo   npm run dev       (development with auto-reload)
echo.
echo Once started:
echo   📊 Visit: http://localhost:3000/example.html
echo   🚀 API:  http://localhost:3000/health
echo   📁 Logs: server/logs/events.json
echo.
pause
