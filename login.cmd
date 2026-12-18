@echo off
set "PORTABLE=%LOCALAPPDATA%\Temp\opencode\node\node-v26.14.0-win-x64"
if exist "%PORTABLE%\npm.cmd" set "PATH=%PORTABLE%;%PATH%"
echo.
echo npm legacy login
echo -----------------
echo Type your npm username, password, email, and OTP if asked.
echo If a browser page opens, you can ignore it; this window is what matters.
echo.
call npm login --auth-type=legacy --registry https://registry.npmjs.org
echo.
echo If you see "Logged in as ...", you can close this window.
pause
