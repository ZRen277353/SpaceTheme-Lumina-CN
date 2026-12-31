[CmdletBinding()]
param(
    [string]$SteamPath,
    [string]$LuminaPath,
    [string]$DestinationPath,
    [string]$BackupRoot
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
if (-not $BackupRoot) { $BackupRoot = Join-Path $SteamPath "millennium\data\$themeName\backups" }
$BackupRoot = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($BackupRoot).TrimEnd('\')
if ($BackupRoot -eq $DestinationPath -or $BackupRoot.StartsWith($DestinationPath.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)) { throw 'BackupRoot must be outside the installed theme directory.' }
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
    if ($name -eq 'morph-nav.js') {
        $areaPattern = '(?s)    const panelArea = \(sizes\) => \{.*?\n    \};'
        if (-not [regex]::IsMatch($text, $areaPattern)) { throw 'Unsupported Lumina popup area entry point.' }
        $text = [regex]::Replace($text, $areaPattern, '    const panelArea = sizes => window.SpaceThemePopupLayout.area(sizes);')
        $replacements = @{
            'moveTo({ x: Math.round(panelX(kindOf(title), r, w)), y: Math.round(r.bottom + GAP), w, h }, instant);' = 'const placed = window.SpaceThemePopupLayout.place(wrapper, w, h, title === "Steam Root Menu" ? "steam" : kindOf(title)); surface.panel.classList.toggle("st-menu-scroll", h > placed.h + 1); surface.panel.style.setProperty("--st-menu-limit", placed.h + "px"); moveTo(placed, instant);'
            'const size = { ...n, list, w: page.offsetWidth, h: page.offsetHeight };' = 'const size = { ...n, list, ...window.SpaceThemePopupLayout.measure(page) };'
            'placePanel(wrapper, title, size ? size.w : page.offsetWidth, size ? size.h : page.offsetHeight, true);' = 'const dims = size || window.SpaceThemePopupLayout.measure(page); placePanel(wrapper, title, dims.w, dims.h, true);'
            'const w = page.offsetWidth, h = page.offsetHeight;' = 'const { w, h } = window.SpaceThemePopupLayout.measure(page);'
            'overWebView(views, panelArea(sizes))' = 'window.SpaceThemePopupLayout.overlapsViews(views, sizes)'
            'let morphOn = false, morphKnown = false;' = 'let morphOn = true, morphKnown = true;'
            'page.className = "lm-morph-page";' = 'page.className = "lm-morph-page"; page.dataset.stMenu = title; window.SpaceThemeInstallInteractions?.(doc.defaultView);'
            'const W = host.win.SteamClient.Window;' = 'const W = host.win.SteamClient.Window; W.SetResizeGrip?.(0, 0);'
            'if (panel.contains(e.target)) { clearTimeout(closeTimer); cancelSwitch(); }' = 'if (panel.contains(e.target)) { host.hovered = true; clearTimeout(closeTimer); cancelSwitch(); }'
            'else if (hovering()) close(false);' = 'else if (hovering()) { host.hovered = false; close(false); }'
            'if (panel.contains(e.target)) clearTimeout(closeTimer);' = 'if (panel.contains(e.target)) { host.hovered = true; clearTimeout(closeTimer); }'
            'if (!e.relatedTarget && hovering()) close(false); }, true);' = 'if (!e.relatedTarget && hovering()) { host.hovered = false; close(false); } }, true);'
            'if (!current) return;' = 'if (!current || (!now && surface === host && host?.hovered)) return;'
        }
        foreach ($entry in $replacements.GetEnumerator()) {
            if (-not $text.Contains($entry.Key)) { throw 'Unsupported Lumina popup geometry entry point.' }
            $text = $text.Replace($entry.Key, $entry.Value)
        }
        # Keep the local adaptation reproducible without distributing Lumina's implementation.
        $text = $text.Replace('const CLOSE_DELAY = 160, FADE = 160, SHIFT = 260', 'const CLOSE_DELAY = 160, FADE = 100, SHIFT = 150')
        $text = $text.Replace('page.dataset.stMenu = title; window.SpaceThemeInstallInteractions?.(doc.defaultView);', 'page.dataset.stMenu = title; window.SpaceThemeInstallInteractions?.(doc.defaultView); doc.defaultView.SpaceThemePrepareMenu?.(page);')
        $measureStart = '    const measure = (s, navs) => navs.map(n => {'
        if (-not $text.Contains($measureStart)) { throw 'Unsupported Lumina menu measurement entry point.' }
        $measureHelpers = @'
    // Cache dimensions only; entries and click handlers are always read fresh from Steam.
    const menuSizes = new Map();
    const measuredPage = (page, title, list) => {
        const key = title + '\n' + list.map(e => e.item ? e.item.textContent : '|').join('\n');
        let dims = menuSizes.get(key);
        if (!dims) { dims = window.SpaceThemePopupLayout.measure(page); menuSizes.set(key, dims); }
        return dims;
    };
    window.addEventListener('resize', () => menuSizes.clear());
    document.fonts?.addEventListener('loadingdone', () => menuSizes.clear());
    const measure = (s, navs) => navs.map(n => {
'@
        $text = $text.Replace($measureStart, $measureHelpers)
        $text = $text.Replace('...window.SpaceThemePopupLayout.measure(page)', '...measuredPage(page, n.title, list)')
        $text = $text.Replace('size || window.SpaceThemePopupLayout.measure(page)', 'size || measuredPage(page, title, list)')
        $text = $text.Replace('const { w, h } = window.SpaceThemePopupLayout.measure(page);', 'const { w, h } = measuredPage(page, title, items);')
        $hoverPattern = '(?s)    const hoverOpen = \(m\) => \{.*?\n    \};'
        if (-not [regex]::IsMatch($text, $hoverPattern)) { throw 'Unsupported Lumina menu hover entry point.' }
        $text = [regex]::Replace($text, $hoverPattern, @'
    const hoverOpen = (m) => {
        if (m.kind === "nav") return open(m.wrapper, m.title);
        clearTimeout(closeTimer);
        if (!current || current.kind !== m.kind) return open(m.wrapper, m.title);
        if (current.wrapper === m.wrapper) { cancelSwitch(); return true; }
        if (!readable(m)) return false;
        switchTarget = m;
        if (!switchRaf) {
            switchRaf = requestAnimationFrame(() => {
                const next = switchTarget;
                switchRaf = 0; switchTarget = null;
                if (next && current && current.kind === next.kind && next.wrapper.isConnected) open(next.wrapper, next.title);
            });
        }
        return true;
    };
'@)
        # New Steam builds derive menu enter/leave from pointer events too.
        $overStart = '    window.addEventListener("mouseover", (e) => {'
        $overEnd = '    }, true);
    // React also derives'
        $outStart = '    window.addEventListener("mouseout", (e) => {'
        $outEnd = '    }, true);

    // Click menus:'
        foreach ($marker in @($overStart,$overEnd,$outStart,$outEnd)) { if (-not $text.Contains($marker)) { throw 'Unsupported Lumina pointer event entry point.' } }
        $text = $text.Replace($overStart, '    const onManagedOver = (e) => {').Replace($overEnd, '    };
    window.addEventListener("mouseover", onManagedOver, true);
    window.addEventListener("pointerover", onManagedOver, true);
    // React also derives')
        $text = $text.Replace($outStart, '    const onManagedOut = (e) => {').Replace($outEnd, '    };
    window.addEventListener("mouseout", onManagedOut, true);
    window.addEventListener("pointerout", onManagedOut, true);

    // Click menus:')
        $text = $text.Replace('    // Click menus: open, or close if already open, before React sees the click.', @'
    // Prepare nav dimensions away from pointer input; native windows remain hidden.
    // Do not force a batch of menu layouts into Steam's startup/first-input work.
    let warmQueued = false, warmList = null;
    const warmMenus = deadline => {
        if (document.hidden || !enabled()) { warmQueued = false; warmList = null; return; }
        warmList ||= menus('nav');
        if (warmList.length) measure(inPage, [warmList.shift()]);
        if (warmList.length) window.requestIdleCallback ? requestIdleCallback(warmMenus) : setTimeout(warmMenus,100);
    };
    const queueWarm = () => {
        if (warmQueued) return;
        warmQueued = true;
        if (window.requestIdleCallback) requestIdleCallback(warmMenus);
        else setTimeout(warmMenus,500);
    };
    document.fonts?.ready.then(queueWarm); window.addEventListener('load', queueWarm, {once:true});
    // Click menus: open, or close if already open, before React sees the click.
'@)
        $text = (Read-Utf8 (Join-Path $packagePath 'src\lumina-mix\popup-layout.js')) + "`n" + $text
    }
    $files[$name] = $notice + $text
}
# Flatten local adaptation CSS and locally extracted dependencies into one early stylesheet.
function Expand-ThemeCss([string]$RelativePath, [string[]]$Stack = @()) {
    $RelativePath = $RelativePath.Replace('\','/')
    if ($Stack -contains $RelativePath) { throw 'Circular CSS import in theme source.' }
    $Stack = @($Stack) + $RelativePath
    if ($RelativePath.StartsWith('src/lumina-mix/vendor/')) {
        $key = Split-Path -Leaf $RelativePath
        if (-not $files.ContainsKey($key)) { throw "Missing generated CSS dependency: $key" }
        $content = $files[$key]
    } else { $content = Read-Utf8 (Join-Path $packagePath $RelativePath) }
    $baseDirectory = Split-Path -Parent (Join-Path $packagePath $RelativePath)
    return [regex]::Replace($content, '@import\s+url\([''"]([^''"]+)[''"]\);', [Text.RegularExpressions.MatchEvaluator]{
        param($match)
        $target = [IO.Path]::GetFullPath((Join-Path $baseDirectory $match.Groups[1].Value))
        if (-not $target.StartsWith($packagePath.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'CSS import leaves theme source directory.' }
        $next = $target.Substring($packagePath.TrimEnd('\').Length + 1)
        return Expand-ThemeCss $next $Stack
    })
}
$files['mix-early.css'] = (Expand-ThemeCss 'src/lumina-mix/mix.css') + "`n" + (Expand-ThemeCss 'src/lumina-mix/startup.css')
$stagingRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$stage = Join-Path $stagingRoot ('spacetheme-lumina-build-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null
try {
    foreach ($name in @('skin.json','LICENSE','THIRD-PARTY.md','THIRD-PARTY-SpaceTheme.md','README.md','README.en.md','src','options')) {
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
