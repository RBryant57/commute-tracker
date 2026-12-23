<#
.SYNOPSIS
    Builds the commute-tracker (Angular) app for PRODUCTION and deploys it to its IIS sub-application folder.

.DESCRIPTION
    1. Runs the Angular build with the "production" configuration, which swaps
       src\environments\environment.ts for src\environments\environment.prod.ts (see angular.json).
    2. Checks the build: index.html exists, its <base href> is the IIS application path, and the
       production API URL is baked into the bundle.
    3. Asks for confirmation (skip with -Force).
    4. Backs up the current production files, recycles the app pool, clears the destination folder,
       and moves the new build output into place.

    The build and its checks run first, before the app pool is recycled or the destination is
    touched, so a failed build aborts the deployment and leaves production intact.

.PARAMETER Force
    Skip the "type deploy to continue" confirmation (for unattended runs).

.NOTES
    - Adjust $ProjectRoot below to match the location of commute-tracker on your machine.
    - The script runs 'ng build' itself. Node/npm must be installed and the project's
      dependencies (node_modules) must already be restored in $ProjectRoot.
    - $BaseHref must match the IIS application path (and the rewrite target in web.config).
    - $ExpectedApiUrl must match apiUrl in src\environments\environment.prod.ts. If someone builds
      the wrong configuration, this check stops the deployment.
    - Backups go to $BackupRoot (inside the project's git-ignored dist folder, so they are never
      served by IIS). The newest $BackupsToKeep are kept.
    - To roll back: copy the contents of the backup folder over the destination folder.
#>

[CmdletBinding()]
param(
    [switch]$Force
)

cls

# --- Pre-flight: IIS app pool management needs an elevated (administrator) PowerShell ---
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    throw "This script must run in an elevated PowerShell (Run as administrator). Nothing was changed."
}

$ErrorActionPreference = 'Stop'

# --- Configuration (adjust as needed) ---
$ProjectRoot        = "E:\YellowCaddisDevelopment\YCDProjects\YCDWebs\commute-tracker"
$DistFolder         = Join-Path $ProjectRoot "dist\commute-tracker"
$DestinationPath    = "E:\Webs\YCDWebs\commute-tracker"
$BackupRoot         = Join-Path $ProjectRoot "dist\deploy-backups\production"
$BackupsToKeep      = 5
$BuildConfiguration = "production"
$BaseHref           = "/commute-tracker/"
$ExpectedApiUrl     = "http://localhost:8000/CommuteTrackerService/api"
$AppPoolName        = "CommuteTrackerService"    # kept from the previous production script

# --- Pre-flight: the production folder must already exist ---
# It is created by setting up the IIS application. A missing folder usually means a typo in
# $DestinationPath, and creating it here would deploy to a place IIS does not serve.
if (-not (Test-Path $DestinationPath)) {
    throw "Production folder not found: $DestinationPath`nCreate the IIS application first, or correct `$DestinationPath. Nothing was changed."
}

# --- Build the Angular app ---
# Runs before anything on the server is touched. The configuration is passed explicitly so the
# right environment file is always used.
# --base-href sets <base href> in the built index.html to the IIS application path.
# src\index.html keeps "/" (what 'ng serve' needs); without this override the deployed
# page requests main.js, styles.css, etc. from the site root and gets 404s.
# The Angular CLI writes progress output ("- Building...") to stderr. Windows PowerShell
# turns native stderr output into an error, and under $ErrorActionPreference = 'Stop'
# that would abort the script mid-build. So error handling is relaxed for the build
# only, and success is judged by the exit code instead.
Write-Host "Building commute-tracker ($BuildConfiguration) in $ProjectRoot ..."
Push-Location $ProjectRoot
$previousErrorAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
try {
    npx ng build --configuration $BuildConfiguration --base-href $BaseHref --progress=false
    $buildExitCode = $LASTEXITCODE
}
finally {
    $ErrorActionPreference = $previousErrorAction
    Pop-Location
}
if ($buildExitCode -ne 0) {
    throw "ng build failed with exit code $buildExitCode. Deployment aborted; production was not modified."
}

# --- Build output location (Angular 17 esbuild builder outputs to a "browser" subfolder) ---
$SourcePath = Join-Path $DistFolder "browser"

# --- Validate the build ---
# Test-Path alone passes for an empty folder, which would wipe the live site and move
# nothing into it, so require index.html.
$indexFile = Join-Path $SourcePath "index.html"
if (-not (Test-Path $indexFile)) {
    throw "No build found at: $SourcePath`nThe build finished but did not produce index.html. Production was not modified."
}

# The deployed page must load its files from the IIS application path.
$indexContent = Get-Content -Path $indexFile -Raw
if (-not $indexContent.Contains('<base href="' + $BaseHref + '">')) {
    throw "index.html does not contain <base href=`"$BaseHref`">. Production was not modified."
}

# The bundle must point at the production API, not the dev or staging one.
$apiUrlFound = Get-ChildItem -Path $SourcePath -Filter *.js -Recurse |
    Select-String -SimpleMatch -Pattern $ExpectedApiUrl -Quiet
if (-not $apiUrlFound) {
    throw "The built files do not contain the production API URL ($ExpectedApiUrl). Check environment.prod.ts and the build configuration. Production was not modified."
}

# --- Confirm before touching production ---
if (-not $Force) {
    Write-Host ""
    Write-Host "The build succeeded. About to REPLACE the PRODUCTION site at:" -ForegroundColor Yellow
    Write-Host "  $DestinationPath" -ForegroundColor Yellow
    $answer = Read-Host "Type 'deploy' to continue"
    if ($answer -ne "deploy") {
        Write-Host "Cancelled. Production was not modified."
        return
    }
}

# --- Back up the current production files ---
$backupPath = $null
$existing = @(Get-ChildItem -Path $DestinationPath -Force)
if ($existing.Count -gt 0) {
    $backupPath = Join-Path $BackupRoot (Get-Date -Format "yyyyMMdd-HHmmss")
    Write-Host "Backing up the current production files to $backupPath ..."
    New-Item -ItemType Directory -Path $backupPath -Force | Out-Null
    $existing | Copy-Item -Destination $backupPath -Recurse -Force
}
else {
    Write-Host "The production folder is empty, so there is nothing to back up."
}

try {
    # --- Recycle the IIS app pool first to release file locks ---
    Import-Module WebAdministration
    Restart-WebAppPool -Name $AppPoolName

    # --- Clear existing destination contents (avoids stale build artifacts) ---
    Write-Host "Clearing existing contents of $DestinationPath ..."
    Get-ChildItem -Path $DestinationPath -Force | Remove-Item -Recurse -Force

    # --- Move new build output into place ---
    Write-Host "Moving build output from $SourcePath to $DestinationPath ..."
    Get-ChildItem -Path $SourcePath -Force | Move-Item -Destination $DestinationPath -Force
}
catch {
    Write-Warning "Deployment failed part-way, so the production site may be incomplete."
    if ($backupPath) {
        Write-Warning "The previous version is backed up at: $backupPath. Copy its contents over $DestinationPath to roll back."
    }
    throw
}

Write-Host "Deployment complete: $DestinationPath now contains the latest build." -ForegroundColor Green

# --- Keep only the newest backups ---
if (Test-Path $BackupRoot) {
    Get-ChildItem -Path $BackupRoot -Directory |
        Sort-Object Name -Descending |
        Select-Object -Skip $BackupsToKeep |
        Remove-Item -Recurse -Force
}
