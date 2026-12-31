[CmdletBinding()]
param([string]$SteamPath,[switch]$StartNow,[switch]$SkipEnable,[string]$RendererPath)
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
$obsoleteSampler=Join-Path $targetAssets 'contrast.js'
if(Test-Path -LiteralPath $obsoleteSampler -PathType Leaf){Remove-Item -LiteralPath $obsoleteSampler -Force}
# Keep a validated compatible renderer in the private runtime data cache.
function Test-CompatibleSceneRenderer([string]$Path) {
    try {
        $file=Get-Item -LiteralPath $Path -ErrorAction Stop
        if($file.Length -gt 8388608 -or $file.PSIsContainer){return $false}
        $source=[IO.File]::ReadAllText($file.FullName)
        $markers=@(
            's.vx+=f.speedMin[0]+(f.speedMax[0]-f.speedMin[0])*M,s.vy+=f.speedMin[1]+(f.speedMax[1]-f.speedMin[1])*M,s.vz+=f.speedMin[2]+(f.speedMax[2]-f.speedMin[2])*M',
            'case"sizechange":this.ops.sizeChange={startTime:Ee(a.starttime,0),endTime:Ee(a.endtime,1),startValue:Ee(a.startvalue,1),endValue:Ee(a.endvalue,1)};break;',
            'if(i.sizeChange){const c=i.sizeChange,a=c.endTime-c.startTime,l=a>0?Math.min(1,Math.max(0,(r-c.startTime)/a)):r>=c.startTime?1:0;s*=c.startValue+(c.endValue-c.startValue)*l}'
        )
        foreach($marker in $markers){if($source.Split([string[]]@($marker),[StringSplitOptions]::None).Count -ne 2){return $false}}
        return $true
    }catch{return $false}
}
$rendererDirectory=Join-Path $data 'renderer'
$rendererTarget=Join-Path $rendererDirectory 'webwallgl.global.min.bin'
$rendererSource=$null
if($RendererPath){
    if(-not (Test-CompatibleSceneRenderer $RendererPath)){throw '指定的 Scene 渲染器不兼容：需要未修改的 WebWallGL 3.1.0 global min 构建。'}
    $rendererSource=(Resolve-Path -LiteralPath $RendererPath).Path
}elseif(-not (Test-CompatibleSceneRenderer $rendererTarget)){
    $bundled=Join-Path $source 'vendor\webwallgl\webwallgl.global.min.bin'
    if(Test-CompatibleSceneRenderer $bundled){$rendererSource=$bundled}
    else{throw '内置 Scene 渲染器不完整或不兼容，请重新下载完整项目。无需安装 Lumina。'}
}
if($rendererSource -and [IO.Path]::GetFullPath($rendererSource) -ne [IO.Path]::GetFullPath($rendererTarget)){
    if(Test-Path -LiteralPath $rendererDirectory){Copy-Item -LiteralPath $rendererDirectory -Destination (Join-Path $backup 'renderer') -Recurse -Force}
    New-Item -ItemType Directory -Path $rendererDirectory -Force | Out-Null
    $temporary=Join-Path $rendererDirectory 'renderer.new'
    Copy-Item -LiteralPath $rendererSource -Destination $temporary -Force
    Move-Item -LiteralPath $temporary -Destination $rendererTarget -Force
    $license=Join-Path (Split-Path -Parent $rendererSource) 'LICENSE'
    if(Test-Path -LiteralPath $license -PathType Leaf){Copy-Item -LiteralPath $license -Destination (Join-Path $rendererDirectory 'LICENSE') -Force}
}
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
