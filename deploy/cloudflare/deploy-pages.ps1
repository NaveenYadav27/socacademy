# Cloudflare Pages deployment for SOC LEAD OS + Academy + 14 Tooling Labs + GRC Command Center
# Mirrors the cyberbodha-ethical-academy Cloudflare Pages setup so socacademy.cyberbodha.com
# uses a standard editable Proxied CNAME -> cyberbodha-soc-academy.pages.dev.
param(
  [string]$ProjectName = "cyberbodha-soc-academy",
  [string]$DatabaseName = "socacademy-db",
  [switch]$SkipBuild,
  [switch]$SkipSeed,
  [switch]$RotateSecret
)

$ErrorActionPreference = "Continue"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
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
  Write-Host "[1-2/6] Skipping frontend/backend compile (-SkipBuild set)." -ForegroundColor DarkGray
}

Write-Host "[3/6] Bundling Cloudflare Pages output (pages-dist/ + _worker.js)..." -ForegroundColor Cyan
& node (Join-Path $projectRoot "scripts\build-pages.mjs")
if ($LASTEXITCODE -ne 0) { throw "Cloudflare Pages bundle failed." }

Push-Location $projectRoot
try {
  Write-Host "[4/6] Ensuring Cloudflare Pages project '$ProjectName' exists..." -ForegroundColor Cyan
  $listOut = (& npx.cmd --yes wrangler@latest pages project list 2>&1) | Out-String
  if ($listOut -notmatch [regex]::Escape($ProjectName)) {
    & npx.cmd --yes wrangler@latest pages project create $ProjectName --production-branch=main --force
    if ($LASTEXITCODE -ne 0) { throw "Failed to create Cloudflare Pages project '$ProjectName'." }
  } else {
    Write-Host "Found existing Cloudflare Pages project: $ProjectName" -ForegroundColor Green
  }

  if (-not $SkipSeed) {
    Write-Host "[5/6] Applying D1 schema (migrations 001-005) & GRC/SOC seed to '$DatabaseName'..." -ForegroundColor Cyan
    & npx.cmd --yes wrangler@latest d1 execute $DatabaseName --remote --file="database/d1-schema.sql" --yes
    if ($LASTEXITCODE -ne 0) { throw "D1 schema execution failed." }

    & npx.cmd --yes wrangler@latest d1 execute $DatabaseName --remote --file="database/d1-seed.sql" --yes
    if ($LASTEXITCODE -ne 0) { throw "D1 seed execution failed." }
  } else {
    Write-Host "[5/6] Skipping D1 schema & seed (-SkipSeed set)." -ForegroundColor DarkGray
  }

  Write-Host "[6/6] Deploying to Cloudflare Pages ($ProjectName.pages.dev)..." -ForegroundColor Cyan
  & npx.cmd --yes wrangler@latest pages deploy pages-dist --project-name=$ProjectName --branch=main
  if ($LASTEXITCODE -ne 0) { throw "Cloudflare Pages deploy failed." }

  $existingSecrets = (& npx.cmd --yes wrangler@latest pages secret list --project-name=$ProjectName 2>$null) | Out-String
  if ($RotateSecret -or $existingSecrets -notmatch "JWT_SECRET") {
    Write-Host "Setting production JWT_SECRET on Cloudflare Pages project..." -ForegroundColor Cyan
    $bytes = New-Object byte[] 48
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    $jwtSecret = [Convert]::ToBase64String($bytes)
    $jwtSecret | & npx.cmd --yes wrangler@latest pages secret put JWT_SECRET --project-name=$ProjectName
  } else {
    Write-Host "Keeping existing production JWT_SECRET (pass -RotateSecret to rotate)." -ForegroundColor DarkGray
  }

  Write-Host "Verifying live endpoint https://$ProjectName.pages.dev/api/health ..." -ForegroundColor Cyan
  Start-Sleep -Seconds 3
  try {
    $health = Invoke-RestMethod -Uri "https://$ProjectName.pages.dev/api/health" -TimeoutSec 20
    Write-Host ("Health check OK: status={0}, product={1}, dbDriver={2}" -f $health.status, $health.product, $health.dbDriver) -ForegroundColor Green
  } catch {
    Write-Host "Note: Pages deployment may take a few seconds to finish propagating. Re-check https://$ProjectName.pages.dev/api/health shortly." -ForegroundColor Yellow
  }
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host " CLOUDFLARE PAGES LIVE: https://$ProjectName.pages.dev" -ForegroundColor Green
Write-Host " Custom Domain CNAME:   socacademy -> $ProjectName.pages.dev" -ForegroundColor Green
Write-Host " Demo login: lead@socleados.io / SocLead@2026!" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Green
