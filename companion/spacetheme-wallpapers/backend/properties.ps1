# Read-only projection: never serve the Wallpaper Engine config, user identity or absolute paths.
function ConvertTo-WallpaperKey([string]$Path) {
    try { return [IO.Path]::GetFullPath($Path.Replace('/','\')).TrimEnd('\').ToLowerInvariant() } catch { return '' }
}
function Read-EngineProfile([string[]]$ConfigPaths) {
    $result=@{}
    foreach($path in $ConfigPaths) {
        try {
            $file=Get-Item -LiteralPath $path -ErrorAction Stop
            if($file.Length -gt 33554432 -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)){continue}
            $config=[IO.File]::ReadAllText($path)|ConvertFrom-Json
            $accounts=@($config.PSObject.Properties|Where-Object{($_.Value.wproperties -or $_.Value.wallpaperproperties)})
            $account=@($accounts|Where-Object{$_.Name -eq $env:USERNAME})|Select-Object -First 1
            if(-not $account){$account=$accounts|Select-Object -First 1}
            if(-not $account){continue}
            $wallpaperProperties=if($account.Value.wproperties){$account.Value.wproperties}else{$account.Value.wallpaperproperties}
            foreach($entry in $wallpaperProperties.PSObject.Properties) {
                $key=ConvertTo-WallpaperKey $entry.Name
                if(-not $key){continue}
                $screens=$entry.Value
                $preferred=$screens.PSObject.Properties['Monitor0']
                if(-not $preferred){$preferred=$screens.PSObject.Properties|Sort-Object Name|Select-Object -First 1}
                if($preferred -and $preferred.Value -is [pscustomobject]){$result[$key]=$preferred.Value}
            }
        } catch { }
    }
    return $result
}
function Get-ImportedWallpaperProperties($Project,[string]$EntryPath,[string]$FolderPath,[hashtable]$Profile) {
    $values=@{};$count=0;$skipped=0;$saved=$Profile[(ConvertTo-WallpaperKey $EntryPath)]
    if($saved -and $saved.userproperties){$custom=$saved.userproperties}
    elseif($saved -and $saved.properties){$custom=$saved.properties}
    else{$custom=$saved}
    foreach($property in @($Project.general.properties.PSObject.Properties)) {
        if(-not $property -or $values.Count -ge 512){continue}
        $name=[string]$property.Name;$definition=$property.Value;$type=[string]$definition.type
        if($name.Length -gt 128 -or $name -in @('__proto__','constructor','prototype') -or -not $definition.PSObject.Properties['value']){continue}
        if($type -in @('group','groupend','button','text','textlink')){continue}
        $override=if($custom){$custom.PSObject.Properties[$name]}else{$null}
        $value=if($override){$override.Value}else{$definition.value}
        if($value -is [pscustomobject] -and $value.PSObject.Properties['value']){$value=$value.value}
        try {
            if($type -eq 'bool') {
                $value=($value -eq $true -or $value -eq 1 -or [string]$value -eq 'true')
            } elseif($type -eq 'slider') {
                $number=0.0
                if(-not [double]::TryParse([string]$value,[Globalization.NumberStyles]::Float,[Globalization.CultureInfo]::InvariantCulture,[ref]$number) -or [double]::IsNaN($number) -or [double]::IsInfinity($number)){continue}
                if($definition.PSObject.Properties['min']){$number=[Math]::Max([double]$definition.min,$number)}
                if($definition.PSObject.Properties['max']){$number=[Math]::Min([double]$definition.max,$number)}
                $value=$number
            } elseif($type -in @('file','directory')) {
                # Relative wallpaper-local files are supported; never expose arbitrary user files.
                $value=[string]$value
                if($value){
                    if($value -match '^[a-zA-Z]+://'){$skipped++;continue}
                    $resolved=if([IO.Path]::IsPathRooted($value)){[IO.Path]::GetFullPath($value)}else{[IO.Path]::GetFullPath((Join-Path $FolderPath $value))}
                    if(-not $resolved.StartsWith($FolderPath.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)){$skipped++;continue}
                    $value=$resolved.Substring($FolderPath.TrimEnd('\').Length+1).Replace('\','/')
                }
            } elseif($value -isnot [bool] -and $value -isnot [ValueType]) {
                if($value -isnot [string] -or $value.Length -gt 4096){continue}
                # User text cannot be used to leak local filenames into an isolated wallpaper.
                if($value -match '(?i)(?:[a-z]:[\\/]|file://|\\\\)'){$skipped++;continue}
            }
            $values[$name]=$value
            if($override){$count++}
        } catch { $skipped++ }
    }
    $volume=$null
    if($saved -and $saved.PSObject.Properties['volume']) {
        try{$volume=[double]$saved.volume;if($volume -gt 1){$volume/=100};$volume=[Math]::Min(1.0,[Math]::Max(0.0,$volume))}catch{$volume=$null}
    }
    return [pscustomobject]@{properties=$values;savedPropertyCount=$count;skippedPropertyCount=$skipped;engineVolume=$volume}
}
