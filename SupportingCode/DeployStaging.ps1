cls

# --- Pre-flight: IIS app pool management needs an elevated (administrator) PowerShell ---
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    throw "This script must run in an elevated PowerShell (Run as administrator). Nothing was changed."
}

<#
.SYNOPSIS
    Builds the commute-tracker (Angular) app for staging and moves the output into the IIS sub-application folder.

.DESCRIPTION
    Runs the Angular build with the "staging" configuration, which swaps
    src\environments\environment.ts for src\environments\environment.staging.ts
    (see angular.json), confirms the build produced a usable output folder, clears the
    destination folder, then moves the new build output into place.

    The build runs first, before the app pool is recycled or the destination is touched,
    so a failed build aborts the deployment and leaves the currently deployed site intact.

.NOTES
    - Adjust $ProjectRoot below to match the location of commute-tracker on your machine.
    - The script runs 'ng build' itself. Node/npm must be installed and the project's
      dependencies (node_modules) must already be restored in $ProjectRoot.
    - $BaseHref must match the IIS application path (and the rewrite target in web.config).
    - $BuildConfiguration is "staging" on purpose: "production" would swap in
      environment.prod.ts and "development" would keep the local dev API URL.
    - If IIS is actively serving the site, some files may be locked. The app pool recycle
      below handles that; set $AppPoolName to the pool serving the staging site.
#>

$ErrorActionPreference = 'Stop'

# --- Configuration (adjust as needed) ---
$ProjectRoot        = "E:\YellowCaddisDevelopment\YCDProjects\YCDWebs\commute-tracker"
$DistFolder         = Join-Path $ProjectRoot "dist\commute-tracker"
$DestinationPath    = "E:\YellowCaddisDevelopment\Webs\YCDWebs\commute-tracker"
$BuildConfiguration = "staging"
$BaseHref           = "/commute-tracker/"

# --- Build the Angular app ---
# Runs before anything on the server is touched. The configuration is passed
# explicitly because a bare 'ng build' defaults to production, which would
# swap in environment.prod.ts.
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
    throw "ng build failed with exit code $buildExitCode. Deployment aborted; the existing site was not modified."
}

# --- Build output location (Angular 17 esbuild builder outputs to a "browser" subfolder) ---
$SourcePath = Join-Path $DistFolder "browser"

# --- Validate source exists and actually contains a build ---
# Test-Path alone passes for an empty folder, which would wipe the live site and move
# nothing into it, so also require index.html.
if (-not (Test-Path (Join-Path $SourcePath "index.html"))) {
    Write-Error "No build found at: $SourcePath`nThe build finished but did not produce index.html. The existing site was not modified."
    exit 1
}

# --- Recycle the IIS app pool first to release file locks ---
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
