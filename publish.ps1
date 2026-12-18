param(
  [switch]$Yes,
  [switch]$Submit
)

$ErrorActionPreference = "Continue"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here

$npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npm) {
  Write-Host "npm was not found on PATH." -ForegroundColor Red
  Write-Host "Install Node.js LTS first: https://nodejs.org/en/download"
  Write-Host "Then open a new PowerShell window and run this script again."
  exit 1
}

Write-Host "Using npm: $($npm.Source)"
& $npm.Source --version

$user = (& $npm.Source whoami --registry https://registry.npmjs.org 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or -not $user) {
  Write-Host ""
  Write-Host "You are not logged in to npm." -ForegroundColor Yellow
  Write-Host "Run login.cmd in this folder (it uses the bundled Node if needed), or:"
  Write-Host "  npm login"
  exit 1
}
Write-Host "Logged in as: $user"

$pkg = Get-Content (Join-Path $here "package.json") -Raw | ConvertFrom-Json
Write-Host "Package: $($pkg.name)@$($pkg.version)"

Write-Host ""
Write-Host "Files that will be published:"
& $npm.Source pack --dry-run
if ($LASTEXITCODE -ne 0) {
  Write-Host "npm pack --dry-run failed. Fix the error above and retry." -ForegroundColor Red
  exit $LASTEXITCODE
}

if (-not $Yes) {
  $answer = Read-Host "Publish $($pkg.name)@$($pkg.version) to npm now? (y/N)"
  if ($answer -ne "y" -and $answer -ne "Y") {
    Write-Host "Cancelled."
    exit 0
  }
}

& $npm.Source publish --registry https://registry.npmjs.org
if ($LASTEXITCODE -ne 0) {
  Write-Host "npm publish failed. Fix the error above and retry." -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host ""
Write-Host "Published: https://www.npmjs.com/package/$($pkg.name)" -ForegroundColor Green

$doSubmit = $Submit
if (-not $doSubmit -and -not $Yes) {
  $answer = Read-Host "Submit to OpenDock now? (y/N)"
  $doSubmit = $answer -eq "y" -or $answer -eq "Y"
}

if ($doSubmit) {
  Write-Host "Submitting to OpenDock..."
  try {
    $result = Invoke-RestMethod -Method Post `
      -Uri "https://www.opendock.net/api/submissions" `
      -ContentType "application/json" `
      -ErrorAction Stop `
      -Body (@{ package = $pkg.name } | ConvertTo-Json)
    $result | ConvertTo-Json -Depth 6
  } catch {
    Write-Host "OpenDock submission failed: $($_.Exception.Message)" -ForegroundColor Yellow
    Write-Host "Submit manually: https://www.opendock.net/submit"
  }
}

Write-Host ""
Write-Host "Next steps:"
Write-Host "  1. opencode plugin add $($pkg.name)"
Write-Host "  2. Move away any local copy of the same plugin to avoid duplicates."
Write-Host "  3. Reload OpenCode and open the left sidebar."
