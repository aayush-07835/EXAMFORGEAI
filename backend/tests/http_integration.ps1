param(
  [string]$BackendExe = (Join-Path $PSScriptRoot '..\build\examforge-backend.exe'),
  [string]$UcrtBin = 'C:\msys64\ucrt64\bin'
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$testDb = Join-Path $root ('database\http-test-' + [guid]::NewGuid().ToString('N') + '.sqlite3')
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
$env:PATH = "$UcrtBin;$env:PATH"
$env:PORT = "$port"; $env:HOST = '127.0.0.1'; $env:APP_ENV = 'development'
$env:DATABASE_PATH = $testDb; $env:UPLOAD_DIR = Join-Path $root 'storage\uploads'
$env:TEMPORARY_DIR = Join-Path $root 'storage\temporary'; $env:CORS_ORIGIN = 'http://localhost:3000'
$env:GEMINI_API_KEY = ''; $env:SESSION_HOURS = '24'; $env:MAX_UPLOAD_MIB = '100'
Add-Type -AssemblyName System.Net.Http
$server = Start-Process -FilePath $BackendExe -WorkingDirectory $root -PassThru -WindowStyle Hidden
$client = [System.Net.Http.HttpClient]::new(); $baseUrl = "http://127.0.0.1:$port/api/v1"; $passed = [System.Collections.Generic.List[string]]::new()
function Send-Api([string]$Method, [string]$Path, [object]$Body = $null, [string]$Token = '', [string]$Origin = '') {
  $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::new($Method), "$baseUrl$Path")
  if ($null -ne $Body) { $json = ConvertTo-Json -InputObject $Body -Depth 20 -Compress; $req.Content = [System.Net.Http.StringContent]::new($json, [Text.Encoding]::UTF8, 'application/json') }
  if ($Token) { $req.Headers.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $Token) }
  if ($Origin) { [void]$req.Headers.TryAddWithoutValidation('Origin', $Origin) }
  $response = $client.SendAsync($req).GetAwaiter().GetResult()
  $raw = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
  $parsed = if ($raw) { ConvertFrom-Json -InputObject $raw } else { $null }
  return [pscustomobject]@{ Status = [int]$response.StatusCode; Data = $parsed; Headers = $response.Headers; Raw = $raw }
}
function Send-Generation([byte[]]$Bytes, [string]$Filename, [string]$Token) {
  $multipart = [System.Net.Http.MultipartFormDataContent]::new()
  foreach ($field in @{ subject='HTTP Test'; topic='Upload'; questionType='mcq'; difficulty='easy'; questionCount='5'; additionalInstructions=''; includeAnswers='true'; includeExplanations='false' }.GetEnumerator()) {
    $part = [System.Net.Http.StringContent]::new([string]$field.Value, [Text.Encoding]::UTF8)
    $part.Headers.ContentDisposition = [System.Net.Http.Headers.ContentDispositionHeaderValue]::new('form-data')
    $part.Headers.ContentDisposition.Name = '"' + $field.Key + '"'
    [void]$multipart.Add($part)
  }
  $filePart = [System.Net.Http.ByteArrayContent]::new($Bytes)
  $filePart.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::new('application/octet-stream')
  [void]$multipart.Add($filePart, 'file', $Filename)
  $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, "$baseUrl/questions/generate")
  $req.Content = $multipart; $req.Headers.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $Token)
  [void]$req.Headers.TryAddWithoutValidation('Idempotency-Key', [guid]::NewGuid().ToString())
  $response = $client.SendAsync($req).GetAwaiter().GetResult(); $raw = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
  $parsed = if ($raw) { ConvertFrom-Json -InputObject $raw } else { $null }
  $response.Dispose(); $req.Dispose(); $multipart.Dispose()
  return [pscustomobject]@{ Status = [int]$response.StatusCode; Data = $parsed; Raw = $raw }
}
function Send-OversizedHeader([string]$Token) {
  $tcp = [System.Net.Sockets.TcpClient]::new('127.0.0.1', $port)
  $stream = $tcp.GetStream(); $stream.ReadTimeout = 3000
  $header = "POST /api/v1/questions/generate HTTP/1.1`r`nHost: 127.0.0.1:$port`r`nAuthorization: Bearer $Token`r`nIdempotency-Key: 12345678-1234-4234-8234-123456789abc`r`nContent-Type: multipart/form-data; boundary=test-boundary`r`nContent-Length: 105000000`r`nConnection: close`r`n`r`n"
  $bytes = [Text.Encoding]::ASCII.GetBytes($header); $stream.Write($bytes, 0, $bytes.Length); $stream.Flush()
  $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::ASCII); $line = $reader.ReadLine(); $response = $line
  while (($line = $reader.ReadLine()) -ne '' -and $null -ne $line) { if ($line -match '^$') { break } }
  $reader.Dispose(); $tcp.Dispose(); return $response
}
function Assert-Case([bool]$Condition, [string]$Name) { if (-not $Condition) { throw "FAILED: $Name" }; $passed.Add($Name) }
try {
  $ready = $false
  for ($i = 0; $i -lt 100; $i++) { try { $health = $client.GetAsync("http://127.0.0.1:$port/health").GetAwaiter().GetResult(); if ([int]$health.StatusCode -eq 200) { $ready = $true; break } } catch { Start-Sleep -Milliseconds 150 } }
  Assert-Case $ready 'health readiness'
  $email = 'http-' + [guid]::NewGuid().ToString('N') + '@example.test'
  $payload = @{ fullName = 'HTTP Test'; email = $email; password = 'CorrectHorseBattery7!' }
  $registered = Send-Api 'POST' '/auth/register' $payload
  Assert-Case ($registered.Status -eq 201 -and $registered.Data.data.user.credits -eq 500) 'registration grants exactly 500 credits'
  $token = $registered.Data.data.token
  $duplicate = Send-Api 'POST' '/auth/register' $payload
  Assert-Case ($duplicate.Status -eq 409 -and $duplicate.Data.code -eq 'EMAIL_EXISTS') 'duplicate registration rejected'
  $login = Send-Api 'POST' '/auth/login' @{ email = $email; password = $payload.password; rememberMe = $true }
  Assert-Case ($login.Status -eq 200 -and $login.Data.data.user.email -eq $email) 'valid login'
  $wrong = Send-Api 'POST' '/auth/login' @{ email = $email; password = 'wrong-password' }
  Assert-Case ($wrong.Status -eq 401 -and $wrong.Data.code -eq 'INVALID_CREDENTIALS') 'incorrect password rejected'
  $me = Send-Api 'GET' '/users/me' $null $token
  Assert-Case ($me.Status -eq 200 -and $me.Data.data.user.id -eq $registered.Data.data.user.id) 'authenticated profile retrieval'
  $invalid = Send-Api 'GET' '/users/me' $null 'invalid-session-token-value'
  Assert-Case ($invalid.Status -eq 401) 'invalid session rejected'
  $balance = Send-Api 'GET' '/credits/balance' $null $token
  $ledger = Send-Api 'GET' '/credits/transactions' $null $token
  Assert-Case ($balance.Status -eq 200 -and $balance.Data.data.availableCredits -eq 500 -and $ledger.Data.data.transactions.Count -eq 1) 'credit balance and initial ledger grant'
  $profile = Send-Api 'PUT' '/users/profile' @{ fullName = 'Updated HTTP Test'; institution = 'Example University'; targetExam = 'Finals' } $token
  Assert-Case ($profile.Status -eq 200 -and $profile.Data.data.user.fullName -eq 'Updated HTTP Test') 'profile update'
  $prefs = Send-Api 'PUT' '/users/preferences' @{ weeklySummary = $false } $token
  Assert-Case ($prefs.Status -eq 200 -and $prefs.Data.data.preferences.weeklySummary -eq $false) 'preference update'
  $reset = Send-Api 'POST' '/auth/forgot-password' @{ email = $email }
  Assert-Case ($reset.Status -eq 200 -and $reset.Data.data.sent -eq $false -and $reset.Data.data.delivery -eq 'not_configured') 'truthful password recovery response'
  $missing = Send-Api 'GET' '/library/banks/not-a-real-bank' $null $token
  Assert-Case ($missing.Status -eq 404) 'unknown owned resource safely returns not found'
  $validTxt = [Text.Encoding]::UTF8.GetBytes('Valid extracted study notes for upload validation.')
  $txtUpload = Send-Generation $validTxt 'valid.txt' $token
  if ($txtUpload.Status -ne 503 -or $txtUpload.Data.code -ne 'AI_NOT_CONFIGURED') { throw "TXT multipart upload returned HTTP $($txtUpload.Status): $($txtUpload.Raw)" }
  Assert-Case ($txtUpload.Status -eq 503 -and $txtUpload.Data.code -eq 'AI_NOT_CONFIGURED') 'TXT multipart upload extracted before provider configuration check'
  $badPdf = Send-Generation ([Text.Encoding]::ASCII.GetBytes('not a PDF')) 'invalid.pdf' $token
  Assert-Case ($badPdf.Status -eq 422 -and $badPdf.Data.code -eq 'INVALID_DOCUMENT') 'invalid PDF content rejected'
  Assert-Case ((Send-OversizedHeader $token) -match ' 413 ') 'oversized upload request rejected before body transfer'
  $cors = Send-Api 'OPTIONS' '/users/me' $null '' 'http://localhost:3000'
  Assert-Case ($cors.Status -eq 204 -and $cors.Headers.Contains('Access-Control-Allow-Origin')) 'configured CORS preflight'
  $secondLogin = Send-Api 'POST' '/auth/login' @{ email = $email; password = $payload.password }
  $sha = [Security.Cryptography.SHA256]::Create()
  $tokenHashBytes = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($secondLogin.Data.data.token)); $sha.Dispose()
  $tokenHash = [BitConverter]::ToString($tokenHashBytes).Replace('-', '').ToLowerInvariant()
  $sqlite = Join-Path $UcrtBin 'sqlite3.exe'
  & $sqlite $testDb "UPDATE sessions SET expires_at=0 WHERE token_hash='$tokenHash';" | Out-Null
  $expired = Send-Api 'GET' '/users/me' $null $secondLogin.Data.data.token
  Assert-Case ($expired.Status -eq 401) 'expired session rejected'
  $logout = Send-Api 'POST' '/auth/logout' @{} $token
  Assert-Case ($logout.Status -eq 200 -and (Send-Api 'GET' '/users/me' $null $token).Status -eq 401) 'logout revokes server session'
  Write-Output ('HTTP integration checks passed: ' + ($passed -join ', '))
} finally {
  $client.Dispose()
  Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 250
  foreach ($suffix in @('', '-wal', '-shm')) { $path = $testDb + $suffix; if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Force } }
}
