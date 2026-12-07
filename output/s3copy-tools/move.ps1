$ErrorActionPreference = 'Stop'
$staging = Join-Path $PSScriptRoot 'staging'
while ($true) {
    if (Test-Path $staging) {
        Get-ChildItem $staging -File -Recurse | Where-Object { $_.Name -notmatch '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' } | ForEach-Object {
            $target = Join-Path 'D:\s3copy' $_.FullName.Substring($staging.Length + 1)
            New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
            Move-Item -LiteralPath $_.FullName -Destination $target -Force
        }
    }
    Start-Sleep -Seconds 3
}
