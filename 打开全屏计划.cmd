@echo off
setlocal EnableExtensions

set "APP_DIR=%~dp0"
set "APP_FILE=%APP_DIR%index.html"

if not exist "%APP_FILE%" (
  echo [Pime] index.html was not found next to this launcher.
  pause
  exit /b 1
)

set "BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"

if not defined BROWSER (
  start "" "%APP_FILE%"
  exit /b 0
)

set "APP_URL=file:///%APP_FILE:\=/%"
start "" "%BROWSER%" --app="%APP_URL%" --start-fullscreen --no-first-run --autoplay-policy=no-user-gesture-required
exit /b 0
