@echo off
set "PORTABLE=%LOCALAPPDATA%\Temp\opencode\node\node-v26.14.0-win-x64"
if exist "%PORTABLE%\npm.cmd" set "PATH=%PORTABLE%;%PATH%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0publish-token.ps1" %*
