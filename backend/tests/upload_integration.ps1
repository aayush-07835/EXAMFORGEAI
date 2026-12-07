param(
  [string]$BackendExe=(Join-Path $PSScriptRoot '..\build\examforge-backend.exe'),
  [string]$UcrtBin='C:\msys64\ucrt64\bin'
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path;$tag=[guid]::NewGuid().ToString('N')
$testDb=Join-Path $root "database\upload-test-$tag.sqlite3";$largeFile=Join-Path $env:TEMP "examforge-100mib-$tag.txt";$serverOut=Join-Path $env:TEMP "examforge-upload-$tag.out";$serverErr=Join-Path $env:TEMP "examforge-upload-$tag.err"
$listener=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,0);$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
$env:PATH="$UcrtBin;$env:PATH";$env:APP_ENV='development';$env:HOST='127.0.0.1';$env:PORT="$port";$env:DATABASE_PATH=$testDb
$env:UPLOAD_DIR=Join-Path $root 'storage\uploads';$env:TEMPORARY_DIR=Join-Path $root 'storage\temporary';$env:CORS_ORIGIN='http://localhost:3000';$env:GEMINI_API_KEY='';$env:MAX_UPLOAD_MIB='100'
Add-Type -AssemblyName System.Net.Http
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$client=[System.Net.Http.HttpClient]::new();$server=$null;$passed=[System.Collections.Generic.List[string]]::new();$completed=$false;$base="http://127.0.0.1:$port/api/v1"
function Assert-Case([bool]$Condition,[string]$Name){if(-not $Condition){throw "FAILED: $Name"};$passed.Add($Name)}
function New-Multipart([string]$Path,[string]$Filename){
  $form=[System.Net.Http.MultipartFormDataContent]::new();$fields=@{subject='Upload Integration';topic='File validation';questionType='mcq';difficulty='easy';questionCount='5';additionalInstructions='';includeAnswers='false';includeExplanations='false'}
  foreach($field in $fields.GetEnumerator()){$item=[System.Net.Http.StringContent]::new([string]$field.Value,[Text.Encoding]::UTF8);$item.Headers.ContentDisposition=[System.Net.Http.Headers.ContentDispositionHeaderValue]::new('form-data');$item.Headers.ContentDisposition.Name='"'+$field.Key+'"';[void]$form.Add($item)}
  $stream=[IO.File]::OpenRead($Path);$file=[System.Net.Http.StreamContent]::new($stream);$file.Headers.ContentType=[System.Net.Http.Headers.MediaTypeHeaderValue]::new('application/octet-stream');[void]$form.Add($file,'file',$Filename);return [pscustomobject]@{Form=$form;Stream=$stream}
}
function Send-File([string]$Path,[string]$Filename,[string]$Token){
  $upload=New-Multipart $Path $Filename;$req=[System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post,"$base/questions/generate");$req.Content=$upload.Form;$req.Headers.Authorization=[System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$Token);[void]$req.Headers.TryAddWithoutValidation('Idempotency-Key',[guid]::NewGuid().ToString())
  try{$response=$client.SendAsync($req).GetAwaiter().GetResult();$raw=$response.Content.ReadAsStringAsync().GetAwaiter().GetResult();return [pscustomobject]@{Status=[int]$response.StatusCode;Data=(ConvertFrom-Json -InputObject $raw);Raw=$raw}}finally{if($response){$response.Dispose()};$req.Dispose();$upload.Form.Dispose();$upload.Stream.Dispose()}
}
function New-ValidPdf([string]$Path){
  $s=[System.Text.StringBuilder]::new();$offsets=[System.Collections.Generic.List[int64]]::new();[void]$s.Append("%PDF-1.4`n")
  $objects=@('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj', '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj', '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >> endobj')
  foreach($obj in $objects){$offsets.Add($s.Length);[void]$s.Append($obj+"`n")}
  $content='BT /F1 12 Tf 72 720 Td (The membrane regulates transport.) Tj ET';$offsets.Add($s.Length);[void]$s.Append("4 0 obj << /Length $($content.Length) >> stream`n$content`nendstream endobj`n")
  $offsets.Add($s.Length);[void]$s.Append("5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj`n");$xref=$s.Length;[void]$s.Append("xref`n0 6`n0000000000 65535 f `n")
  foreach($offset in $offsets){[void]$s.Append($offset.ToString('D10')+' 00000 n '+"`n")};[void]$s.Append("trailer << /Size 6 /Root 1 0 R >>`nstartxref`n$xref`n%%EOF`n");[IO.File]::WriteAllText($Path,$s.ToString(),[Text.Encoding]::ASCII)
}
try{
  $server=Start-Process -FilePath $BackendExe -WorkingDirectory $root -PassThru -WindowStyle Hidden -RedirectStandardOutput $serverOut -RedirectStandardError $serverErr
  $ready=$false;for($i=0;$i -lt 100;$i++){try{$health=$client.GetAsync("http://127.0.0.1:$port/health").GetAwaiter().GetResult();if([int]$health.StatusCode -eq 200){$ready=$true;break}}catch{};Start-Sleep -Milliseconds 100};Assert-Case $ready 'upload-test backend ready'
  $email="upload-$tag@example.test";$reg=$client.PostAsync("$base/auth/register",[System.Net.Http.StringContent]::new((ConvertTo-Json @{fullName='Upload Test';email=$email;password='CorrectHorseBattery7!'} -Compress),[Text.Encoding]::UTF8,'application/json')).GetAwaiter().GetResult();$account=ConvertFrom-Json -InputObject $reg.Content.ReadAsStringAsync().GetAwaiter().GetResult();$token=$account.data.token;Assert-Case ($reg.StatusCode -eq 201) 'dedicated upload test account created'
  $txt=Join-Path $env:TEMP "examforge-valid-$tag.txt";[IO.File]::WriteAllText($txt,'Study notes contain readable biological text.',[Text.Encoding]::UTF8)
  $beforeUploads=(Get-ChildItem -LiteralPath $env:UPLOAD_DIR -File|Measure-Object).Count;$small=Send-File $txt 'valid.txt' $token
  Assert-Case ($small.Status -eq 503 -and $small.Data.code -eq 'AI_NOT_CONFIGURED') 'valid TXT streams through validation and extraction before provider configuration check'
  $pdf=Join-Path $env:TEMP "examforge-valid-$tag.pdf";New-ValidPdf $pdf;$pdfResult=Send-File $pdf 'valid.pdf' $token
  Assert-Case ($pdfResult.Status -eq 503 -and $pdfResult.Data.code -eq 'AI_NOT_CONFIGURED') 'valid PDF extracts using Poppler before provider configuration check'
  $docx=Join-Path $env:TEMP "examforge-valid-$tag.docx";$archive=[IO.Compression.ZipFile]::Open($docx,[IO.Compression.ZipArchiveMode]::Create);try{$entry=$archive.CreateEntry('word/document.xml');$writer=[IO.StreamWriter]::new($entry.Open());$writer.Write('<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Readable DOCX study notes</w:t></w:r></w:p></w:body></w:document>');$writer.Dispose()}finally{$archive.Dispose()};$docxResult=Send-File $docx 'valid.docx' $token
  Assert-Case ($docxResult.Status -eq 503 -and $docxResult.Data.code -eq 'AI_NOT_CONFIGURED') 'valid DOCX extracts ZIP/XML text before provider configuration check'
  $empty=Join-Path $env:TEMP "examforge-empty-$tag.txt";[IO.File]::WriteAllBytes($empty,[byte[]]@());$emptyResult=Send-File $empty 'empty.txt' $token
  Assert-Case ($emptyResult.Status -eq 422 -and $emptyResult.Data.code -eq 'INVALID_DOCUMENT') 'empty text document rejected'
  $corrupt=Join-Path $env:TEMP "examforge-corrupt-$tag.docx";[IO.File]::WriteAllText($corrupt,'PK but not a valid archive',[Text.Encoding]::ASCII);$corruptResult=Send-File $corrupt 'broken.docx' $token
  Assert-Case ($corruptResult.Status -eq 422 -and $corruptResult.Data.code -eq 'INVALID_DOCUMENT') 'corrupt DOCX archive rejected'
  $unsupported=Send-File $txt 'wrong.exe' $token;Assert-Case ($unsupported.Status -eq 422 -and $unsupported.Data.code -eq 'INVALID_DOCUMENT') 'unsupported extension rejected'
  $fs=[IO.File]::Open($largeFile,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);try{$block=[Text.Encoding]::ASCII.GetBytes(('Streaming upload sample text for size boundary testing. '+("x"*1024)));$remaining=100MB;while($remaining -gt 0){$count=[Math]::Min($block.Length,$remaining);$fs.Write($block,0,$count);$remaining-=$count}}finally{$fs.Dispose()}
  Assert-Case ((Get-Item -LiteralPath $largeFile).Length -eq 100MB) 'generated upload fixture is exactly 100 MiB on disk'
  $largeResult=Send-File $largeFile 'large.txt' $token
  Assert-Case ($largeResult.Status -eq 422 -and $largeResult.Data.code -eq 'INVALID_DOCUMENT') 'real 100 MiB multipart stream accepted by request limit and safely rejected at extracted-text limit'
  Assert-Case ((Get-ChildItem -LiteralPath $env:UPLOAD_DIR -File|Measure-Object).Count -eq $beforeUploads) 'temporary uploaded documents cleaned after success and failure paths'
  Write-Output ('Document upload integration checks passed: '+($passed -join ', '));$completed=$true
}finally{
  $client.Dispose();if($server){Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue};Start-Sleep -Milliseconds 250
  if($completed){foreach($path in @($testDb,$testDb+'-wal',$testDb+'-shm',$largeFile,$serverOut,$serverErr)){if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path -Force}}}
  foreach($name in @("examforge-valid-$tag.txt","examforge-valid-$tag.pdf","examforge-valid-$tag.docx","examforge-empty-$tag.txt","examforge-corrupt-$tag.docx")){ $path=Join-Path $env:TEMP $name;if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path -Force} }
}
