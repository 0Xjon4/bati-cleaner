@echo off
chcp 65001 >nul
title bati - Dolphin Message Cleaner
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [bati] Node.js was not found in PATH. Please install Node.js LTS first.
  pause
  exit /b 1
)
node "%~dp0bati.js" %*
set "EC=%ERRORLEVEL%"
pause
exit /b %EC%
