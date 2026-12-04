# Builds the portfolio and uploads it to the Azure Static Web App created by Terraform in this folder.
# Usage (from the repo root):  .\infra\deploy.ps1            # infra + site
#                              .\infra\deploy.ps1 -SkipInfra  # site only
param([switch]$SkipInfra)
$ErrorActionPreference = 'Stop'

$infra = $PSScriptRoot
$frontend = Join-Path $infra '..\portfolio-website\frontend' | Resolve-Path

function Invoke-Step([string]$Name, [scriptblock]$Command) {
  Write-Host "==> $Name" -ForegroundColor Cyan
  & $Command
  if ($LASTEXITCODE -ne 0) { throw "$Name failed (exit $LASTEXITCODE)" }
}

Push-Location $infra
try {
  if (-not $SkipInfra) {
    Invoke-Step 'terraform init' { terraform init -input=false }
    Invoke-Step 'terraform apply' { terraform apply -input=false -auto-approve }
  }
  $token = terraform output -raw deployment_token
  $url = terraform output -raw url
} finally { Pop-Location }

Push-Location $frontend
try {
  # npm ci wipes node_modules, which fails while a local dev server holds its binaries open.
  if (-not (Test-Path node_modules)) { Invoke-Step 'npm ci' { npm.cmd ci --no-audit --no-fund } }
  Invoke-Step 'tests' { npm.cmd test }
  Invoke-Step 'build' { npm.cmd run build }
  Push-Location api
  try {
    Invoke-Step 'api: npm ci' { npm.cmd ci --omit=dev --no-audit --no-fund }
    Invoke-Step 'api: sync shared code' { npm.cmd run build }
  } finally { Pop-Location }
  Invoke-Step 'deploy to Azure Static Web Apps' {
    npx.cmd --yes @azure/static-web-apps-cli@2 deploy dist --api-location api --api-language node --api-version 20 --env production --deployment-token $token
  }
} finally { Pop-Location }

Write-Host "Live at $url" -ForegroundColor Green
