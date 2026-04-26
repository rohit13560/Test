@echo off
echo.
echo ============================================
echo   Qualys MCP Server - Dependency Installer
echo ============================================
echo.

:: Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo         Download it from https://nodejs.org ^(LTS version^)
    echo         Then re-run this script.
    pause
    exit /b 1
)

echo [OK] Node.js found:
node --version
echo.

:: Check if npm is available
where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] npm not found. Reinstall Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo [OK] npm found:
npm --version
echo.

:: Move to project directory
cd /d "D:\code\qualys-mcp-server"
echo [INFO] Working directory: %cd%
echo.

:: Install dependencies
echo [INFO] Installing Node.js dependencies...
echo.
npm install

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   Installation complete!
echo ============================================
echo.
echo [INFO] Testing server startup...
echo        ^(Press Ctrl+C after you see the success message^)
echo.
timeout /t 2 >nul
node index.js

pause
