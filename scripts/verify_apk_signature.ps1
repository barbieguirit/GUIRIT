# Verify APK signature using Android apksigner. Produces signature-report.txt alongside the APK.
# Usage:
#   .\scripts\verify_apk_signature.ps1 -ApkPath "android\app\build\outputs\apk\release\VeraBelle-release-v1.0.1.apk"
param(
  [string]$ApkPath = "android\app\build\outputs\apk\release\VeraBelle-release-v1.0.1.apk"
)

if (-not (Test-Path $ApkPath)) {
  Write-Error "APK not found: $ApkPath"
  exit 2
}

# Try to locate apksigner
$androidHome = $env:ANDROID_SDK_ROOT -or $env:ANDROID_HOME
$apksigner = $null
if ($androidHome) {
  $candidates = Get-ChildItem -Path (Join-Path $androidHome 'build-tools') -Directory -ErrorAction SilentlyContinue | ForEach-Object { Join-Path $_.FullName 'apksigner.bat' }
  foreach ($c in $candidates) { if (Test-Path $c) { $apksigner = $c; break } }
}

if (-not $apksigner) {
  Write-Warning "Could not locate apksigner automatically. Please ensure Android Build Tools are installed and ANDROID_SDK_ROOT or ANDROID_HOME is set."
  Write-Output "You can run: apksigner verify --print-certs <apk>"
  exit 3
}

$report = Join-Path (Split-Path $ApkPath) 'signature-report.txt'
Write-Output "Running: $apksigner verify --print-certs $ApkPath"
& $apksigner verify --print-certs $ApkPath 2>&1 | Tee-Object -FilePath $report

Write-Output "Signature report written to: $report"
