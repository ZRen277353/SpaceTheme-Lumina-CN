[CmdletBinding()]
param([string]$OutputPath = $PSScriptRoot)
$ErrorActionPreference='Stop'
$utf8=New-Object Text.UTF8Encoding($false)
$source=[IO.Path]::GetFullPath($PSScriptRoot)
$OutputPath=[IO.Path]::GetFullPath($OutputPath)
function Read-Source([string]$Relative) { return [IO.File]::ReadAllText((Join-Path $source $Relative),[Text.Encoding]::UTF8).Replace("`r`n","`n") }
function Expand-Css([string]$Relative,[string[]]$Stack=@()) {
    $Relative=$Relative.Replace('\','/')
    if($Stack -contains $Relative){throw 'Circular CSS import.'}
    $nextStack=@($Stack)+$Relative
    $content=Read-Source $Relative
    $base=Split-Path -Parent (Join-Path $source $Relative)
    return [regex]::Replace($content,'@import\s+url\([''"]([^''"]+)[''"]\);',[Text.RegularExpressions.MatchEvaluator]{param($m)
        $target=[IO.Path]::GetFullPath((Join-Path $base $m.Groups[1].Value))
        if(-not $target.StartsWith($source.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'CSS import leaves source tree.'}
        return Expand-Css $target.Substring($source.TrimEnd('\').Length+1) $nextStack
    })
}
$vendor=Join-Path $OutputPath 'src\lumina-mix\vendor'
New-Item -ItemType Directory -Path $vendor -Force | Out-Null
[IO.File]::WriteAllText((Join-Path $vendor 'mix-early.css'),((Expand-Css 'src/lumina-mix/mix.css')+"`n"+(Expand-Css 'src/lumina-mix/startup.css')),$utf8)
# Embed the exact owned surface CSS before any popup can be measured/shown.
$surfaceCss=(Expand-Css 'src/lumina-mix/menu-surface.css')|ConvertTo-Json -Compress
$morph=(Read-Source 'src/lumina-mix/vendor/morph-nav.source.js').Replace('"__SPACETHEME_MENU_SURFACE_CSS__"',$surfaceCss)
[IO.File]::WriteAllText((Join-Path $vendor 'morph-nav.js'),((Read-Source 'src/lumina-mix/popup-layout.js')+"`n"+$morph),$utf8)
Write-Host 'Built standalone CSS and menu module; no Lumina installation or network required.'
