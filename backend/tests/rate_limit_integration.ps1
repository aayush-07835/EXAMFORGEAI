param([string]$BackendExe=(Join-Path $PSScriptRoot '..\build\examforge-backend.exe'),[string]$UcrtBin='C:\msys64\ucrt64\bin')
$ErrorActionPreference='Stop';$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path;$tag=[guid]::NewGuid().ToString('N')
$db=Join-Path $root "database\rate-test-$tag.sqlite3";$out=Join-Path $env:TEMP "examforge-rate-$tag.out";$err=Join-Path $env:TEMP "examforge-rate-$tag.err"
$listener=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,0);$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
$env:PATH="$UcrtBin;$env:PATH";$env:APP_ENV='production';$env:HOST='127.0.0.1';$env:PORT="$port";$env:DATABASE_PATH=$db;$env:UPLOAD_DIR=Join-Path $root 'storage\uploads';$env:TEMPORARY_DIR=Join-Path $root 'storage\temporary';$env:CORS_ORIGIN='http://localhost:3000';$env:GEMINI_API_KEY=''
Add-Type -AssemblyName System.Net.Http;$client=[System.Net.Http.HttpClient]::new();$server=$null
try{
  $server=Start-Process -FilePath $BackendExe -WorkingDirectory $root -PassThru -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err
  $ready=$false;for($i=0;$i -lt 100;$i++){try{$r=$client.GetAsync("http://127.0.0.1:$port/health").GetAwaiter().GetResult();if([int]$r.StatusCode -eq 200){$ready=$true;break}}catch{};Start-Sleep -Milliseconds 100};if(-not $ready){throw 'Backend readiness failed'}
  $base="http://127.0.0.1:$port/api/v1";$email="rate-$tag@example.test";$body=ConvertTo-Json @{fullName='Rate Test';email=$email;password='CorrectHorseBattery7!'} -Compress
  $register=$client.PostAsync("$base/auth/register",[System.Net.Http.StringContent]::new($body,[Text.Encoding]::UTF8,'application/json')).GetAwaiter().GetResult();$account=ConvertFrom-Json -InputObject $register.Content.ReadAsStringAsync().GetAwaiter().GetResult();if([int]$register.StatusCode -ne 201){throw 'Dedicated rate test registration failed'}
  $token=$account.data.token;$statuses=[System.Collections.Generic.List[int]]::new()
  for($i=0;$i -lt 11;$i++){
    $request=[System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post,"$base/questions/generate");$request.Content=[System.Net.Http.StringContent]::new('');$request.Content.Headers.ContentType=[System.Net.Http.Headers.MediaTypeHeaderValue]::new('multipart/form-data');$request.Headers.Authorization=[System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$token)
    try{$response=$client.SendAsync($request).GetAwaiter().GetResult();$statuses.Add([int]$response.StatusCode);$response.Dispose()}finally{$request.Dispose()}
  }
  if(@($statuses|Where-Object{$_ -eq 400}).Count -ne 10 -or $statuses[10] -ne 429){throw "Expected ten validation responses then HTTP 429; received $($statuses -join ',')"}
  $balanceRequest=[System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Get,"$base/credits/balance");$balanceRequest.Headers.Authorization=[System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$token);$balanceResponse=$client.SendAsync($balanceRequest).GetAwaiter().GetResult();$balance=ConvertFrom-Json -InputObject $balanceResponse.Content.ReadAsStringAsync().GetAwaiter().GetResult();$balanceResponse.Dispose();$balanceRequest.Dispose()
  if($balance.data.availableCredits -ne 500){throw 'Rejected generation requests changed the credit balance'}
  Write-Output 'Production generation-rate integration passed: 10 requests allowed to validate, request 11 returns 429, credits unchanged.'
}finally{
  $client.Dispose();if($server){Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue};Start-Sleep -Milliseconds 250
  foreach($path in @($db,$db+'-wal',$db+'-shm',$out,$err)){if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue}}
}
