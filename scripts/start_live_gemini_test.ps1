param(
  [string]$UcrtBin = 'C:\msys64\ucrt64\bin',
  [switch]$ReuseLatestTestData,
  [switch]$RunProviderProbe
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$backendExe = Join-Path $root 'backend\build\examforge-backend.exe'
$diagnosticExe = Join-Path $root 'backend\build-gemini-schema-fix\examforge-backend.exe'
if (Test-Path -LiteralPath $diagnosticExe) { $backendExe = $diagnosticExe }
if (-not (Test-Path -LiteralPath $backendExe)) {
  throw "C backend executable not found: $backendExe. Build the existing backend first."
}

if ($ReuseLatestTestData) {
  $existingDb = @(Get-ChildItem -LiteralPath (Join-Path $root 'database') -Filter 'live-gemini-*.sqlite3' -File)
  if ($existingDb.Count -ne 1) {
    throw "Expected exactly one existing live-gemini test database; found $($existingDb.Count). No database was changed."
  }
  $tag = $existingDb[0].BaseName.Substring('live-gemini-'.Length)
  $relativeDb = "database/$($existingDb[0].Name)"
  $relativeUploads = "storage/uploads/live-gemini-$tag"
  $relativeTemporary = "storage/temporary/live-gemini-$tag"
  foreach ($relativePath in @($relativeUploads, $relativeTemporary)) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $relativePath) -PathType Container)) {
      throw "Existing live-test storage path is missing: $relativePath. No database was changed."
    }
  }
} else {
  $tag = [guid]::NewGuid().ToString('N')
  $relativeDb = "database/live-gemini-$tag.sqlite3"
  $relativeUploads = "storage/uploads/live-gemini-$tag"
  $relativeTemporary = "storage/temporary/live-gemini-$tag"
  foreach ($relativePath in @($relativeDb, $relativeUploads, $relativeTemporary)) {
    if (Test-Path -LiteralPath (Join-Path $root $relativePath)) {
      throw "Refusing to reuse existing live-test path: $relativePath"
    }
  }
}

$env:PATH = "$UcrtBin;$env:PATH"
$env:APP_ENV = 'development'
$env:HOST = '127.0.0.1'
$env:PORT = '8080'
$env:DATABASE_PATH = $relativeDb
$env:UPLOAD_DIR = $relativeUploads
$env:TEMPORARY_DIR = $relativeTemporary
$env:CORS_ORIGIN = 'http://localhost:3001'
$env:SESSION_HOURS = '24'
$env:MAX_UPLOAD_MIB = '100'
$env:REQUEST_TIMEOUT_SECONDS = '90'
$env:GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
$env:GEMINI_MODEL = 'gemini-3.5-flash-lite'

$secure = $null
$pointer = [IntPtr]::Zero
$exitCode = 1
Push-Location $root
try {
  $secure = Read-Host 'Gemini API key (hidden input)' -AsSecureString
  if ($secure.Length -eq 0) { throw 'A Gemini API key is required for this live test.' }
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  $env:GEMINI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  if ($RunProviderProbe) {
    $probeOutput = @(& $backendExe --gemini-probe 2>&1 | ForEach-Object { $_.ToString() })
    $probeExitCode = $LASTEXITCODE
    $probeReport = Join-Path $root "storage\temporary\gemini-live-probe-$tag.txt"
    Set-Content -LiteralPath $probeReport -Value $probeOutput -Encoding utf8
    Write-Host "C/libcurl Gemini probe exit code: $probeExitCode"
    Write-Host "Sanitized probe summary saved to: $probeReport"
    $probeOutput | ForEach-Object { Write-Host $_ }
  }
  Write-Host "Starting isolated live test backend on http://localhost:8080 (database: $relativeDb; provider diagnostics: enabled in development)"
  & $backendExe
  $exitCode = $LASTEXITCODE
} finally {
  if ($pointer -ne [IntPtr]::Zero) {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  }
  if ($secure) { $secure.Dispose() }
  [Environment]::SetEnvironmentVariable('GEMINI_API_KEY', $null, 'Process')
  Pop-Location
}

exit $exitCode
