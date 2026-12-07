$ErrorActionPreference = 'Stop'
$client = Join-Path $PSScriptRoot 'cpred.ps1'
$key = 'C:\Users\maplex\.ssh\music_deploy'
$server = 'root@94.249.180.51'
$remote = 'python3 /root/music-service/logs/s3-cpred-20261203/cutover-cpred.py '
$statePath = Join-Path $PSScriptRoot 'cpred-coordinator-status.json'
function Save-Phase($phase,$extra='') {
    @{state=$phase;updated=(Get-Date).ToString('o');detail=$extra} | ConvertTo-Json | Set-Content $statePath
}
function Remote($action) {
    & ssh -i $key -o BatchMode=yes -o ConnectTimeout=15 $server ($remote+$action)
    if ($LASTEXITCODE -ne 0) { throw "Remote action failed: $action" }
}
$frozen = $false
try {
    Save-Phase 'waiting-for-upload'
    while ($true) {
        $status = Get-Content (Join-Path $PSScriptRoot 'cpred-status.json') -Raw | ConvertFrom-Json
        if ($status.state -eq 'failed') { throw "Upload failed: $($status.error)" }
        if ($status.state -in @('needs-sync','inventory-verified')) { break }
        Start-Sleep -Seconds 20
    }
    if ($status.state -eq 'needs-sync') {
        Save-Phase 'syncing-before-freeze'
        & powershell -NoProfile -ExecutionPolicy Bypass -File $client -Mode Sync
        if ($LASTEXITCODE -ne 0) { throw 'Pre-cutover synchronization failed' }
        $status = Get-Content (Join-Path $PSScriptRoot 'cpred-status.json') -Raw | ConvertFrom-Json
    }
    if ($status.state -ne 'inventory-verified' -or $status.missingObjects -ne 0 -or $status.sizeMismatches -ne 0) { throw 'Inventory verification has not passed' }
    # Recopy anything changed around the last synchronization boundary.
    $since = ([DateTimeOffset]::Parse($status.updated).AddMinutes(-5)).ToString('o')
    $repairPlanPath = Join-Path $PSScriptRoot 'cpred-repair-plan.json'
    if (Test-Path $repairPlanPath) {
        $repairPlan = Get-Content $repairPlanPath -Raw | ConvertFrom-Json
        $repairBoundary = [DateTimeOffset]::Parse($repairPlan.started).AddMinutes(-5)
        if ($repairBoundary -lt [DateTimeOffset]::Parse($since)) { $since = $repairBoundary.ToString('o') }
    }
    Save-Phase 'freezing-source-writes'
    Remote 'freeze'
    $frozen = $true
    Save-Phase 'final-sync'
    & powershell -NoProfile -ExecutionPolicy Bypass -File $client -Mode Sync -RefreshSince $since
    if ($LASTEXITCODE -ne 0) { throw 'Final synchronization failed' }
    $status = Get-Content (Join-Path $PSScriptRoot 'cpred-status.json') -Raw | ConvertFrom-Json
    if ($status.state -ne 'inventory-verified' -or $status.missingObjects -ne 0 -or $status.sizeMismatches -ne 0) { throw 'Final inventory does not match' }
    Save-Phase 'switching-service'
    Remote 'apply'
    $frozen = $false
    Save-Phase 'complete' 'Service uses cpred/library/v2; remote checks passed.'
} catch {
    if ($frozen) {
        try { Remote 'restore' } catch { Save-Phase 'restore-failed' $_.Exception.Message; throw }
    }
    Save-Phase 'failed' $_.Exception.Message
    throw
}
