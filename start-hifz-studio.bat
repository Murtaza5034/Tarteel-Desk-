@echo off
title Tarteel Desk - Local 24/7 Server
echo ===================================================
echo   Tarteel Desk - Local 24/7 Server
echo   URL: http://127.0.0.1:3001
echo   Data Vault: server\data\hifz.db
echo ===================================================
echo.
:loop
node server/index.js
echo.
echo [!] Server stopped. Restarting in 2 seconds...
timeout /t 2 /nobreak >nul
goto loop
