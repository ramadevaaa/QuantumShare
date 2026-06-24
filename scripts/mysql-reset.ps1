$ErrorActionPreference = "Stop"

$mysqlHost = if ($env:MYSQL_HOST) { $env:MYSQL_HOST } else { "127.0.0.1" }
$mysqlPort = if ($env:MYSQL_PORT) { $env:MYSQL_PORT } else { "3306" }
$mysqlUser = if ($env:MYSQL_USER) { $env:MYSQL_USER } else { "root" }
$mysqlPassword = if ($env:MYSQL_PASSWORD) { $env:MYSQL_PASSWORD } else { "" }

$dropPath = Join-Path $PSScriptRoot "..\database\drop.sql"
$schemaPath = Join-Path $PSScriptRoot "..\database\schema.sql"

if (-not (Test-Path -LiteralPath $dropPath)) {
  throw "Drop file not found: $dropPath"
}

if (-not (Test-Path -LiteralPath $schemaPath)) {
  throw "Schema file not found: $schemaPath"
}

$mysqlArgs = @(
  "--host=$mysqlHost",
  "--port=$mysqlPort",
  "--user=$mysqlUser"
)

if ($mysqlPassword -ne "") {
  $mysqlArgs += "--password=$mysqlPassword"
}

Write-Host "Dropping and recreating MySQL database 'quantumshare' on ${mysqlHost}:${mysqlPort} ..."

Get-Content -Raw -LiteralPath $dropPath | mysql @mysqlArgs
if ($LASTEXITCODE -ne 0) {
  throw "MySQL drop failed. Make sure MySQL is running and the credentials are correct."
}

Get-Content -Raw -LiteralPath $schemaPath | mysql @mysqlArgs
if ($LASTEXITCODE -ne 0) {
  throw "MySQL setup failed. Make sure MySQL is running and the credentials are correct."
}

Write-Host "Database reset complete."
