@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 or later from https://nodejs.org/ then launch again. & pause & exit /b 1)
node serve.js --open
if errorlevel 1 pause
