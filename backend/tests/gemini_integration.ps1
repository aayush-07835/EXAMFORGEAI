param(
  [string]$BackendExe = (Join-Path $PSScriptRoot '..\build\examforge-backend.exe'),
  [string]$UcrtBin = 'C:\msys64\ucrt64\bin'
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$tag=[guid]::NewGuid().ToString('N')
$testDb=Join-Path $root "database\gemini-test-$tag.sqlite3"
$mockLog=Join-Path $root "storage\temporary\gemini-mock-$tag.log"
$mockReady=Join-Path $root "storage\temporary\gemini-mock-$tag.ready"
$mockOut=Join-Path $root "storage\temporary\gemini-mock-$tag.out"
$mockErr=Join-Path $root "storage\temporary\gemini-mock-$tag.err"
$serverOut=Join-Path $root "storage\temporary\gemini-backend-$tag.out"
$serverErr=Join-Path $root "storage\temporary\gemini-backend-$tag.err"
$listener=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,0);$listener.Start();$mockPort=$listener.LocalEndpoint.Port;$listener.Stop()
$listener=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,0);$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
$env:PATH="$UcrtBin;$env:PATH";$env:APP_ENV='development';$env:HOST='127.0.0.1';$env:PORT="$port"
$env:DATABASE_PATH=$testDb;$env:UPLOAD_DIR=Join-Path $root 'storage\uploads';$env:TEMPORARY_DIR=Join-Path $root 'storage\temporary'
$env:CORS_ORIGIN='http://localhost:3000';$env:GEMINI_API_KEY='integration-test-key';$env:GEMINI_MODEL='gemini-test-model';$env:GEMINI_API_BASE_URL="http://127.0.0.1:$mockPort/v1beta";$env:REQUEST_TIMEOUT_SECONDS='5';$env:MAX_UPLOAD_MIB='100'
Add-Type -AssemblyName System.Net.Http
$mock=$null;$server=$null;$completed=$false;$client=[System.Net.Http.HttpClient]::new();$baseUrl="http://127.0.0.1:$port/api/v1";$passed=[System.Collections.Generic.List[string]]::new()
function Assert-Case([bool]$Condition,[string]$Name){if(-not $Condition){throw "FAILED: $Name"};$passed.Add($Name)}
function Send-Api([string]$Method,[string]$Path,[object]$Body=$null,[string]$Token=''){
  $req=[System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::new($Method),"$baseUrl$Path")
  if($null -ne $Body){$json=ConvertTo-Json -InputObject $Body -Depth 20 -Compress;$req.Content=[System.Net.Http.StringContent]::new($json,[Text.Encoding]::UTF8,'application/json')}
  if($Token){$req.Headers.Authorization=[System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$Token)}
  $response=$client.SendAsync($req).GetAwaiter().GetResult();$raw=$response.Content.ReadAsStringAsync().GetAwaiter().GetResult();$parsed=if($raw){ConvertFrom-Json -InputObject $raw}else{$null};$status=[int]$response.StatusCode
  $response.Dispose();$req.Dispose();return [pscustomobject]@{Status=$status;Data=$parsed;Raw=$raw}
}
function Send-Generation([string]$Token,[string]$Scenario,[string]$Idempotency,[bool]$Answers=$false,[bool]$Explanations=$false){
  $multipart=[System.Net.Http.MultipartFormDataContent]::new()
  $fields=@{subject='HTTP Gemini Test';topic='API Integration';questionType='mcq';difficulty='easy';questionCount='5';additionalInstructions="MOCK_CASE=$Scenario";includeAnswers=[string]$Answers.ToString().ToLowerInvariant();includeExplanations=[string]$Explanations.ToString().ToLowerInvariant()}
  foreach($field in $fields.GetEnumerator()){$part=[System.Net.Http.StringContent]::new([string]$field.Value,[Text.Encoding]::UTF8);$part.Headers.ContentDisposition=[System.Net.Http.Headers.ContentDispositionHeaderValue]::new('form-data');$part.Headers.ContentDisposition.Name='"'+$field.Key+'"';[void]$multipart.Add($part)}
  $file=[Text.Encoding]::UTF8.GetBytes('Study notes: the cell membrane regulates transport across the cell boundary and supports homeostasis.')
  $filePart=[System.Net.Http.ByteArrayContent]::new($file);$filePart.Headers.ContentType=[System.Net.Http.Headers.MediaTypeHeaderValue]::new('application/octet-stream');[void]$multipart.Add($filePart,'file','biology-notes.txt')
  $req=[System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post,"$baseUrl/questions/generate");$req.Content=$multipart;$req.Headers.Authorization=[System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$Token);[void]$req.Headers.TryAddWithoutValidation('Idempotency-Key',$Idempotency)
  try{$response=$client.SendAsync($req).GetAwaiter().GetResult()}catch{$message=$_.Exception.ToString();if(Test-Path -LiteralPath $serverErr){$message+="`nBackend error output: "+(Get-Content -LiteralPath $serverErr -Raw)};if(Test-Path -LiteralPath $serverOut){$message+="`nBackend output: "+(Get-Content -LiteralPath $serverOut -Raw)};if(Test-Path -LiteralPath $mockErr){$message+="`nMock error output: "+(Get-Content -LiteralPath $mockErr -Raw)};throw "Generation HTTP request failed: $message"};$raw=$response.Content.ReadAsStringAsync().GetAwaiter().GetResult();$status=[int]$response.StatusCode;$parsed=if($raw){ConvertFrom-Json -InputObject $raw}else{$null}
  $response.Dispose();$req.Dispose();$multipart.Dispose();return [pscustomobject]@{Status=$status;Data=$parsed;Raw=$raw}
}
function Get-Balance([string]$Token){(Send-Api 'GET' '/credits/balance' $null $Token).Data.data.availableCredits}
function Get-LedgerCount([string]$Token){(Send-Api 'GET' '/credits/transactions' $null $Token).Data.data.transactions.Count}
try{
  $mock=Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $PSScriptRoot 'gemini_mock_server.ps1'),'-Port',"$mockPort",'-LogPath',$mockLog,'-ReadyPath',$mockReady) -PassThru -WindowStyle Hidden -RedirectStandardOutput $mockOut -RedirectStandardError $mockErr
  $ready=$false;for($i=0;$i -lt 100;$i++){if(Test-Path -LiteralPath $mockReady){$ready=$true;break};if($mock.HasExited){break};Start-Sleep -Milliseconds 100};if(-not $ready){$diagnostic=if(Test-Path -LiteralPath $mockErr){Get-Content -LiteralPath $mockErr -Raw}else{'mock did not create readiness marker'};throw "Local Gemini mock failed to start: $diagnostic"};Assert-Case $ready 'local Gemini REST mock readiness'
  $server=Start-Process -FilePath $BackendExe -WorkingDirectory $root -PassThru -WindowStyle Hidden -RedirectStandardOutput $serverOut -RedirectStandardError $serverErr
  $health=$false;for($i=0;$i -lt 100;$i++){try{$r=$client.GetAsync("http://127.0.0.1:$port/health").GetAwaiter().GetResult();if([int]$r.StatusCode -eq 200){$health=$true;break}}catch{};Start-Sleep -Milliseconds 150};Assert-Case $health 'backend readiness'
  $email="gemini-$tag@example.test";$registered=Send-Api 'POST' '/auth/register' @{fullName='Gemini Test';email=$email;password='CorrectHorseBattery7!'}
  Assert-Case ($registered.Status -eq 201 -and $registered.Data.data.user.credits -eq 500) 'dedicated test account gets 500 credits'
  $token=$registered.Data.data.token
  $idem=[guid]::NewGuid().ToString();$success=Send-Generation $token 'valid' $idem $false $false
  if(-not($success.Status -eq 201 -and $success.Data.data.questions.Count -eq 5)){throw "Valid provider response returned HTTP $($success.Status): $($success.Raw)"}
  Assert-Case $true 'valid Gemini-shaped response is saved as a complete bank'
  $bank=$success.Data.data
  Assert-Case ($bank.questions[0].options.Count -eq 4 -and $bank.questions[0].options[0].id -and $null -eq $bank.questions[0].correctOptionId -and $null -eq $bank.questions[0].modelAnswer -and $null -eq $bank.questions[0].explanation) 'saved response uses frontend question shape and hides disabled answers'
  Assert-Case ((Get-Balance $token) -eq 495 -and (Get-LedgerCount $token) -eq 2) 'success deducts credits exactly once with ledger history'
  $replay=Send-Generation $token 'valid' $idem $false $false
  Assert-Case ($replay.Status -eq 200 -and $replay.Data.data.id -eq $bank.id -and (Get-Balance $token) -eq 495 -and (Get-LedgerCount $token) -eq 2) 'idempotent retry returns saved bank without duplicate deduction'
  $conflict=Send-Generation $token 'valid' $idem $true $false
  Assert-Case ($conflict.Status -eq 409 -and $conflict.Data.code -eq 'IDEMPOTENCY_CONFLICT' -and (Get-Balance $token) -eq 495) 'same key with different request is rejected'
  $withAnswers=Send-Generation $token 'valid' ([guid]::NewGuid().ToString()) $true $true
  Assert-Case ($withAnswers.Status -eq 201 -and $withAnswers.Data.data.questions[0].correctOptionId -and $withAnswers.Data.data.questions[0].modelAnswer -and $withAnswers.Data.data.questions[0].explanation) 'requested answer and explanation fields returned from saved bank'
  $other=Send-Api 'POST' '/auth/register' @{fullName='Isolation Test';email="isolation-$tag@example.test";password='CorrectHorseBattery7!'}
  $otherToken=$other.Data.data.token
  $otherBanks=Send-Api 'GET' '/library/banks' $null $otherToken
  Assert-Case ($otherBanks.Status -eq 200 -and $otherBanks.Data.data.banks.Count -eq 0) 'library listing is isolated by account'
  $otherBankDetail=Send-Api 'GET' "/library/banks/$($bank.id)" $null $otherToken
  $otherBankDelete=Send-Api 'DELETE' "/library/banks/$($bank.id)" @{} $otherToken
  Assert-Case ($otherBankDetail.Status -eq 404) 'bank detail rejects cross-account access'
  Assert-Case ($otherBankDelete.Status -eq 404) 'bank deletion rejects cross-account access'
  Assert-Case ((Send-Api 'GET' "/questions/$($bank.questions[0].id)" $null $otherToken).Status -eq 404) 'question retrieval rejects cross-account access'
  Assert-Case ((Send-Api 'GET' "/library/banks/$($bank.id)" $null $token).Status -eq 200 -and (Send-Api 'GET' "/questions/$($bank.questions[0].id)" $null $token).Status -eq 200) 'owner can retrieve bank details and individual questions'
  Assert-Case ((Send-Api 'POST' '/practice/start' @{bankId=$bank.id} $otherToken).Status -eq 404) 'practice start rejects another account bank'
  $practice=Send-Api 'POST' '/practice/start' @{bankId=$bank.id} $token
  $safeQuestion=$practice.Data.data.questions[0]
  Assert-Case ($practice.Status -eq 201 -and $safeQuestion.PSObject.Properties.Name -notcontains 'correctOptionId' -and $safeQuestion.PSObject.Properties.Name -notcontains 'explanation') 'practice start hides answers from the owner too'
  $submitted=Send-Api 'POST' '/practice/submit' @{sessionId=$practice.Data.data.sessionId;answers=@(@{questionId=$safeQuestion.id;selectedOptionId=$safeQuestion.options[0].id});durationSeconds=20} $token
  Assert-Case ($submitted.Status -eq 200 -and $submitted.Data.data.feedback[0].correctOptionId) 'practice submission persists post-submit answer feedback'
  Assert-Case ((Send-Api 'GET' "/practice/results/$($practice.Data.data.sessionId)" $null $token).Status -eq 200) 'owner can retrieve saved practice results'
  Assert-Case ((Send-Api 'POST' '/practice/submit' @{sessionId=$practice.Data.data.sessionId;answers=@();durationSeconds=20} $otherToken).Status -eq 404 -and (Send-Api 'GET' "/practice/results/$($practice.Data.data.sessionId)" $null $otherToken).Status -eq 404) 'practice submission and result retrieval reject cross-account access'
  $otherHistory=Send-Api 'GET' '/practice/history' $null $otherToken
  $otherSummary=Send-Api 'GET' '/dashboard/summary' $null $otherToken
  $otherActivity=Send-Api 'GET' '/dashboard/activity' $null $otherToken
  $otherUsage=Send-Api 'GET' '/dashboard/usage' $null $otherToken
  $otherUsageTotal=0;foreach($point in $otherUsage.Data.data.points){$otherUsageTotal+=$point.questionsGenerated+$point.questionsPracticed}
  Assert-Case ($otherHistory.Data.data.attempts.Count -eq 0 -and $otherSummary.Data.data.questionBankCount -eq 0 -and $otherSummary.Data.data.questionsGenerated -eq 0 -and $otherSummary.Data.data.practiceSessionsCount -eq 0 -and $otherSummary.Data.data.credits -eq 500 -and $otherSummary.Data.data.recentBanks.Count -eq 0 -and $otherActivity.Data.data.activities.Count -eq 0 -and $otherUsageTotal -eq 0) 'history dashboard activity and usage remain account-isolated'
  $ownerBankAfter=Send-Api 'GET' "/library/banks/$($bank.id)" $null $token
  if($ownerBankAfter.Status -ne 200){throw "Owner bank read after denied cross-account delete returned HTTP $($ownerBankAfter.Status) ($($ownerBankAfter.Data.code)); id='$($bank.id)'"}
  Assert-Case $true 'cross-account delete attempt preserves owner bank'
  foreach($case in @(
    @{name='malformed';status=422;code='INVALID_PROVIDER_OUTPUT'},
    @{name='duplicate';status=422;code='INVALID_PROVIDER_OUTPUT'},
    @{name='missing';status=422;code='INVALID_PROVIDER_OUTPUT'},
    @{name='provider_error';status=502;code='AI_PROVIDER_ERROR'},
    @{name='rate_limit';status=503;code='AI_PROVIDER_RATE_LIMITED'},
    @{name='timeout';status=504;code='AI_PROVIDER_TIMEOUT'}
  )){
    $before=Get-Balance $token;$beforeLedger=Get-LedgerCount $token;$out=Send-Generation $token $case.name ([guid]::NewGuid().ToString()) $true $false
    Assert-Case ($out.Status -eq $case.status -and $out.Data.code -eq $case.code) "$($case.name) provider failure handled with expected API error"
    Assert-Case ((Get-Balance $token) -eq $before -and (Get-LedgerCount $token) -eq ($beforeLedger+2)) "$($case.name) failure refunds once and records ledger entry"
  }
  $sqlite=Join-Path $UcrtBin 'sqlite3.exe'
  $escapedEmail=$email.Replace("'","''")
  & $sqlite $testDb "CREATE TRIGGER fail_bank BEFORE INSERT ON question_banks BEGIN SELECT RAISE(ABORT,'injected test failure'); END;" | Out-Null
  $before=Get-Balance $token;$dbFailure=Send-Generation $token 'valid' ([guid]::NewGuid().ToString()) $true $false
  Assert-Case ($dbFailure.Status -eq 500 -and $dbFailure.Data.code -eq 'DATABASE_ERROR' -and (Get-Balance $token) -eq $before) 'database save failure rolls back and refunds reserved credits'
  & $sqlite $testDb 'DROP TRIGGER fail_bank;' | Out-Null
  $zeroUser=Send-Api 'POST' '/auth/register' @{fullName='Insufficient Test';email="poor-$tag@example.test";password='CorrectHorseBattery7!'}
  $poorToken=$zeroUser.Data.data.token;$poorEmail="poor-$tag@example.test".Replace("'","''")
  & $sqlite $testDb "UPDATE credits SET balance=0 WHERE user_id=(SELECT id FROM users WHERE email='$poorEmail');" | Out-Null
  $insufficient=Send-Generation $poorToken 'valid' ([guid]::NewGuid().ToString()) $false $false
  Assert-Case ($insufficient.Status -eq 402 -and $insufficient.Data.code -eq 'INSUFFICIENT_CREDITS' -and (Get-Balance $poorToken) -eq 0) 'insufficient balance rejects generation without negative credits'
  $mockCalls=Get-Content -LiteralPath $mockLog
  foreach($row in $mockCalls){$parts=$row.Split('|');Assert-Case ($parts.Count -eq 4 -and $parts[1] -eq 'True' -and $parts[2] -eq 'True' -and $parts[3] -eq 'True') 'Gemini request has backend API key header, correct REST route, and structured JSON config'}
  $counts=@{};foreach($row in $mockCalls){$name=$row.Split('|')[0];if(-not $counts.ContainsKey($name)){$counts[$name]=0};$counts[$name]++}
  foreach($name in @('malformed','duplicate','missing','provider_error','rate_limit','timeout')){Assert-Case ($counts[$name] -eq 2) "$name retry is bounded to two provider attempts"}
  Assert-Case ($counts['valid'] -eq 3) 'successful requests include one idempotency replay and one answer-enabled generation'
  Write-Output ('Gemini integration checks passed: '+($passed -join ', '));$completed=$true
}finally{
  $client.Dispose();if($server){Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue};if($mock){Stop-Process -Id $mock.Id -Force -ErrorAction SilentlyContinue};Start-Sleep -Milliseconds 250
  if($completed){foreach($path in @($testDb,$testDb+'-wal',$testDb+'-shm',$mockLog,$mockReady,$mockOut,$mockErr,$serverOut,$serverErr)){if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path -Force}}}
}
