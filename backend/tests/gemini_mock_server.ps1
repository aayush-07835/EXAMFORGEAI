param([Parameter(Mandatory=$true)][int]$Port,[Parameter(Mandatory=$true)][string]$LogPath,[Parameter(Mandatory=$true)][string]$ReadyPath)
$ErrorActionPreference='Stop'
$listener=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,$Port)
$listener.Start()
Set-Content -LiteralPath $ReadyPath -Value 'ready'
Write-Output 'READY'
function Read-HttpLine([System.IO.Stream]$Stream){
  $bytes=[System.Collections.Generic.List[byte]]::new();$one=[byte[]]::new(1)
  while($true){$n=$Stream.Read($one,0,1);if($n -eq 0){break};if($one[0] -eq 10){break};if($one[0] -ne 13){$bytes.Add($one[0])}}
  [Text.Encoding]::ASCII.GetString($bytes.ToArray())
}
while($true){
  try{$client=$listener.AcceptTcpClient()}catch{break}
  $stream=$client.GetStream();$status=200;$scenario='unknown';$inner=''
  try{
    $requestLine=Read-HttpLine $stream;$headers=@{};while(($line=Read-HttpLine $stream) -ne ''){if($line -match '^([^:]+):\s*(.*)$'){$headers[$Matches[1].ToLowerInvariant()]=$Matches[2]}}
    $length=[int]$headers['content-length'];if($length -lt 1 -or $length -gt 8MB){throw 'mock request body size is invalid'}
    $bodyBytes=[byte[]]::new($length);$offset=0;while($offset -lt $length){$n=$stream.Read($bodyBytes,$offset,$length-$offset);if($n -le 0){throw 'mock request body ended early'};$offset+=$n}
    $body=[Text.Encoding]::UTF8.GetString($bodyBytes);$json=ConvertFrom-Json -InputObject $body;$prompt=[string]$json.contents[0].parts[0].text
    if($prompt -match 'MOCK_CASE=([a-z_]+)'){$scenario=$Matches[1]}
    $requestedCount=5;if($prompt -match 'Create exactly (\d+) original exam questions'){$requestedCount=[Math]::Min(30,[Math]::Max(5,[int]$Matches[1]))}
    $requestedDifficulty='easy';if($prompt -match 'difficulty=(easy|medium|hard)'){$requestedDifficulty=$Matches[1]}
    $keyOk=$headers['x-goog-api-key'] -ceq 'integration-test-key'
    $pathOk=$requestLine -match '^POST /v1beta/models/[^/]+:generateContent HTTP/1\.1$'
    $questionSchema=$json.generationConfig.responseJsonSchema.properties.questions.items
    $optionSchema=$questionSchema.properties.options.items
    $structured=$json.generationConfig.responseMimeType -eq 'application/json' -and $json.generationConfig.responseJsonSchema.type -eq 'object' -and $questionSchema.type -eq 'object' -and $questionSchema.properties.prompt.type -eq 'string' -and $questionSchema.properties.format.type -eq 'string' -and $questionSchema.properties.options.type -eq 'array' -and $optionSchema.properties.label.type -eq 'string' -and $optionSchema.properties.text.type -eq 'string'
    Add-Content -LiteralPath $LogPath -Value ("{0}|{1}|{2}|{3}" -f $scenario,$keyOk,$pathOk,$structured)
    if($scenario -eq 'timeout'){Start-Sleep -Seconds 7}
    if($scenario -eq 'provider_error'){$status=500;$inner='{"error":{"message":"mock provider failure"}}'}
    elseif($scenario -eq 'rate_limit'){$status=429;$inner='{"error":{"message":"mock provider throttled"}}'}
    elseif($scenario -eq 'malformed'){$inner='not-json'}
    else{
      $questions=@()
      for($i=1;$i -le $requestedCount;$i++){
        $promptText=if($scenario -eq 'duplicate' -and $i -eq 5){'Which core concept number 1 is supported by the study notes?'}else{"Which core concept number $i is supported by the study notes?"}
        $q=@{format='mcq';difficulty=$requestedDifficulty;prompt=$promptText;topicTag='Mock Topic';options=@(@{label='A';text="Choice A for question $i"},@{label='B';text="Choice B for question $i"},@{label='C';text="Choice C for question $i"},@{label='D';text="Choice D for question $i"});correctOption='B';modelAnswer='B is the supported answer.';explanation='The notes support choice B.'}
        if($scenario -eq 'missing' -and $i -eq 2){$q.Remove('modelAnswer')}
        $questions+=,$q
      }
      $inner=@{questions=$questions}|ConvertTo-Json -Depth 20 -Compress
    }
    if($status -eq 200){$response=@{candidates=@(@{content=@{parts=@(@{text=$inner})}})}|ConvertTo-Json -Depth 20 -Compress}else{$response=$inner}
    $bytes=[Text.Encoding]::UTF8.GetBytes($response);$reason=if($status -eq 200){'OK'}elseif($status -eq 429){'Too Many Requests'}else{'Provider Error'}
    $header="HTTP/1.1 $status $reason`r`nContent-Type: application/json`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`n`r`n";$headerBytes=[Text.Encoding]::ASCII.GetBytes($header)
    $stream.Write($headerBytes,0,$headerBytes.Length);$stream.Write($bytes,0,$bytes.Length);$stream.Flush()
  }catch{}
  finally{$stream.Dispose();$client.Dispose()}
}
$listener.Stop()
