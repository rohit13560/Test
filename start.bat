@echo off
cd /d D:\code\qualys-mcp-server

:: Install deps if node_modules is missing
if not exist "node_modules" (
    echo [qualys-mcp] Installing dependencies... >&2
    npm install --silent
)

:: Start the server
node index.js
