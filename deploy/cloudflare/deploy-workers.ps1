# One-time cloud deployment of SOC LEAD OS + Academy + 14 Tooling Labs
# to Cloudflare Workers + D1 at https://socacademy.cyberbodha.com.
# Once deployed, ZERO scripts ever need to run on your local machine.
param(
  [string]$DatabaseName = "socacademy-db",
  [switch]$SkipBuild,
  [switch]$SkipSeed,
  [switch]$RotateSecret
)

$ErrorActionPreference = "Continue"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$wranglerConfig = Join-Path $projectRoot "wrangler.jsonc"
$clientDir = Join-Path $projectRoot "client"
$serverDir = Join-Path $projectRoot "server"

if (-not $SkipBuild) {
  Write-Host "[1/6] Building React frontend (client/dist)..." -ForegroundColor Cyan
  & npm.cmd --prefix $clientDir run build
  if ($LASTEXITCODE -ne 0) { throw "Frontend build failed." }

  Write-Host "[2/6] Verifying backend TypeScript build..." -ForegroundColor Cyan
  & npm.cmd --prefix $serverDir run build
  if ($LASTEXITCODE -ne 0) { throw "Backend build failed." }
} else {
  Write-Host "[1-2/6] Skipping builds (-SkipBuild set)." -ForegroundColor DarkGray
}

Write-Host "[3/6] Checking Cloudflare Wrangler authentication..." -ForegroundColor Cyan
$whoamiOut = (& npx.cmd --yes wrangler@latest whoami 2>&1) | Out-String
Write-Host $whoamiOut
if ($LASTEXITCODE -ne 0 -or $whoamiOut -match "not authenticated" -or $whoamiOut -notmatch "Account ID") {
  Write-Host "Opening Cloudflare browser login — click Allow in your browser..." -ForegroundColor Yellow
  & npx.cmd --yes wrangler@latest login
  if ($LASTEXITCODE -ne 0) { throw "Cloudflare login failed." }
}

Write-Host "[4/6] Provisioning / locating Cloudflare D1 database '$DatabaseName'..." -ForegroundColor Cyan
$d1ListRaw = (& npx.cmd --yes wrangler@latest d1 list --json 2>$null) -join "`n"
$existingDb = $null
if ($d1ListRaw -and $d1ListRaw.Trim().StartsWith("[")) {
  $dbs = $d1ListRaw | ConvertFrom-Json
  $existingDb = $dbs | Where-Object { $_.name -eq $DatabaseName } | Select-Object -First 1
}

if ($existingDb) {
  $dbId = $existingDb.uuid
  Write-Host "Found existing D1 database: $DatabaseName ($dbId)" -ForegroundColor Green
} else {
  $createOut = (& npx.cmd --yes wrangler@latest d1 create $DatabaseName 2>&1) | Out-String
  Write-Host $createOut
  if ($createOut -match "([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})") {
    $dbId = $Matches[1]
  } else {
    throw "Could not parse D1 database_id from wrangler output."
  }
}

# Inject real database_id into wrangler.jsonc
$cfgText = Get-Content -Path $wranglerConfig -Raw
$cfgText = [regex]::Replace($cfgText, '"database_id"\s*:\s*"[^"]+"', "`"database_id`": `"$dbId`"")
[System.IO.File]::WriteAllText($wranglerConfig, $cfgText, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Updated wrangler.jsonc with database_id: $dbId" -ForegroundColor Green

Push-Location $projectRoot
try {
  if (-not $SkipSeed) {
    Write-Host "[5/6] Applying D1 schema and seeding SOC LEAD OS + Academy + 14 Tooling Labs..." -ForegroundColor Cyan
    & npx.cmd --yes wrangler@latest d1 execute $DatabaseName --remote --file="database/d1-schema.sql" --yes
    if ($LASTEXITCODE -ne 0) { throw "D1 schema execution failed." }

    & npx.cmd --yes wrangler@latest d1 execute $DatabaseName --remote --file="database/d1-seed.sql" --yes
    if ($LASTEXITCODE -ne 0) { throw "D1 seed execution failed." }
  } else {
    Write-Host "[5/6] Skipping D1 schema & seed (-SkipSeed set)." -ForegroundColor DarkGray
  }

  Write-Host "[6/6] Deploying Cloudflare Worker + Static Assets (workers.dev)..." -ForegroundColor Cyan
  $deployOut = (& npx.cmd --yes wrangler@latest deploy 2>&1) | Tee-Object -Variable deployLines
  if ($LASTEXITCODE -ne 0) { throw "Cloudflare Workers deploy failed." }
  $deployText = ($deployLines | Out-String)
  $liveUrl = $null
  if ($deployText -match "(https://[a-zA-Z0-9._-]+\.workers\.dev)") {
    $liveUrl = $Matches[1]
  }

  $existingSecrets = (& npx.cmd --yes wrangler@latest secret list 2>$null) | Out-String
  if ($RotateSecret -or $existingSecrets -notmatch "JWT_SECRET") {
    Write-Host "Setting production JWT_SECRET on Cloudflare Worker..." -ForegroundColor Cyan
    $bytes = New-Object byte[] 48
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    $jwtSecret = [Convert]::ToBase64String($bytes)
    $jwtSecret | & npx.cmd --yes wrangler@latest secret put JWT_SECRET
  } else {
    Write-Host "Keeping existing production JWT_SECRET (pass -RotateSecret to rotate)." -ForegroundColor DarkGray
  }

  if ($liveUrl) {
    Write-Host "Verifying live endpoint $liveUrl/api/health ..." -ForegroundColor Cyan
    Start-Sleep -Seconds 3
    try {
      $health = Invoke-RestMethod -Uri "$liveUrl/api/health" -TimeoutSec 15
      Write-Host ("Health check OK: status={0}, product={1}, dbDriver={2}" -f $health.status, $health.product, $health.dbDriver) -ForegroundColor Green
    } catch {
      Write-Host "Note: Worker endpoint may take a few seconds to warm up. Re-check $liveUrl/api/health shortly." -ForegroundColor Yellow
    }
  }
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
if ($liveUrl) {
  Write-Host " LIVE 24x7 AT: $liveUrl" -ForegroundColor Green
} else {
  Write-Host " LIVE 24x7 ON CLOUDFLARE WORKERS (see workers.dev URL above)" -ForegroundColor Green
}
Write-Host " Zero scripts need to run on your local machine." -ForegroundColor Green
Write-Host " Demo login: lead@socleados.io / SocLead@2026!" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Green
