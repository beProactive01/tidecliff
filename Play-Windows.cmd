@echo off
setlocal
set "launcher=play-windows-x64.exe"
if /I "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "launcher=play-windows-arm64.exe"
if /I "%PROCESSOR_ARCHITEW6432%"=="ARM64" set "launcher=play-windows-arm64.exe"
if not exist "%~dp0.launchers\%launcher%" (
  echo Extract the entire Saltwater Days release ZIP before starting.
  pause
  exit /b 1
)
"%~dp0.launchers\%launcher%" %*
if errorlevel 1 pause
