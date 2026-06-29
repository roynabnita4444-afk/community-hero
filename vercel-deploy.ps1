# vercel-deploy.ps1
# Automates Vercel deployment by reading environment variables from .env.local and deploying in production mode.

$ErrorActionPreference = "Stop"

# 1. Parse .env.local
$envFile = Join-Path $PSScriptRoot ".env.local"
if (-not (Test-Path $envFile)) {
    Write-Error "Error: .env.local file not found at the root of the project! Please create it before deploying."
}

$envVars = @{}
Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line -like "*=*") {
        $key, $value = $line.Split("=", 2)
        $envVars[$key.Trim()] = $value.Trim()
    }
}

# 2. Build Vercel deploy arguments
$cmdArgs = @("--prod", "--yes")
$requiredKeys = @(
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "NEXT_PUBLIC_GOOGLE_MAPS_KEY",
    "GEMINI_API_KEY"
)

foreach ($key in $requiredKeys) {
    if ($envVars.ContainsKey($key)) {
        $cmdArgs += "-e"
        $cmdArgs += "$key=$($envVars[$key])"
    } else {
        Write-Error "Error: Missing required environment variable '$key' in .env.local!"
    }
}

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "🚀 Launching Vercel deployment pipeline..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

# Run Vercel CLI via npx
npx vercel $cmdArgs
