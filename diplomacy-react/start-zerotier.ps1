[CmdletBinding()]
param(
    [string]$Address,
    [ValidateRange(1, 65535)]
    [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
$interfaces = @(Get-NetAdapter | Where-Object { $_.InterfaceDescription -match 'ZeroTier' -and $_.Status -eq 'Up' })
$addresses = @(
    foreach ($interface in $interfaces) {
        Get-NetIPAddress -InterfaceIndex $interface.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
            Where-Object { $_.AddressState -eq 'Preferred' -and $_.IPAddress -notmatch '^(169\.254\.|127\.|0\.)' }
    }
)

if ($Address) {
    $addresses = @($addresses | Where-Object IPAddress -eq $Address)
}
if ($addresses.Count -eq 0) {
    throw 'ZeroTier IPv4 address not found. Join a private network and authorize this PC in ZeroTier Central.'
}
if ($addresses.Count -gt 1) {
    throw ('More than one ZeroTier address. Rerun with -Address. Available: ' + ($addresses.IPAddress -join ', '))
}
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'dist/index.html'))) {
    throw 'Build the game first with npm run build.'
}

$node = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $node) {
    $node = Get-Command (Join-Path $env:ProgramFiles 'nodejs/node.exe')
}

$previousHost = $env:GAME_HOST
$previousPort = $env:GAME_PORT
try {
    $env:GAME_HOST = $addresses[0].IPAddress
    $env:GAME_PORT = [string]$Port
    & $node.Source (Join-Path $PSScriptRoot 'server/index.js')
    if ($LASTEXITCODE -ne 0) { throw "Game server exited with code $LASTEXITCODE." }
} finally {
    $env:GAME_HOST = $previousHost
    $env:GAME_PORT = $previousPort
}
