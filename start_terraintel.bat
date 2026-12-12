@echo off
setlocal

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "PYTHON=%BACKEND%\.venv\Scripts\python.exe"

where python >nul 2>nul
if errorlevel 1 (
  echo Python 3.10 or newer is required. Install Python and try again.
  pause
  exit /b 1
)

if not exist "%PYTHON%" (
  echo Creating the backend virtual environment...
  python -m venv "%BACKEND%\.venv"
  if errorlevel 1 goto :setup_error
)

"%PYTHON%" -c "import fastapi, uvicorn, httpx, PIL, numpy, cv2" >nul 2>nul
if errorlevel 1 (
  echo Installing backend requirements...
  "%PYTHON%" -m pip install -r "%BACKEND%\requirements.txt"
  if errorlevel 1 goto :setup_error
)

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.12 or newer is required. Install Node.js and try again.
  pause
  exit /b 1
)

if not exist "%FRONTEND%\node_modules\vite\bin\vite.js" (
  echo Installing frontend requirements...
  pushd "%FRONTEND%"
  call npm install
  if errorlevel 1 goto :setup_error
  popd
)

echo Starting the TerrainTel API and frontend...
start "TerrainTel API" /D "%BACKEND%" "%PYTHON%" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
start "TerrainTel Frontend" /D "%FRONTEND%" "%COMSPEC%" /K npm run dev -- --host 127.0.0.1
ping -n 5 127.0.0.1 >nul 2>&1
start "" "http://127.0.0.1:5173/"
exit /b 0

:setup_error
echo Setup failed. Read the error above, fix it, and run this file again.
pause
exit /b 1
