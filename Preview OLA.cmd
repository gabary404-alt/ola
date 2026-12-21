@echo off
cd /d "%~dp0"
if not exist "node_modules\vite\package.json" (
  call npm ci
  if errorlevel 1 goto failed
)
node -e "fetch('http://127.0.0.1:4173/',{signal:AbortSignal.timeout(2500)}).then(r=>r.text()).then(t=>process.exit(t.includes('OLA')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" http://127.0.0.1:4173/
  exit /b 0
)
call npm run build
if errorlevel 1 goto failed
call npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --open
if not errorlevel 1 exit /b 0
:failed
pause
exit /b 1
