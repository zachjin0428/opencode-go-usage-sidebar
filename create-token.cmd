@echo off
set "PORTABLE=%LOCALAPPDATA%\Temp\opencode\node\node-v26.14.0-win-x64"
if exist "%PORTABLE%\npm.cmd" set "PATH=%PORTABLE%;%PATH%"
cd /d "%~dp0"
echo.
echo Creating a granular npm token for opencode-go-usage-sidebar with Bypass 2FA...
echo If npm asks for your password or a one-time password, enter them here.
echo.
call npm token create --name opencode-go-usage-sidebar-publish-8 --token-description "opencode-go-usage-sidebar 1.0.3" --packages opencode-go-usage-sidebar --packages-and-scopes-permission read-write --bypass-2fa --registry https://registry.npmjs.org
echo.
echo If a token starting with npm_ was printed above:
echo   1) select it with the mouse and press Ctrl+C
echo   2) press any key here to save it
echo.
pause >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t = Get-Clipboard -Raw; if ($t) { $t.Trim() | Set-Content -Path (Join-Path $env:USERPROFILE '.npm-publish-token') -Encoding ascii -NoNewline; Write-Host ('Saved token length: ' + $t.Trim().Length) } else { Write-Host 'Clipboard is empty' }"
echo.
pause
