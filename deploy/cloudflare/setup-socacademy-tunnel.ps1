# One-time setup: creates a named Cloudflare Tunnel for socacademy.cyberbodha.com
# and routes DNS automatically via cloudflared.
param(
  [string]$TunnelName = "socacademy-cyberbodha",
  [string]$Hostname = "socacademy.cyberbodha.com",
  [string]$OriginUrl = "http://127.0.0.1:4000"
)

$ErrorActionPreference = "Continue"

$cloudflared = @(
  "C:\Program Files (x86)\cloudflared\cloudflared.exe",
  "C:\Program Files\cloudflared\cloudflared.exe",
  (Get-Command cloudflared -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue)
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if (-not $cloudflared) {
  Write-Error "cloudflared.exe was not found. Install via: winget install --id Cloudflare.cloudflared"
  exit 1
}

$cfDir = Join-Path $env:USERPROFILE ".cloudflared"
New-Item -ItemType Directory -Force -Path $cfDir | Out-Null
$certPath = Join-Path $cfDir "cert.pem"

Write-Host "[1/4] Checking Cloudflare tunnel certificate..." -ForegroundColor Cyan
if (-not (Test-Path $certPath)) {
  Write-Host "Opening browser to authorize cyberbodha.com in Cloudflare..." -ForegroundColor Yellow
  & $cloudflared tunnel login
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $certPath)) {
    Write-Error "cloudflared tunnel login did not complete. Make sure you authorize cyberbodha.com in the browser."
    exit 1
  }
}

Write-Host "[2/4] Ensuring tunnel '$TunnelName' exists..." -ForegroundColor Cyan
$existingJson = (& $cloudflared tunnel list --output json 2>$null) -join "`n"
$existing = $null
if ($existingJson -and $existingJson.Trim().StartsWith("[")) {
  $list = $existingJson | ConvertFrom-Json
  $existing = $list | Where-Object { $_.name -eq $TunnelName } | Select-Object -First 1
}

if ($existing) {
  $tunnelId = $existing.id
  Write-Host "Found existing tunnel: $TunnelName ($tunnelId)" -ForegroundColor Green
} else {
  $createOut = (& $cloudflared tunnel create $TunnelName 2>&1) | Out-String
  Write-Host $createOut
  if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to create tunnel '$TunnelName'."
    exit 1
  }
  if ($createOut -match "([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})") {
    $tunnelId = $Matches[1]
  } else {
    Write-Error "Could not parse Tunnel ID from cloudflared output."
    exit 1
  }
}

$credFile = Join-Path $cfDir "$tunnelId.json"
if (-not (Test-Path $credFile)) {
  Write-Error "Expected tunnel credentials file not found at $credFile. If this tunnel was created remotely in Zero Trust dashboard, run start-socacademy.ps1 -TunnelToken <TOKEN> instead."
  exit 1
}

$configPath = Join-Path $cfDir "socacademy-config.yml"
$yaml = @"
tunnel: $tunnelId
credentials-file: '$credFile'

ingress:
  - hostname: $Hostname
    service: $OriginUrl
  - service: http_status:404
"@
[System.IO.File]::WriteAllText($configPath, $yaml, (New-Object System.Text.UTF8Encoding($false)))

Write-Host "[3/4] Wrote tunnel config to $configPath" -ForegroundColor Green
& $cloudflared tunnel ingress validate --config $configPath
if ($LASTEXITCODE -ne 0) {
  Write-Error "Tunnel ingress config validation failed."
  exit 1
}

Write-Host "[4/4] Creating/updating DNS CNAME $Hostname -> $tunnelId.cfargotunnel.com ..." -ForegroundColor Cyan
& $cloudflared tunnel route dns --overwrite-dns $TunnelName $Hostname
if ($LASTEXITCODE -ne 0) {
  Write-Error "Failed to create DNS route for $Hostname."
  exit 1
}

Write-Host ""
Write-Host "Setup complete! DNS and tunnel are ready for https://$Hostname" -ForegroundColor Green
Write-Host "Next, launch the portal & tunnel with:" -ForegroundColor Cyan
Write-Host "  powershell -ExecutionPolicy Bypass -File `"$PSScriptRoot\start-socacademy.ps1`"" -ForegroundColor White
