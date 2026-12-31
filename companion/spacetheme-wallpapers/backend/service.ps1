[CmdletBinding()]
param([string]$SteamPath,[int]$ParentPid=0,[int]$Port=49200,[string]$StateDirectory,[switch]$NoThemeManifest)
$ErrorActionPreference='Stop'
if(-not $SteamPath){$SteamPath=(Get-ItemProperty -LiteralPath 'HKCU:\Software\Valve\Steam' -Name SteamPath -ErrorAction SilentlyContinue).SteamPath}
$SteamPath=[IO.Path]::GetFullPath($SteamPath)
# Keep historical root numbering independent of the installer's path capitalization.
try {
    $registered=[IO.Path]::GetFullPath((Get-ItemProperty -LiteralPath 'HKCU:\Software\Valve\Steam' -Name SteamPath -ErrorAction Stop).SteamPath)
    if($registered.Equals($SteamPath,[StringComparison]::OrdinalIgnoreCase)){$SteamPath=$registered}
} catch {}
if(-not (Test-Path -LiteralPath (Join-Path $SteamPath 'steam.exe') -PathType Leaf)){throw 'Steam 安装目录无效。'}
if(-not $StateDirectory){$StateDirectory=Join-Path $SteamPath 'millennium\data\spacetheme-wallpapers'}
New-Item -ItemType Directory -Path $StateDirectory -Force | Out-Null
$statePath=Join-Path $StateDirectory 'connection.json'
$utf8=New-Object Text.UTF8Encoding($false)
# A second launch reuses only our own live helper, never a Steam/game process.
if(Test-Path -LiteralPath $statePath){try{
    $prior=[IO.File]::ReadAllText($statePath)|ConvertFrom-Json
    $owner=Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$prior.pid)" -ErrorAction SilentlyContinue
    $scriptArg=if($owner){[regex]::Match($owner.CommandLine,'(?i)(?:^|\s)-File\s+(?:"([^"]+)"|(\S+))')}
    $launchedScript=if($scriptArg -and $scriptArg.Success){if($scriptArg.Groups[1].Success){$scriptArg.Groups[1].Value}else{$scriptArg.Groups[2].Value}}
    if($launchedScript -and [IO.Path]::GetFullPath($launchedScript).Equals([IO.Path]::GetFullPath($PSCommandPath),[StringComparison]::OrdinalIgnoreCase)){
        $health=Invoke-RestMethod -Uri ($prior.base+'health') -TimeoutSec 2
        if($health.service -eq 'spacetheme-wallpapers'){return}
    }
}catch{}}
if(-not $ParentPid){$steamOwner=Get-Process -Name steam -ErrorAction SilentlyContinue | Select-Object -First 1;if($steamOwner){$ParentPid=$steamOwner.Id}}
$assetRoot=Join-Path (Split-Path -Parent $PSScriptRoot) 'assets'
$engineRoot=Join-Path $SteamPath 'millennium\themes\lumina\vendor\webwallgl'
$cachedEngine=Join-Path $StateDirectory 'renderer'
if(Test-Path -LiteralPath (Join-Path $cachedEngine 'webwallgl.global.min.bin') -PathType Leaf){$engineRoot=$cachedEngine}
$roots=[Collections.Generic.List[string]]::new();$roots.Add($assetRoot);$roots.Add($engineRoot)
$libraryRoots=[Collections.Generic.List[string]]::new();$libraryRoots.Add($SteamPath)
$libraryVdf=Join-Path $SteamPath 'steamapps\libraryfolders.vdf'
if(Test-Path -LiteralPath $libraryVdf){foreach($match in [regex]::Matches([IO.File]::ReadAllText($libraryVdf),'"path"\s+"([^"]+)"')){
    $library=[IO.Path]::GetFullPath($match.Groups[1].Value.Replace('\\','\'));if(-not $libraryRoots.Contains($library)){$libraryRoots.Add($library)}
}}
foreach($library in $libraryRoots){
    foreach($candidate in @((Join-Path $library 'steamapps\workshop\content\431960'),(Join-Path $library 'steamapps\common\wallpaper_engine\projects\myprojects'),(Join-Path $library 'steamapps\common\wallpaper_engine\projects\defaultprojects'))){
        if((Test-Path -LiteralPath $candidate -PathType Container)-and -not $roots.Contains($candidate)){$roots.Add($candidate)}
    }
}
function Encode-File([string]$Name){return (($Name -split '[\\/]'|ForEach-Object{[Uri]::EscapeDataString($_)})-join '/')}
. (Join-Path $PSScriptRoot 'properties.ps1')
$engineConfigs=@($libraryRoots | ForEach-Object { Join-Path $_ 'steamapps\common\wallpaper_engine\config.json' } | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf })
$sessionId='standalone'
if($ParentPid){try{$steamSession=Get-Process -Id $ParentPid -ErrorAction Stop;$sessionId=[string]$steamSession.StartTime.ToUniversalTime().Ticks}catch{}}
function Update-Catalog {
    $profile=Read-EngineProfile $engineConfigs
    $entries=[Collections.Generic.List[object]]::new()
    # Keep historical root indices routable; case-insensitive file identity removes duplicate cards.
    $seenEntries=@{};$aliases=@{}
    for($ri=2;$ri -lt $roots.Count;$ri++){
        foreach($folder in @(Get-ChildItem -LiteralPath $roots[$ri] -Directory -ErrorAction SilentlyContinue)){
            if($folder.Attributes -band [IO.FileAttributes]::ReparsePoint){continue}
            $projectPath=Join-Path $folder.FullName 'project.json';if(-not (Test-Path -LiteralPath $projectPath -PathType Leaf)){continue}
            try{
                $p=[IO.File]::ReadAllText($projectPath)|ConvertFrom-Json;$kind=([string]$p.type).ToLowerInvariant()
                if($kind -notin @('scene','web','video')){continue}
                $file=[string]$p.file;if(-not $file){continue}
                $entry=[IO.Path]::GetFullPath((Join-Path $folder.FullName $file))
                if(-not $entry.StartsWith($folder.FullName+'\',[StringComparison]::OrdinalIgnoreCase)){continue}
                $pkg=Join-Path $folder.FullName 'scene.pkg';$media=if($kind -eq 'scene' -and (Test-Path -LiteralPath $pkg -PathType Leaf)){$pkg}else{$entry}
                if(-not (Test-Path -LiteralPath $media -PathType Leaf)){continue}
                $preview='';if($p.preview){$testPreview=[IO.Path]::GetFullPath((Join-Path $folder.FullName ([string]$p.preview)));if($testPreview.StartsWith($folder.FullName+'\',[StringComparison]::OrdinalIgnoreCase)){$preview=Encode-File ([string]$p.preview)}}
                $id="$ri/$($folder.Name)";$entryKey=ConvertTo-WallpaperKey $entry
                if($seenEntries.ContainsKey($entryKey)){$aliases[$id]=$seenEntries[$entryKey];continue}
                $imported=Get-ImportedWallpaperProperties $p $entry $folder.FullName $profile
                $entries.Add([pscustomobject]@{id=$id;title=[string]$p.title;kind=$kind;base="../$ri/$(Encode-File $folder.Name)/";entry=(Encode-File $file);preview=$preview;bytes=(Get-Item -LiteralPath $media).Length;properties=$imported.properties;savedPropertyCount=$imported.savedPropertyCount;skippedPropertyCount=$imported.skippedPropertyCount;engineVolume=$imported.engineVolume})
                $seenEntries[$entryKey]=$id
            }catch{}
        }
    }
    $catalog=[pscustomobject]@{version=2;sessionId=$sessionId;engine='../1/webwallgl.global.min.bin';items=@($entries.ToArray());aliases=$aliases;generatedAt=[DateTime]::UtcNow.ToString('o')}
    $tempCatalog=Join-Path $StateDirectory 'catalog.new'
    [IO.File]::WriteAllText($tempCatalog,($catalog|ConvertTo-Json -Depth 12),$utf8)
    Move-Item -LiteralPath $tempCatalog -Destination (Join-Path $StateDirectory 'catalog.json') -Force
    $script:lastScan=[DateTime]::UtcNow
}
Update-Catalog
$tokenBytes=New-Object byte[] 24;$rng=[Security.Cryptography.RandomNumberGenerator]::Create();$rng.GetBytes($tokenBytes);$rng.Dispose()
$token=-join($tokenBytes|ForEach-Object{$_.ToString('x2')})
$listener=$null
for($candidatePort=$Port;$candidatePort -lt $Port+40;$candidatePort++){
    $probe=[Net.HttpListener]::new();$probe.Prefixes.Add("http://localhost:$candidatePort/");$probe.Prefixes.Add("http://127.0.0.1:$candidatePort/")
    try{$probe.Start();$listener=$probe;$Port=$candidatePort;break}catch{$probe.Close()}
}
if(-not $listener){throw '本地壁纸服务没有可用端口。'}
$state=[pscustomobject]@{version=1;base="http://localhost:$Port/$token/";pid=$PID;parentPid=$ParentPid;service='spacetheme-wallpapers'}
$connection=$state|ConvertTo-Json -Compress
[IO.File]::WriteAllText($statePath,$connection,$utf8)
if(-not $NoThemeManifest){foreach($name in @('Steam','SpaceTheme-Lumina-CN')){
    $vendor=Join-Path $SteamPath "millennium\themes\$name\src\lumina-mix\vendor"
    if(Test-Path -LiteralPath $vendor -PathType Container){[IO.File]::WriteAllText((Join-Path $vendor 'wallpaper-connection.json'),$connection,$utf8)}
}}
$worker={param($Context,$Roots,$Token,$StateDir)
    $req=$Context.Request;$res=$Context.Response;$stream=$null
    try{
        $res.AddHeader('Access-Control-Allow-Origin','*');$res.AddHeader('Cross-Origin-Resource-Policy','cross-origin');$res.AddHeader('X-Content-Type-Options','nosniff');$res.AddHeader('Cache-Control','no-store')
        if($req.HttpMethod -eq 'OPTIONS'){$res.StatusCode=204;return}
        if($req.HttpMethod -notin @('GET','HEAD')){$res.StatusCode=405;return}
        $path=[Uri]::UnescapeDataString($req.Url.AbsolutePath)
        if(-not $path.StartsWith('/'+$Token+'/',[StringComparison]::Ordinal)){$res.StatusCode=403;return}
        $route=$path.Substring($Token.Length+2)
        if($route -eq 'health'){$data=[Text.Encoding]::UTF8.GetBytes('{"service":"spacetheme-wallpapers","version":1}');$res.ContentType='application/json';$res.ContentLength64=$data.Length;if($req.HttpMethod -eq 'GET'){$res.OutputStream.Write($data,0,$data.Length)};return}
        if($route -eq 'catalog.json'){$file=Join-Path $StateDir 'catalog.json';$ri=-1}
        else{
            $parts=$route -split '/',2
            if($parts.Length -ne 2 -or $parts[0] -notmatch '^\d+$'){$res.StatusCode=404;return}
            $ri=[int]$parts[0];if($ri -ge $Roots.Count){$res.StatusCode=404;return}
            $root=[IO.Path]::GetFullPath($Roots[$ri]).TrimEnd('\');$relative=$parts[1].Replace('/','\')
            if($relative.Contains(':')-or $relative.Contains([char]0)){$res.StatusCode=403;return}
            $file=[IO.Path]::GetFullPath((Join-Path $root $relative))
            if(-not $file.StartsWith($root+'\',[StringComparison]::OrdinalIgnoreCase)){$res.StatusCode=403;return}
            $walk=$file
            while($walk.Length -gt $root.Length){if((Test-Path -LiteralPath $walk)-and ((Get-Item -LiteralPath $walk -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)){$res.StatusCode=403;return};$walk=[IO.Path]::GetDirectoryName($walk)}
        }
        if(-not (Test-Path -LiteralPath $file -PathType Leaf)){$res.StatusCode=404;return}
        $ext=[IO.Path]::GetExtension($file).ToLowerInvariant()
        $mime=@{'.html'='text/html; charset=utf-8';'.htm'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.mjs'='text/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.json'='application/json; charset=utf-8';'.mp4'='video/mp4';'.webm'='video/webm';'.m4v'='video/mp4';'.mov'='video/quicktime';'.mp3'='audio/mpeg';'.ogg'='audio/ogg';'.wav'='audio/wav';'.png'='image/png';'.jpg'='image/jpeg';'.jpeg'='image/jpeg';'.gif'='image/gif';'.webp'='image/webp';'.svg'='image/svg+xml';'.woff'='font/woff';'.woff2'='font/woff2';'.ttf'='font/ttf';'.otf'='font/otf';'.wasm'='application/wasm'}
        $res.ContentType=if($mime.ContainsKey($ext)){$mime[$ext]}else{'application/octet-stream'}
        if($ext -in @('.html','.htm')){
            $res.AddHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' http://127.0.0.1:$($req.Url.Port) data: blob:; media-src 'self' http://127.0.0.1:$($req.Url.Port) data: blob:; connect-src 'self' http://127.0.0.1:$($req.Url.Port) data: blob:; frame-src 'self' http://127.0.0.1:$($req.Url.Port); font-src 'self' data: blob:; worker-src 'self' blob:; base-uri 'self'; object-src 'none'")
            $html=[IO.File]::ReadAllText($file)
            if($ri -ge 2){$shim='<script src="/'+$Token+'/0/web-host.js"></script>';if($html -match '(?i)<head[^>]*>'){$html=[regex]::Replace($html,'(?i)(<head[^>]*>)','$1'+$shim,1)}else{$html=$shim+$html}}
            $data=[Text.Encoding]::UTF8.GetBytes($html);$res.ContentLength64=$data.Length;if($req.HttpMethod -eq 'GET'){$res.OutputStream.Write($data,0,$data.Length)};return
        }
        $stream=[IO.File]::Open($file,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::ReadWrite);$length=$stream.Length;$start=0L;$end=$length-1
        $res.AddHeader('Accept-Ranges','bytes')
        if($req.Headers['Range']){
            $range=[regex]::Match($req.Headers['Range'],'^bytes=(\d*)-(\d*)$')
            if(-not $range.Success -or ($range.Groups[1].Value -eq '' -and $range.Groups[2].Value -eq '')){$res.StatusCode=416;$res.AddHeader('Content-Range',"bytes */$length");return}
            if($range.Groups[1].Value -eq ''){$suffix=[long]$range.Groups[2].Value;$start=[Math]::Max(0,$length-$suffix)}else{$start=[long]$range.Groups[1].Value;if($range.Groups[2].Value -ne ''){$end=[Math]::Min($end,[long]$range.Groups[2].Value)}}
            if($start -ge $length -or $end -lt $start){$res.StatusCode=416;$res.AddHeader('Content-Range',"bytes */$length");return}
            $res.StatusCode=206;$res.AddHeader('Content-Range',"bytes $start-$end/$length")
        }
        $remaining=[Math]::Max(0,$end-$start+1);$res.ContentLength64=$remaining
        if($req.HttpMethod -eq 'GET'){$null=$stream.Seek($start,[IO.SeekOrigin]::Begin);$buffer=New-Object byte[] 65536;while($remaining -gt 0){$read=$stream.Read($buffer,0,[int][Math]::Min($remaining,$buffer.Length));if($read -le 0){break};$res.OutputStream.Write($buffer,0,$read);$remaining-=$read}}
    }catch{try{$res.StatusCode=500}catch{}}finally{if($stream){$stream.Dispose()};try{$res.Close()}catch{}}
}
$pool=[RunspaceFactory]::CreateRunspacePool(1,6);$pool.Open();$jobs=[Collections.Generic.List[object]]::new()
try{
    $pending=$listener.GetContextAsync();$parentCheck=[DateTime]::MinValue
    while($listener.IsListening){
        if($ParentPid -and ([DateTime]::UtcNow-$parentCheck).TotalSeconds -gt 3){$parentCheck=[DateTime]::UtcNow;if(-not (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)){break}}
        for($j=$jobs.Count-1;$j -ge 0;$j--){if($jobs[$j].handle.IsCompleted){try{$null=$jobs[$j].ps.EndInvoke($jobs[$j].handle)}catch{};$jobs[$j].ps.Dispose();$jobs.RemoveAt($j)}}
        if($pending.Wait(80)){
            $ctx=$pending.Result;$pending=$listener.GetContextAsync()
            if($ctx.Request.Url.AbsolutePath -eq "/$token/catalog.json" -and ([DateTime]::UtcNow-$lastScan).TotalSeconds -ge 5){try{Update-Catalog}catch{}}
            $ps=[PowerShell]::Create();$ps.RunspacePool=$pool;$null=$ps.AddScript($worker.ToString()).AddArgument($ctx).AddArgument($roots.ToArray()).AddArgument($token).AddArgument($StateDirectory)
            $jobs.Add([pscustomobject]@{ps=$ps;handle=$ps.BeginInvoke()})
        }
    }
}finally{
    $listener.Close();foreach($job in $jobs){$job.ps.Stop();$job.ps.Dispose()};$pool.Close();$pool.Dispose()
    # Never remove another invocation's state after a replacement started.
    try{$latest=[IO.File]::ReadAllText($statePath)|ConvertFrom-Json;if($latest.pid -eq $PID){Remove-Item -LiteralPath $statePath -Force}}catch{}
}
