[CmdletBinding()]
param(
    [string]$SteamPath,
    [string]$LuminaPath,
    [string]$DestinationPath
)
$ErrorActionPreference = 'Stop'
$themeName = 'SpaceTheme-Lumina-CN'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Read-Utf8([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "Required file missing: $Path" }
    return [IO.File]::ReadAllText($Path, [Text.Encoding]::UTF8).Replace("`r`n", "`n")
}
function Write-Utf8([string]$Path, [string]$Text) {
    [IO.File]::WriteAllText($Path, $Text.TrimEnd() + "`n", $utf8)
}
function Get-Section([string]$Text, [string]$Start, [string]$End) {
    $begin = $Text.IndexOf($Start, [StringComparison]::Ordinal)
    if ($begin -lt 0) { throw "Unsupported Lumina version: source marker missing: $Start" }
    $finish = $Text.IndexOf($End, $begin + $Start.Length, [StringComparison]::Ordinal)
    if ($finish -lt 0) { throw "Unsupported Lumina version: source marker missing: $End" }
    return $Text.Substring($begin, $finish - $begin)
}
if (-not $SteamPath) {
    $SteamPath = (Get-ItemProperty -LiteralPath 'HKCU:\Software\Valve\Steam' -Name SteamPath -ErrorAction SilentlyContinue).SteamPath
    if (-not $SteamPath) { $SteamPath = Join-Path ${env:ProgramFiles(x86)} 'Steam' }
}
$SteamPath = (Resolve-Path -LiteralPath $SteamPath).Path
$themesPath = Join-Path $SteamPath 'millennium\themes'
if (-not (Test-Path -LiteralPath $themesPath -PathType Container)) { throw 'Millennium themes folder not found. Install Millennium first.' }
if (-not $LuminaPath) { $LuminaPath = Join-Path $themesPath 'lumina' }
$LuminaPath = (Resolve-Path -LiteralPath $LuminaPath).Path
if (-not $DestinationPath) { $DestinationPath = Join-Path $themesPath $themeName }
$DestinationPath = [IO.Path]::GetFullPath($DestinationPath)
$packagePath = (Resolve-Path -LiteralPath $PSScriptRoot).Path
if ((Split-Path -Leaf $DestinationPath) -ne $themeName) { throw "Destination folder must be named $themeName." }
if ($DestinationPath -eq $LuminaPath -or $DestinationPath -eq $packagePath) { throw 'Choose a separate destination; source themes must not be overwritten.' }
$luminaSkin = (Read-Utf8 (Join-Path $LuminaPath 'skin.json')) | ConvertFrom-Json
if ($luminaSkin.name -ne 'Lumina') { throw 'The selected dependency is not the Lumina theme.' }
if ($luminaSkin.version -ne '1.3.1') { Write-Warning "Rules target Lumina 1.3.1; checking markers for installed version $($luminaSkin.version)." }
# Validate and generate everything before touching an existing installed theme.
$baseCss = Read-Utf8 (Join-Path $LuminaPath 'css\base.css')
$libraryCss = Read-Utf8 (Join-Path $LuminaPath 'css\library.css')
$auroraCss = Read-Utf8 (Join-Path $LuminaPath 'css\conditions\backdrop-aurora.css')
$cascadeCss = Read-Utf8 (Join-Path $LuminaPath 'css\conditions\menu-cascade.css')
$files = @{}
$scrollIndex = $baseCss.IndexOf('/* ---- Scrollbars ---- */', [StringComparison]::Ordinal)
if ($scrollIndex -lt 0) { throw 'Unsupported Lumina version: token section not found.' }
$files['tokens.css'] = $baseCss.Substring(0, $scrollIndex)
$files['morph.css'] = Get-Section $baseCss '/* ---- Morphing nav menu' '/* ---- Achievements (shared'
$files['login.css'] = Get-Section $baseCss '/* Login window:' '/* ---- Millennium sidebar'
$auroraEnd = $auroraCss.IndexOf('[data-condition=', [StringComparison]::Ordinal)
if ($auroraEnd -lt 0) { throw 'Unsupported Lumina version: aurora section boundary not found.' }
$files['aurora.css'] = $auroraCss.Substring(0, $auroraEnd)
$cascadeEnd = $cascadeCss.IndexOf('/* Library expand:', [StringComparison]::Ordinal)
if ($cascadeEnd -lt 0) { throw 'Unsupported Lumina version: menu animation boundary not found.' }
$reducedMotion = '@media (prefers-reduced-motion: reduce) { :root { --lm-menu-close: 0ms; } .lm-morph.open, .lm-morph.open .lm-first .lm-morph-item, :is(.JFSzUCtMXFw-,.tWKaLgB0owM-).ready, :is(.JFSzUCtMXFw-,.tWKaLgB0owM-).ready :is(._76JQCA2LSJ0-,.O19fZ13-A5w-) { animation: none !important; } }'
$files['menu-cascade.css'] = $cascadeCss.Substring(0, $cascadeEnd) + "`n" + $reducedMotion
$files['url-bar.css'] = Get-Section $libraryCss '/* URL bar: a centered capsule' '.qMSrq2IijdQ-'
$files['url-always.css'] = Read-Utf8 (Join-Path $LuminaPath 'css\conditions\url-always.css')
$notice = '/* Generated locally from installed Lumina by Fina / Fisnetia. See the package THIRD-PARTY.md. */' + "`n"
foreach ($name in @('backdrop-gl.js','menu-anim.js','morph-nav.js','url-bar.js','login-anim.js')) {
    $text = Read-Utf8 (Join-Path (Join-Path $LuminaPath 'js') $name)
    if ($name -eq 'backdrop-gl.js') {
        $marker = 'if (window.__lmBackdropGL) return;'
        if (-not $text.Contains($marker)) { throw 'Unsupported Lumina backdrop entry point.' }
        $text = $text.Replace($marker, 'if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;' + "`n    " + $marker)
    }
    if ($name -eq 'url-bar.js') {
        $marker = 'const DURATION = 280;'
        if (-not $text.Contains($marker)) { throw 'Unsupported Lumina URL animation entry point.' }
        $text = $text.Replace($marker, 'const DURATION = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;')
    }
    $files[$name] = $notice + $text
}
$stagingRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$stage = Join-Path $stagingRoot ('spacetheme-lumina-build-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null
try {
    foreach ($name in @('skin.json','LICENSE','THIRD-PARTY.md','README.md','README.en.md','src','options','.github')) {
        $item = Join-Path $packagePath $name
        if (Test-Path -LiteralPath $item) { Copy-Item -LiteralPath $item -Destination $stage -Recurse -Force }
    }
    $vendor = Join-Path $stage 'src\lumina-mix\vendor'
    New-Item -ItemType Directory -Path $vendor -Force | Out-Null
    foreach ($entry in $files.GetEnumerator()) { Write-Utf8 (Join-Path $vendor $entry.Key) $entry.Value }
    $skin = (Read-Utf8 (Join-Path $stage 'skin.json')) | ConvertFrom-Json
    foreach ($patch in $skin.Patches) {
        foreach ($property in @('TargetCss','TargetJs')) {
            $target = $patch.$property
            if ($target -and -not (Test-Path -LiteralPath (Join-Path $stage $target) -PathType Leaf)) { throw "Incomplete theme build: $target" }
        }
    }
    if (Test-Path -LiteralPath $DestinationPath) {
        $backupRoot = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) "$themeName\Backups"
        $backup = Join-Path $backupRoot ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8))
        New-Item -ItemType Directory -Path $backup -Force | Out-Null
        Get-ChildItem -LiteralPath $DestinationPath -Force | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $backup -Recurse -Force }
        Write-Host "Previous installation backed up to: $backup"
    }
    New-Item -ItemType Directory -Path $DestinationPath -Force | Out-Null
    Get-ChildItem -LiteralPath $stage -Force | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $DestinationPath -Recurse -Force }
    Write-Host "Installed: $DestinationPath"
    Write-Host 'Choose the SpaceTheme Chinese mix in Millennium, then reload the theme.'
    Write-Host 'Steam, games and global Millennium preferences were not changed.'
} finally {
    # Delete only this invocation's validated, generated temporary build folder.
    $resolvedStage = [IO.Path]::GetFullPath($stage)
    if ((Split-Path -Parent $resolvedStage).TrimEnd('\') -eq $stagingRoot.TrimEnd('\') -and (Split-Path -Leaf $resolvedStage).StartsWith('spacetheme-lumina-build-')) {
        Remove-Item -LiteralPath $resolvedStage -Recurse -Force
    } else { throw 'Refused to clean a path outside the temporary build directory.' }
}
