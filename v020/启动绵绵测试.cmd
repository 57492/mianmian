@echo off
set "MIANMIAN_ELECTRON=%~dp0..\node_modules\electron\dist\electron.exe"
if not exist "%MIANMIAN_ELECTRON%" set "MIANMIAN_ELECTRON=%LOCALAPPDATA%\hermes\hermes-agent\apps\desktop\node_modules\electron\dist\electron.exe"
if not exist "%MIANMIAN_ELECTRON%" (
  echo Electron runtime not found. See v020/README.md.
  pause
  exit /b 1
)
start "" "%MIANMIAN_ELECTRON%" "%~dp0"
