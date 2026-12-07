param([string]$BackendExe=(Join-Path $PSScriptRoot '..\build\examforge-backend.exe'),[string]$UcrtBin='C:\msys64\ucrt64\bin')
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path;$tag=[guid]::NewGuid().ToString('N')
$db=Join-Path $root "database\browser-test-$tag.sqlite3";$tmp=Join-Path $root 'storage\temporary';$upload=Join-Path $root 'storage\uploads'
$ready=Join-Path $tmp "browser-mock-$tag.ready";$mockLog=Join-Path $tmp "browser-mock-$tag.log";$mockOut=Join-Path $tmp "browser-mock-$tag.out";$mockErr=Join-Path $tmp "browser-mock-$tag.err"
$backendOut=Join-Path $tmp "browser-backend-$tag.out";$backendErr=Join-Path $tmp "browser-backend-$tag.err";$viteOut=Join-Path $tmp "browser-vite-$tag.out";$viteErr=Join-Path $tmp "browser-vite-$tag.err"
$fixture=Join-Path $env:TEMP "examforge-browser-$tag.txt";$profile=Join-Path $env:TEMP "examforge-chrome-$tag";$nodePath=Join-Path $PSScriptRoot 'browser_smoke.mjs'
function Get-FreePort{$l=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,0);$l.Start();$p=$l.LocalEndpoint.Port;$l.Stop();return $p}
$backendPort=Get-FreePort;$mockPort=Get-FreePort;$cdpPort=Get-FreePort;$frontPort=Get-FreePort
$env:PATH="$UcrtBin;$env:PATH";$env:APP_ENV='development';$env:HOST='127.0.0.1';$env:PORT="$backendPort";$env:DATABASE_PATH=$db
$env:UPLOAD_DIR=$upload;$env:TEMPORARY_DIR=$tmp;$env:CORS_ORIGIN="http://127.0.0.1:$frontPort";$env:GEMINI_API_KEY='integration-test-key';$env:GEMINI_API_BASE_URL="http://127.0.0.1:$mockPort/v1beta";$env:GEMINI_MODEL='gemini-test-model';$env:REQUEST_TIMEOUT_SECONDS='15';$env:MAX_UPLOAD_MIB='100'
$env:VITE_API_BASE_URL="http://127.0.0.1:$backendPort/api/v1";$env:VITE_APP_MODE='api'
Add-Type -AssemblyName System.Net.Http
$mock=$null;$backend=$null;$vite=$null;$chrome=$null;$completed=$false
try{
  [IO.File]::WriteAllText($fixture,'Browser test study notes: cell membranes regulate transport and support homeostasis.',[Text.Encoding]::UTF8)
  $mock=Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $PSScriptRoot 'gemini_mock_server.ps1'),'-Port',"$mockPort",'-LogPath',$mockLog,'-ReadyPath',$ready) -PassThru -WindowStyle Hidden -RedirectStandardOutput $mockOut -RedirectStandardError $mockErr
  for($i=0;$i -lt 100 -and -not(Test-Path -LiteralPath $ready);$i++){if($mock.HasExited){throw 'Gemini mock server exited before startup'};Start-Sleep -Milliseconds 100};if(-not(Test-Path -LiteralPath $ready)){throw 'Timed out starting Gemini mock server'}
  $backend=Start-Process -FilePath $BackendExe -WorkingDirectory $root -PassThru -WindowStyle Hidden -RedirectStandardOutput $backendOut -RedirectStandardError $backendErr
  $frontendDir=Join-Path $root 'frontend';$vite=Start-Process -FilePath (Get-Command npm.cmd).Source -ArgumentList @('run','dev','--','--host','127.0.0.1','--port',"$frontPort",'--strictPort') -WorkingDirectory $frontendDir -PassThru -WindowStyle Hidden -RedirectStandardOutput $viteOut -RedirectStandardError $viteErr
  $client=[System.Net.Http.HttpClient]::new();$client.Timeout=[TimeSpan]::FromSeconds(3);try{
    $backReady=$false;$frontReady=$false
    for($i=0;$i -lt 120;$i++){
      if(-not $backReady){try{$r=$client.GetAsync("http://127.0.0.1:$backendPort/health").GetAwaiter().GetResult();$backReady=[int]$r.StatusCode -eq 200}catch{}}
      if(-not $frontReady){try{$r=$client.GetAsync("http://127.0.0.1:$frontPort/").GetAwaiter().GetResult();$frontReady=[int]$r.StatusCode -eq 200}catch{}}
      if($backReady -and $frontReady){break};Start-Sleep -Milliseconds 250
    }
    if(-not $backReady -or -not $frontReady){throw 'C backend or Vite server failed readiness; inspect the per-run log files in storage/temporary'}
    Write-Output 'C backend and isolated Vite server are ready'
  }finally{$client.Dispose()}
  $chromePath='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe';if(-not(Test-Path -LiteralPath $chromePath)){$chromePath='C:\Program Files\Google\Chrome\Application\chrome.exe'}
  if(-not(Test-Path -LiteralPath $chromePath)){throw 'No installed Edge or Chrome browser was found'}
  $chrome=Start-Process -FilePath $chromePath -ArgumentList @('--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--no-proxy-server',"--remote-debugging-port=$cdpPort","--user-data-dir=$profile","http://127.0.0.1:$frontPort/#/") -PassThru -WindowStyle Hidden
  $debugReady=$false;for($i=0;$i -lt 100;$i++){try{$r=Invoke-RestMethod -Uri "http://127.0.0.1:$cdpPort/json/version" -TimeoutSec 1;if($r.webSocketDebuggerUrl){$debugReady=$true;break}}catch{};Start-Sleep -Milliseconds 100};if(-not $debugReady){throw 'Browser DevTools protocol did not become available'}
  $node=(Get-Command node.exe).Source;& $node $nodePath $cdpPort $fixture $frontPort;if($LASTEXITCODE -ne 0){throw "Browser smoke test failed with exit code $LASTEXITCODE"};$completed=$true
}finally{
  if($chrome){Stop-Process -Id $chrome.Id -Force -ErrorAction SilentlyContinue};if($vite){Stop-Process -Id $vite.Id -Force -ErrorAction SilentlyContinue};if($backend){Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue};if($mock){Stop-Process -Id $mock.Id -Force -ErrorAction SilentlyContinue};Start-Sleep -Milliseconds 300
  foreach($path in @($db,$db+'-wal',$db+'-shm',$ready,$mockLog,$mockOut,$mockErr,$backendOut,$backendErr,$viteOut,$viteErr,$fixture)){if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue}}
  if(Test-Path -LiteralPath $profile){$resolved=(Resolve-Path -LiteralPath $profile).Path;if($resolved.StartsWith($env:TEMP,[StringComparison]::OrdinalIgnoreCase)){Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction SilentlyContinue}}
}
