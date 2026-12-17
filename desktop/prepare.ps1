# Windows x64, PowerShell 5.1 or later. Tools stay inside the local build cache.
$ErrorActionPreference='Stop'
$root = Split-Path -Parent $PSScriptRoot
$cache = Join-Path $root '.build-assets\desktop'
New-Item -ItemType Directory -Force -Path $cache | Out-Null
function Get-LorekeepPackage([string]$name, [string]$uri, [string]$sum) {
    $target = Join-Path $cache $name
    if (!(Test-Path -LiteralPath $target) -or (Get-FileHash -LiteralPath $target).Hash -ne $sum) {
        Invoke-WebRequest -UseBasicParsing -Uri $uri -OutFile $target
    }
    if ((Get-FileHash -LiteralPath $target).Hash -ne $sum) { throw "Checksum mismatch for $name" }
    if ($name.EndsWith('.zip')) {
        Expand-Archive -LiteralPath $target -DestinationPath (Join-Path $cache $name.Replace('.zip','')) -Force
    }
}
Get-LorekeepPackage 'webview.zip' 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg' 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'
Get-LorekeepPackage 'wix.zip' 'https://api.nuget.org/v3-flatcontainer/wix/3.14.1/wix.3.14.1.nupkg' '15D50463C73DCE31FBEA5440AC33AF47E92D54D4188166D207E9E39577B8FE0F'
Get-LorekeepPackage 'node-LICENSE.txt' 'https://raw.githubusercontent.com/nodejs/node/v24.18.0/LICENSE' '148EACF7863EF4329224A29398623077200A27194AA075569FAF4A0A85566CA5'
Get-LorekeepPackage 'cloudflared-LICENSE.txt' 'https://raw.githubusercontent.com/cloudflare/cloudflared/2026.12.0/LICENSE' '58D1E17FFE5109A7AE296CAAFCADFDBE6A7D176F0BC4AB01E12A689B0499D8BD'
Get-LorekeepPackage 'node.exe' 'https://nodejs.org/dist/v24.18.0/win-x64/node.exe' '9A4EB5F1C29C6A2E93852EAD46B999E284A6A5CA8BAB4D4E241D587D025A52DE'
node (Join-Path $root 'scripts\setup-online.mjs')
if ($LASTEXITCODE) {throw 'Failed to prepare the optional online hosting helper.'}
