# Local start without relying on PATH or Docker
$ErrorActionPreference = "Stop"

$nodeDir = "C:\Program Files\nodejs"
$sqlLocalDb = "C:\Program Files\Microsoft SQL Server\170\Tools\Binn\SqlLocalDB.exe"

if (-not (Test-Path "$nodeDir\npm.cmd")) {
  Write-Error "Node.js not found at $nodeDir. Install Node or update this script path."
}

$env:Path = "$nodeDir;" + $env:Path

if (Test-Path $sqlLocalDb) {
  & $sqlLocalDb start MSSQLLocalDB | Out-Null
  Write-Host "LocalDB started."
}

# Ensure LocalDB Windows-auth settings exist (do not wipe other keys)
function Set-EnvKey([string]$key, [string]$value) {
  $path = Join-Path $PSScriptRoot ".env"
  if (-not (Test-Path $path)) {
    Copy-Item (Join-Path $PSScriptRoot ".env.example") $path
  }
  $content = Get-Content $path -Raw
  if ($content -match "(?m)^$key=") {
    $content = [regex]::Replace($content, "(?m)^$key=.*$", "$key=$value")
  } else {
    $content = $content.TrimEnd() + "`r`n$key=$value`r`n"
  }
  Set-Content -Path $path -Value $content -NoNewline
}

Set-EnvKey "DB_AUTH_MODE" "windows"
Set-EnvKey "DB_CONNECTION_STRING" "Driver={ODBC Driver 18 for SQL Server};Server=(localdb)\MSSQLLocalDB;Database=lrp_revenue;Trusted_Connection=Yes;TrustServerCertificate=Yes;"
Set-EnvKey "DB_TRUST_CERT" "true"
if (-not (Select-String -Path .env -Pattern "^JWT_ACCESS_SECRET=.+" -Quiet) -or (Select-String -Path .env -Pattern "replace-with-long-random" -Quiet)) {
  Set-EnvKey "JWT_ACCESS_SECRET" "dev-local-access-secret-change-in-prod-32chars"
  Set-EnvKey "JWT_REFRESH_SECRET" "dev-local-refresh-secret-change-in-prod-32chars"
}

Write-Host "Starting API at http://localhost:3000 ..."
Write-Host "Swagger: http://localhost:3000/docs"
npm run start:dev
