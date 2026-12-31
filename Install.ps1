[CmdletBinding()]
param([string]$SteamPath,[string]$DestinationPath,[string]$BackupRoot)
$ErrorActionPreference='Stop'
$themeName='SpaceTheme-Lumina-CN'
if(-not $SteamPath){$SteamPath=(Get-ItemProperty -LiteralPath 'HKCU:\Software\Valve\Steam' -Name SteamPath -ErrorAction SilentlyContinue).SteamPath;if(-not $SteamPath){$SteamPath=Join-Path ${env:ProgramFiles(x86)} 'Steam'}}
$SteamPath=(Resolve-Path -LiteralPath $SteamPath).Path
$themes=Join-Path $SteamPath 'millennium\themes'
if(-not (Test-Path -LiteralPath $themes -PathType Container)){throw 'Install Millennium first.'}
if(-not $DestinationPath){$DestinationPath=Join-Path $themes $themeName}
$DestinationPath=[IO.Path]::GetFullPath($DestinationPath)
$packagePath=[IO.Path]::GetFullPath($PSScriptRoot)
if((Split-Path -Leaf $DestinationPath) -ne $themeName -or $DestinationPath -eq $packagePath -or $DestinationPath.StartsWith($packagePath.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Choose a separate destination named SpaceTheme-Lumina-CN.'}
if(-not $BackupRoot){$BackupRoot=Join-Path $SteamPath "millennium\data\$themeName\backups"}
$BackupRoot=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($BackupRoot).TrimEnd('\')
if($BackupRoot -eq $DestinationPath -or $BackupRoot.StartsWith($DestinationPath.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'BackupRoot must be outside the theme.'}
# Use an explicit allowlist. Runtime connection manifests and private local state
# must not be copied even when an existing development tree contains them.
$files=@('skin.json','LICENSE','THIRD-PARTY.md','THIRD-PARTY-SpaceTheme.md','README.md','README.en.md')
foreach($directory in @('src','options')){Get-ChildItem -LiteralPath (Join-Path $packagePath $directory) -Recurse -File | ForEach-Object {
    if($_.Name -notin @('wallpaper-connection.json','connection.json') -and $_.Extension -notin @('.log','.bak','.tmp')){$files+=$_.FullName.Substring($packagePath.TrimEnd('\').Length+1)}
}}
$skin=[IO.File]::ReadAllText((Join-Path $packagePath 'skin.json'))|ConvertFrom-Json
foreach($patch in $skin.Patches){foreach($property in @('TargetCss','TargetJs')){if($patch.$property -and -not (Test-Path -LiteralPath (Join-Path $packagePath $patch.$property) -PathType Leaf)){throw "Missing runtime source: $($patch.$property)"}}}
if(Test-Path -LiteralPath $DestinationPath){
    $backup=Join-Path $BackupRoot ((Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,8))
    New-Item -ItemType Directory -Path $backup -Force | Out-Null
    Get-ChildItem -LiteralPath $DestinationPath -Force | ForEach-Object{Copy-Item -LiteralPath $_.FullName -Destination $backup -Recurse -Force}
    Write-Host "Previous theme backed up to: $backup"
}
foreach($relative in $files){$target=Join-Path $DestinationPath $relative;New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null;Copy-Item -LiteralPath (Join-Path $packagePath $relative) -Destination $target -Force}
& (Join-Path $packagePath 'Build-Theme.ps1') -OutputPath $DestinationPath
# Remove only the three obsolete feature files, never user settings or media.
foreach($relative in @('src\lumina-mix\readability.js','src\lumina-mix\readability.css','src\lumina-mix\wallpaper\contrast.js')){
    $obsolete=Join-Path $DestinationPath $relative
    if(Test-Path -LiteralPath $obsolete -PathType Leaf){Remove-Item -LiteralPath $obsolete -Force}
}
Write-Host "Installed standalone theme: $DestinationPath"
Write-Host 'Choose the theme in Millennium. Reload once when convenient; Steam and games were not restarted.'
