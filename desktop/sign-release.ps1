#requires -Version 5.1
# The update signature is separate from Windows Authenticode.
$ErrorActionPreference = 'Stop'
if ($args.Count) { throw 'Usage: powershell.exe -NoProfile -File desktop/sign-release.ps1' }
$version = (Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'package.json') | ConvertFrom-Json).version
if ($version -isnot [string] -or $version -cnotmatch '\A(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,4})\z' -or
    [int]$Matches[1] -gt 255 -or [int]$Matches[2] -gt 255 -or [int]$Matches[3] -gt 65535) {
    throw 'Invalid Windows Installer version in desktop/package.json.'
}
$dist = Join-Path (Split-Path -Parent $PSScriptRoot) 'dist'
$msi = Join-Path $dist "Lorekeep-$version-win-x64.msi"
$signature = "$msi.sig"
foreach ($path in @($dist, $msi, $signature)) {
    if ((Test-Path -LiteralPath $path) -and (Get-Item -Force -LiteralPath $path).LinkType) {
        throw "Refusing to sign through a link: $path"
    }
}
$expected = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'update-key.xml')).Trim()
$parameters = [System.Security.Cryptography.CspParameters]::new(24)
$parameters.KeyContainerName = 'Lorekeep.GitHubUpdates.v1'
$parameters.Flags = [System.Security.Cryptography.CspProviderFlags]::UseExistingKey -bor
                    [System.Security.Cryptography.CspProviderFlags]::NoPrompt
$key = [System.Security.Cryptography.RSACryptoServiceProvider]::new(3072, $parameters)
try {
    if ($key.PublicOnly -or $key.KeySize -ne 3072 -or $key.CspKeyContainerInfo.Exportable -or
        $key.CspKeyContainerInfo.MachineKeyStore -or $key.ToXmlString($false) -cne $expected) {
        throw 'The Windows signing key does not match the pinned non-exportable Lorekeep key.'
    }
    $stream = [IO.File]::OpenRead($msi)
    try {
        if ($stream.Length -eq 0 -or $stream.Length -gt 512MB) { throw 'Invalid installer size for the updater.' }
        $size = $stream.Length.ToString([Globalization.CultureInfo]::InvariantCulture)
        # A Git hook can run without PowerShell's Get-FileHash module on its search path.
        $hasher = [Security.Cryptography.SHA256]::Create()
        try {
            $sha = [BitConverter]::ToString($hasher.ComputeHash($stream)).Replace('-', '').ToLowerInvariant()
        } finally { $hasher.Dispose() }
        $message = [Text.Encoding]::UTF8.GetBytes("Lorekeep-windows-x64`n$version`n$size`n$sha`n")
        $bytes = $key.SignData($message, 'SHA256')
        if ($bytes.Length -ne 384 -or !$key.VerifyData($message, 'SHA256', $bytes)) {
            throw 'The update signature failed verification.'
        }
        [IO.File]::WriteAllBytes($signature, $bytes)
        Write-Output "Signed $msi ($size bytes, SHA-256 $sha)"
    } finally { $stream.Dispose() }
} finally { $key.Dispose() }
