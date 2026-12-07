param([ValidateSet('Inspect','Probe','Upload','Sync','Verify')][string]$Mode = 'Inspect', [string]$RefreshSince = '2026-12-02T10:41:00+03:00')
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
function Read-Settings($path) {
    $values = @{}
    Get-Content -LiteralPath $path | ForEach-Object {
        if ($_ -match '^([A-Z0-9_]+)=(.*)$') { $values[$matches[1]] = $matches[2].Trim().Trim('"', "'") }
    }
    return $values
}
$sourceSettings = Read-Settings (Join-Path $root '.env.s3-target.local')
$targetSettings = Read-Settings (Join-Path $root '.env.s3-cpred.local')
foreach ($entry in @(@('origin',$sourceSettings),@('destination',$targetSettings))) {
    $endpoint = [Uri]$entry[1].S3_ENDPOINT
    $value = '{0}://{1}:{2}@{3}' -f $endpoint.Scheme,[Uri]::EscapeDataString($entry[1].S3_ACCESS_KEY),[Uri]::EscapeDataString($entry[1].S3_SECRET_KEY),$endpoint.Authority
    [Environment]::SetEnvironmentVariable(('MC_HOST_' + $entry[0]),$value,'Process')
}
$client = Join-Path $PSScriptRoot 'mc.exe'
$config = Join-Path $PSScriptRoot 'config'
$source = 'origin/' + $sourceSettings.S3_BUCKET
$target = 'destination/' + $targetSettings.S3_BUCKET
if ($targetSettings.S3_KEY_PREFIX) { $target += '/' + $targetSettings.S3_KEY_PREFIX.Trim('/') }
$hex = [BitConverter]::ToString([Convert]::FromBase64String($sourceSettings.S3_SSE_C_KEY)).Replace('-','').ToLowerInvariant()
if ($hex.Length -ne 64) { throw 'Invalid SSE-C key length' }
if ($Mode -eq 'Inspect') {
    & $client --config-dir $config --json ls "$target/"
    exit $LASTEXITCODE
}
if ($Mode -eq 'Probe') {
    $key = 'covers/external/soundcloud/1022689009.jpg'
    $probe = Join-Path $PSScriptRoot 'cpred-probe.jpg'
    & $client --config-dir $config cp --json --enc-c "$target=$hex" "$target/$key" $probe
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    $local = Join-Path 'D:\s3copy' $key
    if ((Get-FileHash $probe).Hash -ne (Get-FileHash $local).Hash) { throw 'Probe hash mismatch' }
    Write-Output 'Existing destination object decrypts and matches local SHA-256.'
    exit 0
}
function Inventory($location,$name) {
    $path = Join-Path $PSScriptRoot ($name + '.jsonl')
    & $client --config-dir $config --json ls --recursive "$location/" 1> $path 2> (Join-Path $PSScriptRoot ($name + '.err.log'))
    if ($LASTEXITCODE -ne 0) { throw "Inventory failed: $name" }
    $items = @(Get-Content $path | ForEach-Object { $_ | ConvertFrom-Json })
    if (@($items | Where-Object status -eq 'error').Count) { throw "Inventory contains errors: $name" }
    return @($items | Where-Object type -eq 'file')
}
function Save-Status($state,$extra) {
    $result = @{state=$state;updated=(Get-Date).ToString('o');source=$source;destination=$target}
    if ($extra) { foreach ($key in $extra.Keys) { $result[$key]=$extra[$key] } }
    $result | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $PSScriptRoot 'cpred-status.json')
}
try {
    if ($Mode -eq 'Upload') {
        Save-Status 'uploading' @{}
        & $client --config-dir $config mirror --json --overwrite --disable-multipart --retry --summary --max-workers 8 --enc-c "$target=$hex" 'D:\s3copy' "$target/" 1> (Join-Path $PSScriptRoot 'cpred-upload.jsonl') 2> (Join-Path $PSScriptRoot 'cpred-upload.err.log')
        if ($LASTEXITCODE -ne 0) { throw "Mirror failed with exit code $LASTEXITCODE" }
        $errors = @(Get-Content (Join-Path $PSScriptRoot 'cpred-upload.jsonl') | Select-String '"status"\s*:\s*"error"')
        if ($errors.Count) { throw 'Mirror log contains errors' }
    }
    Save-Status 'verifying' @{}
    $original = @(Inventory $source 'cpred-source-inventory')
    if (-not $original.Count) { throw 'Source inventory is empty' }
    $destination = @(Inventory $target 'cpred-target-inventory')
    $index = @{}
    foreach ($item in $destination) { $index[$item.key] = $item }
    $missing = @($original | Where-Object { -not $index.ContainsKey($_.key) })
    $different = @($original | Where-Object { $index.ContainsKey($_.key) -and $index[$_.key].size -ne $_.size })
    if ($Mode -in @('Upload','Sync')) {
        # Refresh objects possibly changed during or after the local snapshot.
        $snapshotStarted = [DateTimeOffset]::Parse($RefreshSince)
        $repair = @($original | Where-Object { -not $index.ContainsKey($_.key) -or $index[$_.key].size -ne $_.size -or [DateTimeOffset]::Parse($_.lastModified) -ge $snapshotStarted })
        Save-Status 'syncing-source-changes' @{remainingObjects=$repair.Count}
        $temporary = Join-Path $PSScriptRoot 'cpred-sync-object.tmp'
        $repairLog = Join-Path $PSScriptRoot 'cpred-sync.jsonl'
        foreach ($item in $repair) {
            & $client --config-dir $config cp --json --enc-c "$source=$hex" "$source/$($item.key)" $temporary >> $repairLog
            if ($LASTEXITCODE -ne 0 -or (Get-Item $temporary).Length -ne $item.size) { throw "Source download failed: $($item.key)" }
            & $client --config-dir $config cp --json --disable-multipart --enc-c "$target=$hex" $temporary "$target/$($item.key)" >> $repairLog
            if ($LASTEXITCODE -ne 0) { throw "Target upload failed: $($item.key)" }
        }
        $original = @(Inventory $source 'cpred-source-inventory')
        $destination = @(Inventory $target 'cpred-target-inventory')
        $index = @{}
        foreach ($item in $destination) { $index[$item.key] = $item }
        $missing = @($original | Where-Object { -not $index.ContainsKey($_.key) })
        $different = @($original | Where-Object { $index.ContainsKey($_.key) -and $index[$_.key].size -ne $_.size })
        $samples = @($original | Where-Object key -like 'covers/*' | Select-Object -First 2) + @($original | Where-Object key -like 'music/*' | Select-Object -First 3)
        foreach ($item in $samples) {
            $sourceProbe = Join-Path $PSScriptRoot 'cpred-source-probe.tmp'
            $targetProbe = Join-Path $PSScriptRoot 'cpred-target-probe.tmp'
            & $client --config-dir $config cp --json --enc-c "$source=$hex" "$source/$($item.key)" $sourceProbe >> $repairLog
            if ($LASTEXITCODE -ne 0) { throw 'Source sample download failed' }
            & $client --config-dir $config cp --json --enc-c "$target=$hex" "$target/$($item.key)" $targetProbe >> $repairLog
            if ($LASTEXITCODE -ne 0) { throw 'Target sample download failed' }
            if ((Get-FileHash $sourceProbe).Hash -ne (Get-FileHash $targetProbe).Hash) { throw "Sample hash mismatch: $($item.key)" }
        }
    }
    $missing | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $PSScriptRoot 'cpred-missing.json')
    $different | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $PSScriptRoot 'cpred-size-mismatches.json')
    Save-Status $(if ($missing.Count -or $different.Count) {'needs-sync'} else {'inventory-verified'}) @{sourceObjects=$original.Count;targetObjects=$destination.Count;missingObjects=$missing.Count;sizeMismatches=$different.Count;sourceBytes=($original | Measure-Object size -Sum).Sum}
} catch {
    Save-Status 'failed' @{error=$_.Exception.Message}
    throw
}
