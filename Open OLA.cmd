@echo off
cd /d "%~dp0"
call npm run dev -- --strictPort --open
if errorlevel 1 pause
