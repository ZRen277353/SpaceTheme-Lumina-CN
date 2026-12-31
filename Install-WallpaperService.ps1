[CmdletBinding()]
param([string]$SteamPath,[switch]$StartNow,[switch]$SkipEnable)
$ErrorActionPreference='Stop'
if(-not $SteamPath){$SteamPath=(Get-ItemProperty -LiteralPath 'HKCU:\Software\Valve\Steam' -Name SteamPath).SteamPath}
$SteamPath=(Resolve-Path -LiteralPath $SteamPath).Path
$pluginName='spacetheme-wallpapers'
$source=Join-Path $PSScriptRoot "companion\$pluginName"
$assets=Join-Path $PSScriptRoot 'src\lumina-mix\wallpaper'
$destination=Join-Path $SteamPath "millennium\plugins\$pluginName"
$data=Join-Path $SteamPath "millennium\data\$pluginName"
if(-not (Test-Path -LiteralPath (Join-Path $source 'plugin.json'))){throw '缺少背景服务源文件，请从完整仓库运行安装脚本。'}
if(Test-Path -LiteralPath $destination){
    $existing=Join-Path $destination 'plugin.json'
    if(-not (Test-Path -LiteralPath $existing)-or ([IO.File]::ReadAllText($existing)|ConvertFrom-Json).name -ne $pluginName){throw '目标目录不是 SpaceTheme 背景服务，已停止安装。'}
}
New-Item -ItemType Directory -Path $data -Force | Out-Null
$backup=Join-Path $data ('backups\'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,6))
New-Item -ItemType Directory -Path $backup -Force | Out-Null
if(Test-Path -LiteralPath $destination){Copy-Item -LiteralPath $destination -Destination (Join-Path $backup 'plugin') -Recurse -Force}
New-Item -ItemType Directory -Path $destination -Force | Out-Null
Get-ChildItem -LiteralPath $source -Force | ForEach-Object{Copy-Item -LiteralPath $_.FullName -Destination $destination -Recurse -Force}
$targetAssets=Join-Path $destination 'assets';New-Item -ItemType Directory -Path $targetAssets -Force | Out-Null
Get-ChildItem -LiteralPath $assets -File | ForEach-Object{Copy-Item -LiteralPath $_.FullName -Destination $targetAssets -Force}
if(-not $SkipEnable){
    $configPath=Join-Path $SteamPath 'millennium\config\config.json'
    if(Test-Path -LiteralPath $configPath){
        $config=[IO.File]::ReadAllText($configPath)|ConvertFrom-Json
        if($config.plugins.enabledPlugins -notcontains $pluginName){
            Copy-Item -LiteralPath $configPath -Destination (Join-Path $backup 'millennium-config.json')
            $config.plugins.enabledPlugins=@($config.plugins.enabledPlugins)+$pluginName
            [IO.File]::WriteAllText($configPath,($config|ConvertTo-Json -Depth 100),(New-Object Text.UTF8Encoding($false)))
        }
    }
}
if($StartNow){
    $service=Join-Path $destination 'backend\service.ps1'
    $arguments=@('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',('"'+$service+'"'),'-SteamPath',('"'+$SteamPath+'"'))
    $helper=Start-Process -FilePath 'powershell.exe' -ArgumentList $arguments -WindowStyle Hidden -PassThru -RedirectStandardError (Join-Path $data 'service-error.log')
    $connection=Join-Path $data 'connection.json';$ready=$false
    for($attempt=0;$attempt -lt 80;$attempt++){
        if(Test-Path -LiteralPath $connection){try{$state=[IO.File]::ReadAllText($connection)|ConvertFrom-Json;$health=Invoke-RestMethod -Uri ($state.base+'health') -TimeoutSec 1;if($health.service -eq $pluginName){$ready=$true;break}}catch{}}
        if($helper.HasExited){break};[Threading.Thread]::Sleep(100)
    }
    if(-not $ready){throw '背景服务未能启动，请查看本地 service-error.log。'}
}
Write-Host 'SpaceTheme 背景服务已安装。使用极光时，下次启动 Steam 不会主动加载壁纸库或播放器。'
Write-Host '插件会在下次启动 Steam 后加载；安装过程不会退出 Steam 或游戏。'
