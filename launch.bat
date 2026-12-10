@echo off
REM --- LOGS (development) --------------------------------------------------------
REM The desktop shortcut runs this. It starts the Vite dev server (npm run dev) and
REM opens the site in the browser once the server is ready.
REM If the dev server is already running it just opens the site.
REM This window is the server console: close it (or Ctrl+C) to stop the server.
REM
REM Keep this file plain ASCII with CRLF line endings: cmd reads .bat files in the
REM OEM codepage and can mis-read labels in LF-only files.
cd /d "%~dp0"
title LOGS dev server

REM Vite's default port, pinned below with --strictPort so the address never moves.
set "LOGSPORT=5173"
set "LOGSURL=http://localhost:%LOGSPORT%/"

REM Already running? Just open the page rather than start a second server that
REM would die on the occupied port.
netstat -ano | findstr /c:"LISTENING" | findstr /c:":%LOGSPORT% " >nul 2>&1
if %errorlevel%==0 (
  echo LOGS is already running on port %LOGSPORT% - opening it...
  start "" "%LOGSURL%"
  %SystemRoot%\System32\timeout.exe /t 3 /nobreak >nul
  exit /b 0
)

if not exist node_modules (
  echo Installing packages...
  call npm install
  if errorlevel 1 goto failed
)

REM Athlete profiles read generated data that is not stored in git
REM (public\data\athletes, see .gitignore). Build it when it is missing.
REM After pulling new results, run "npm run generate" yourself to refresh it.
if not exist "public\data\athletes" (
  echo Building generated data - first run only, this takes a few minutes...
  call npm run generate
  if errorlevel 1 goto failed
)

echo LOGS dev server: %LOGSURL%
echo Close this window to stop it.
echo.
REM --open opens the browser as soon as the server is ready.
call npm run dev -- --port %LOGSPORT% --strictPort --open

:failed
echo.
echo The LOGS dev server has stopped. Read the messages above for the reason.
pause
