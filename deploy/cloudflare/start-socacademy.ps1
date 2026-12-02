# Starts SOC LEAD OS (port 4000) and connects Cloudflare Tunnel for https://socacademy.cyberbodha.com
param(
  [string]$TunnelToken = $env:CLOUDFLARE_TUNNEL_TOKEN,
  [switch]$SkipFrontendBuild
)

$ErrorActionPreference = "Continue"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$clientDir = Join-Path $projectRoot "client"
$serverDir = Join-Path $projectRoot "server"

$cloudflared = @(
  "C:\Program Files (x86)\cloudflared\cloudflared.exe",
  "C:\Program Files\cloudflared\cloudflared.exe",
  (Get-Command cloudflared -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue)
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if (-not $cloudflared) {
  throw "cloudflared.exe was not found. Install via: winget install --id Cloudflare.cloudflared"
}

if (-not $SkipFrontendBuild) {
  Write-Host "[1/4] Building SOC LEAD OS frontend (client/dist)..." -ForegroundColor Cyan
  & npm.cmd --prefix $clientDir run build
  if ($LASTEXITCODE -ne 0) { throw "Frontend build failed." }
}

Write-Host "[2/4] Ensuring backend (server/dist) is built and migrations applied..." -ForegroundColor Cyan
& npm.cmd --prefix $serverDir run build
if ($LASTEXITCODE -ne 0) { throw "Backend build failed." }
& npm.cmd --prefix $serverDir run migrate
if ($LASTEXITCODE -ne 0) { throw "Database migration failed." }

Write-Host "[3/4] Starting SOC LEAD OS API + Portal on http://127.0.0.1:4000 ..." -ForegroundColor Cyan
Get-NetTCPConnection -LocalPort 4000 -ErrorAction SilentlyContinue | ForEach-Object {
  Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}

$nodeProc = Start-Process -FilePath "node.exe" `
  -ArgumentList "`"$serverDir\dist\index.js`"" `
  -WorkingDirectory $projectRoot `
  -PassThru -WindowStyle Minimized

$healthy = $false
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  try {
    $resp = Invoke-RestMethod -Uri "http://127.0.0.1:4000/api/health" -TimeoutSec 2
    if ($resp.status -eq "ok") { $healthy = $true; break }
  } catch {}
}

if (-not $healthy) {
  throw "SOC LEAD OS server did not respond on http://127.0.0.1:4000/api/health"
}

Write-Host "SOC LEAD OS is healthy (PID $($nodeProc.Id))." -ForegroundColor Green
Write-Host "[4/4] Starting Cloudflare Tunnel -> https://socacademy.cyberbodha.com ..." -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the tunnel." -ForegroundColor Yellow

try {
  if ($TunnelToken) {
    & $cloudflared tunnel --no-autoupdate run --token $TunnelToken
  } else {
    $configPath = Join-Path $env:USERPROFILE ".cloudflared\socacademy-config.yml"
    if (-not (Test-Path $configPath)) {
      throw "No -TunnelToken provided and $configPath not found. Run setup-socacademy-tunnel.ps1 first, or pass -TunnelToken <TOKEN>."
    }
    & $cloudflared tunnel --no-autoupdate --config $configPath run
  }
} finally {
  if ($nodeProc -and -not $nodeProc.HasExited) {
    Stop-Process -Id $nodeProc.Id -Force -ErrorAction SilentlyContinue
  }
}
