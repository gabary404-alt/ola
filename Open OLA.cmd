@echo off
cd /d "%~dp0"
if not exist "node_modules\vite\package.json" (
  echo Setting up the OLA website for this checkout...
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
node -e "fetch('http://127.0.0.1:5173/',{signal:AbortSignal.timeout(2500)}).then(r=>r.text()).then(t=>process.exit(t.includes('OLA')&&t.includes('/src/main.tsx')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:5173/"
  exit /b 0
)
call npm run dev -- --strictPort --open
if errorlevel 1 pause
