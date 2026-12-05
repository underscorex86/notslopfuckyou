@echo off
rem Launcher for Windows.
rem
rem What this file does, in order:
rem   1. switches to the folder it lives in
rem   2. if Python 3 with tkinter is installed, starts "pythonw -m app"
rem   3. otherwise, if Node.js is installed, starts "node node/server/index.js"
rem   4. otherwise, says what is missing
rem
rem The application is started without a console window and this launcher
rem exits immediately, so the only thing left on screen is the application.
rem Nothing is downloaded or installed. There are no dependencies.
rem
rem To force a runtime:  set APP_RUNTIME=python   or   set APP_RUNTIME=node

setlocal
cd /d "%~dp0"

if /i "%APP_RUNTIME%"=="node" goto try_node

rem --- Python: "py" is the launcher installed by python.org builds ---------
py -3 -c "import tkinter" >nul 2>nul
if not errorlevel 1 (
  start "" pyw -3 -m app %*
  exit /b 0
)

python -c "import sys, tkinter; sys.exit(0 if sys.version_info[0] == 3 else 1)" >nul 2>nul
if not errorlevel 1 (
  start "" pythonw -m app %*
  exit /b 0
)

if /i "%APP_RUNTIME%"=="python" goto not_found

:try_node
where node >nul 2>nul
if not errorlevel 1 (
  rem node.exe always owns a console, so it is started with a hidden one.
  powershell -NoProfile -Command "Start-Process -FilePath node -ArgumentList 'node/server/index.js' -WindowStyle Hidden"
  exit /b 0
)

:not_found
echo Neither Python 3 (with tkinter) nor Node.js was found on this system.
echo.
echo Install either one and try again:
echo   Python 3.8 or newer   https://www.python.org/
echo   Node.js 18 or newer   https://nodejs.org/
echo.
pause
exit /b 1
