cls

<#
.SYNOPSIS
    Moves the built commute-tracker2 (Angular) app into the IIS sub-application folder.

.DESCRIPTION
    Detects whether the Angular build output lives directly in dist\commute-tracker2
    or in dist\commute-tracker2\browser (Angular 17's newer esbuild-based builder uses
    a "browser" subfolder), clears the destination folder, then moves the new build
    output into place.

.NOTES
    - Adjust $ProjectRoot below to match the location of commute-tracker2 on your machine.
    - Run 'ng build --configuration production' BEFORE running this script.
    - If IIS is actively serving the site, some files may be locked. Uncomment the
      app pool recycle section below and set $AppPoolName if you hit access-denied errors.
#>

$ErrorActionPreference = 'Stop'

# --- Configuration (adjust as needed) ---
$ProjectRoot     = "E:\YellowCaddisDevelopment\YCDProjects\YCDWebs\commute-tracker"
$DistFolder      = Join-Path $ProjectRoot "dist\commute-tracker"
$DestinationPath = "E:\YellowCaddisDevelopment\Webs\YCDWebs\commute-tracker"

# --- Build output location (Angular 17 esbuild builder outputs to a "browser" subfolder) ---
$SourcePath = Join-Path $DistFolder "browser"

# --- Validate source exists ---
if (-not (Test-Path $SourcePath)) {
    Write-Error "Source path not found: $SourcePath`nDid you run 'ng build --configuration production' first?"
    exit 1
}

# --- Optional: recycle the IIS app pool first to release file locks ---
 Import-Module WebAdministration
 $AppPoolName = "YCDWebsDevelopment"
 Restart-WebAppPool -Name $AppPoolName

# --- Ensure destination exists ---
if (-not (Test-Path $DestinationPath)) {
    Write-Host "Destination folder does not exist, creating it: $DestinationPath"
    New-Item -ItemType Directory -Path $DestinationPath -Force | Out-Null
}

# --- Clear existing destination contents (avoids stale build artifacts) ---
Write-Host "Clearing existing contents of $DestinationPath ..."
Get-ChildItem -Path $DestinationPath -Force | Remove-Item -Recurse -Force

# --- Move new build output into place ---
Write-Host "Moving build output from $SourcePath to $DestinationPath ..."
Get-ChildItem -Path $SourcePath -Force | Move-Item -Destination $DestinationPath -Force

Write-Host "Deployment complete: $DestinationPath now contains the latest build." -ForegroundColor Green