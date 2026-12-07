$ErrorActionPreference = 'Stop'
$settings = @{}
Get-Content (Join-Path $PSScriptRoot '..\..\.env.s3-target.local') | ForEach-Object {
    if ($_ -match '^([A-Z0-9_]+)=(.*)$') { $settings[$matches[1]] = $matches[2].Trim().Trim('"', "'") }
}
$endpoint = [Uri]$settings.S3_ENDPOINT
$env:MC_HOST_backup = '{0}://{1}:{2}@{3}' -f $endpoint.Scheme, [Uri]::EscapeDataString($settings.S3_ACCESS_KEY), [Uri]::EscapeDataString($settings.S3_SECRET_KEY), $endpoint.Authority
$client = Join-Path $PSScriptRoot 'mc.exe'
$config = Join-Path $PSScriptRoot 'config'
$source = 'backup/' + $settings.S3_BUCKET
$hex = [BitConverter]::ToString([Convert]::FromBase64String($settings.S3_SSE_C_KEY)).Replace('-', '').ToLowerInvariant()
if ($args -contains '-Inspect') {
    & $client --config-dir $config --json du $source
    exit $LASTEXITCODE
}
if ($args -contains '-Probe') {
    & $client --config-dir $config cp --json --enc-c "$source=$hex" "$source/covers/external/soundcloud/1025500744.jpg" 'D:\s3copy-probe.jpg'
    exit $LASTEXITCODE
}
New-Item -ItemType Directory -Force 'D:\s3copy' | Out-Null
@{ state = 'running'; started = (Get-Date).ToString('o'); source = $source; destination = 'D:\s3copy' } | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot 'status.json')
$staging = Join-Path $PSScriptRoot 'staging'
New-Item -ItemType Directory -Force $staging | Out-Null
& $client --config-dir $config mirror --json --overwrite --retry --summary --max-workers 8 --enc-c "$source=$hex" $source $staging 1> (Join-Path $PSScriptRoot 'mirror.jsonl') 2> (Join-Path $PSScriptRoot 'mirror.err.log')
$result = $LASTEXITCODE
@{ state = $(if ($result -eq 0) { 'complete' } else { 'failed' }); exitCode = $result; finished = (Get-Date).ToString('o') } | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot 'status.json')
exit $result
