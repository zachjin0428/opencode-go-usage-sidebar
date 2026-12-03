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
  Write-Host "Install Node.js LTS, or run this through publish-token.cmd on this machine."
  exit 1
}

$tokenFile = Join-Path $env:USERPROFILE ".npm-publish-token"
$npmrc = Join-Path $env:USERPROFILE ".npmrc"
$backup = "$npmrc.before-publish-token"
$usingToken = $false

function Restore-Npmrc {
  if (-not $script:usingToken) { return }
  if (Test-Path $script:backup) {
    Copy-Item $script:backup $script:npmrc -Force
    Remove-Item $script:backup -Force -ErrorAction SilentlyContinue
  } else {
    Remove-Item $script:npmrc -Force -ErrorAction SilentlyContinue
  }
  $script:usingToken = $false
}

try {
  if (-not (Test-Path $tokenFile)) {
    Write-Host "Missing token file: $tokenFile" -ForegroundColor Yellow
    Write-Host "Create a granular access token with:"
    Write-Host "  - Read and write (publish and stage)"
    Write-Host "  - All packages"
    Write-Host "  - Bypass two-factor authentication (2FA)"
    Write-Host "Save the npm_... token in that file, then run this script again."
    exit 1
  }

  $token = (Get-Content $tokenFile -Raw).Trim()
  if (-not $token.StartsWith("npm_")) {
    Write-Host "The token file does not look like an npm token (expected npm_...)." -ForegroundColor Red
    exit 1
  }

  if (Test-Path $npmrc) {
    Copy-Item $npmrc $backup -Force
  }
  $lines = @("registry=https://registry.npmjs.org/", "//registry.npmjs.org/:_authToken=$token")
  Set-Content -Path $npmrc -Value $lines -Encoding ascii
  $usingToken = $true

  $user = (& $npm.Source whoami 2>&1 | Out-String).Trim()
  if ($LASTEXITCODE -ne 0 -or -not $user) {
    Write-Host "Token authentication failed. Check the token and its permissions." -ForegroundColor Red
    exit 1
  }
  Write-Host "Authenticated as: $user"

  $pkg = Get-Content (Join-Path $here "package.json") -Raw | ConvertFrom-Json
  Write-Host "Package: $($pkg.name)@$($pkg.version)"
  Write-Host ""
  & $npm.Source pack --dry-run
  if ($LASTEXITCODE -ne 0) {
    Write-Host "npm pack --dry-run failed." -ForegroundColor Red
    exit 1
  }

  if (-not $Yes) {
    $answer = Read-Host "Publish $($pkg.name)@$($pkg.version) to npm now? (y/N)"
    if ($answer -ne "y" -and $answer -ne "Y") {
      Write-Host "Cancelled."
      exit 0
    }
  }

  & $npm.Source publish
  if ($LASTEXITCODE -ne 0) {
    Write-Host "npm publish failed." -ForegroundColor Red
    exit 1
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
} finally {
  Restore-Npmrc
}
