# Community Hero — Google Cloud Run Automated Deployment Script
# This script handles dependency checking, env parsing, project setup, API activation, and final deployment.

$ErrorActionPreference = "Stop"

# 1. Parse .env.local for secrets & configuration
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "🔍 STEP 1: Reading environment variables..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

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

# Verify required keys
$requiredKeys = @("NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_GOOGLE_MAPS_KEY", "GEMINI_API_KEY")
foreach ($key in $requiredKeys) {
    if (-not $envVars.ContainsKey($key)) {
        Write-Error "Error: Missing required environment variable '$key' in .env.local!"
    }
}

Write-Host "✓ Successfully parsed environment variables from .env.local" -ForegroundColor Green

# 2. Check for Google Cloud CLI (gcloud)
Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host "🛠️ STEP 2: Checking Google Cloud CLI installation..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

$gcloudPath = $null
$gcloudCmd = Get-Command gcloud -ErrorAction SilentlyContinue

if ($gcloudCmd) {
    $gcloudPath = "gcloud"
    Write-Host "✓ gcloud CLI is already installed on System PATH" -ForegroundColor Green
} else {
    # Check standard installations
    $possiblePaths = @(
        "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd",
        "C:\Program Files (x86)\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd",
        "$PSScriptRoot\temp-gcloud\google-cloud-sdk\bin\gcloud.cmd"
    )
    
    foreach ($path in $possiblePaths) {
        if (Test-Path $path) {
            $gcloudPath = $path
            Write-Host "✓ Found gcloud CLI at: $path" -ForegroundColor Green
            break
        }
    }
}

if ($null -eq $gcloudPath) {
    Write-Host "⚠️ gcloud CLI not found. Downloading and installing portable Google Cloud SDK..." -ForegroundColor Yellow
    $tempDir = Join-Path $PSScriptRoot "temp-gcloud"
    if (-not (Test-Path $tempDir)) {
        New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
    }
    
    $zipPath = Join-Path $tempDir "gcloud.zip"
    Write-Host "Downloading Google Cloud CLI zip..." -ForegroundColor Gray
    $ProgressPreference = 'SilentlyContinue' # Speeds up WebRequest dramatically
    Invoke-WebRequest -Uri "https://dl.google.com/dl/cloudsdk/channels/rapid/downloads/google-cloud-cli-windows-x86_64.zip" -OutFile $zipPath
    
    Write-Host "Extracting archive to temp-gcloud/..." -ForegroundColor Gray
    Expand-Archive -Path $zipPath -DestinationPath $tempDir -Force
    
    $gcloudPath = Join-Path $tempDir "google-cloud-sdk\bin\gcloud.cmd"
    if (-not (Test-Path $gcloudPath)) {
        Write-Error "Failed to install Google Cloud CLI automatically. Please install it manually from: https://cloud.google.com/sdk/docs/install"
    }
    Write-Host "✓ Google Cloud CLI successfully set up!" -ForegroundColor Green
}

# 3. Google Authentication
Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host "🔑 STEP 3: Authenticating with Google Cloud..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

Write-Host "Please complete the login in the browser window that opens..." -ForegroundColor Yellow
& $gcloudPath auth login

# 4. Project configuration
Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host "🏗️ STEP 4: Configuring Google Cloud Project..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

# Since project IDs must be globally unique, we append a random suffix to 'community-hero'
$randomSuffix = Get-Random -Minimum 1000 -Maximum 9999
$defaultProjectId = "community-hero-$randomSuffix"

Write-Host "Enter GCP Project ID to use [default: $defaultProjectId]:" -ForegroundColor Gray
$userProjectId = Read-Host
$projectId = if ($userProjectId) { $userProjectId.Trim() } else { $defaultProjectId }

Write-Host "Checking if project '$projectId' exists..." -ForegroundColor Gray
$projectExists = $false
try {
    $projectCheck = & $gcloudPath projects describe $projectId --format="value(projectId)" 2>$null
    if ($projectCheck -eq $projectId) {
        $projectExists = $true
        Write-Host "✓ Using existing project: $projectId" -ForegroundColor Green
    }
} catch {}

if (-not $projectExists) {
    Write-Host "Creating new Google Cloud Project '$projectId'..." -ForegroundColor Gray
    & $gcloudPath projects create $projectId --name="Community Hero"
    Write-Host "✓ Project created successfully!" -ForegroundColor Green
}

# Set current active project
& $gcloudPath config set project $projectId | Out-Null

# Link billing (inform user)
Write-Host "`n⚠️  Please ensure Billing is enabled for project '$projectId' in GCP Console!" -ForegroundColor Yellow
Write-Host "If billing is not enabled, deployment will fail." -ForegroundColor Yellow
Write-Host "Press ENTER to continue..." -ForegroundColor Gray
Read-Host | Out-Null

# 5. Enable Required APIs
Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host "⚡ STEP 5: Enabling GCP APIs (Cloud Run, Cloud Build)..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

Write-Host "Activating APIs. This might take a minute..." -ForegroundColor Gray
& $gcloudPath services enable run.googleapis.com build.googleapis.com containerregistry.googleapis.com

# 6. Build container image in Cloud Build
Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host "🐳 STEP 6: Building Docker image in Cloud Build..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

Write-Host "Submitting build to Cloud Build..." -ForegroundColor Gray
& $gcloudPath builds submit --tag "gcr.io/$projectId/community-hero" `
  --build-arg NEXT_PUBLIC_SUPABASE_URL="$($envVars['NEXT_PUBLIC_SUPABASE_URL'])" `
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="$($envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY'])" `
  --build-arg NEXT_PUBLIC_GOOGLE_MAPS_KEY="$($envVars['NEXT_PUBLIC_GOOGLE_MAPS_KEY'])" `
  --project $projectId

# 7. Deploy to Google Cloud Run
Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host "🚀 STEP 7: Deploying to Google Cloud Run (Mumbai region)..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

$envString = "NEXT_PUBLIC_SUPABASE_URL=$($envVars['NEXT_PUBLIC_SUPABASE_URL'])," +
             "NEXT_PUBLIC_SUPABASE_ANON_KEY=$($envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY'])," +
             "SUPABASE_SERVICE_ROLE_KEY=$($envVars['SUPABASE_SERVICE_ROLE_KEY'])," +
             "NEXT_PUBLIC_GOOGLE_MAPS_KEY=$($envVars['NEXT_PUBLIC_GOOGLE_MAPS_KEY'])," +
             "GEMINI_API_KEY=$($envVars['GEMINI_API_KEY'])"

& $gcloudPath run deploy community-hero `
  --image "gcr.io/$projectId/community-hero" `
  --platform managed `
  --region asia-south1 `
  --allow-unauthenticated `
  --port 8080 `
  --set-env-vars=$envString `
  --project $projectId

Write-Host "`n==============================================" -ForegroundColor Green
Write-Host "🎉 DEPLOYMENT COMPLETE!" -ForegroundColor Green
Write-Host "==============================================" -ForegroundColor Green
Write-Host "Your Community Hero instance is live!" -ForegroundColor Green
