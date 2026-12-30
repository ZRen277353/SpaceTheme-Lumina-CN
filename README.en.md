# SpaceTheme · Aurora Chinese Mix

[简体中文](README.md)

A community customization combining the SpaceTheme layout and original button materials with locally installed Lumina aurora, menu motion, and URL capsule modules. Liquid-glass refraction is disabled.

## Version 1.3.1

The floating drawer now reveals the native window bounds progressively rather than exposing its full destination before the content arrives. The list keeps its final size during animation, and opening waits for native window creation to avoid an animation restart. Its frame clock belongs to the popup. Measured Library list and user-panel bounds determine the drawer geometry, including responsive percentage widths, fixed widths, list height, and resizing while open. Mirrored edges retain the measured near-edge inset and correct trigger position. Only numeric layout metrics are cached locally.

Reload the complete Steam UI to replace old handlers. Isolated browser component, simulated native-window API, and resize regressions pass; actual Windows popup animation smoothness still needs confirmation in Steam after reload.

## Features

- Adjustable Steam, Store and Library dropdown opacity (default 76%), with a sliding hover/focus highlight.
- A moving top-navigation underline that resizes to the selected label.
- A library hover background fitted to game names, with virtual-list cleanup.
- An independent owned CEF sidebar window on Store and other pages, animated within the clipped Steam client edge. React portals render Steam’s real game-list components and user controls without rebuilding or resizing the main view. Supports both edges, delayed closing, retained list state and unified rounded clipping.
- Navigation hit areas extend half a glyph on every edge. Navigation switches immediately, prewarms and caches menu measurements, and omits the per-item opening stagger.
- Stable cross-window menu hover with native windows kept clear of their triggers. Top navigation/titlebar menus and text are centered, with a text-width moving highlight. The upper-left Steam menu retains its existing alignment.
- Bounded native resize hit testing after maximize/restore, plus cancellation of interrupted sidebar resize gestures.
- Suppression of the duplicate Immersive Translate floating button in the Steam chrome while preserving the Store browser extension.
- Separate Library and other-page sidebar opacity (default 86%) and first-open slider synchronization with the actual saved value.
- Locally generated Lumina startup, login, Steam Guard and avatar-ring styles, including the pre-account logo splash.
- Adaptive popup placement within the viewport and monitor work area, including bottom-left menus and oversized content. Notification-panel opacity defaults to 94% and is adjustable.
- A flattened early stylesheet, immediate menu initialization and no extra fixed 2.5-second loading cover.
- A keyboard-accessible Downloads button between Friends and Settings, plus a hide setting; both it and the lower-left download status open `steam://library/downloads`.
- Centered Millennium settings, restored left navigation, top-corner clipping, and clearer Chinese system fonts without persistent panel transforms or blur.

New controls are under General → Titlebar → Dropdown opacity, General → Sidebar → Library sidebar opacity / Sidebar opacity, and General → Userpanel → Notification opacity / Downloads button. Existing condition keys and saved values are preserved.

## Install

1. Install Millennium for Steam on Windows.
2. Install [Lumina](https://github.com/Fisnetia/lumina) in Millennium. The extractor targets Lumina 1.3.1 and checks required source markers before installation.
3. Download or clone this repository, open PowerShell in its folder, and run `./Install.ps1`. Use `-SteamPath 'D:\Steam'` for a custom Steam location.
4. Select **SpaceTheme · 流光中文混搭** in Millennium.

The script builds a separate `SpaceTheme-Lumina-CN` theme directory. It backs up an existing installation in local application data, never ends Steam or games, and never edits global Millennium configuration. Source archives require this build step; they are not ready-to-install themes. Reload the complete Steam UI after updating scripts, or restart Steam when convenient, so old in-memory handlers are replaced.

Generated Lumina modules are intentionally excluded from this repository and its Git history. The installer extracts them from the user's own local Lumina installation. No wallpapers, user screenshots or external renderer binaries are bundled. Run the installer again to update; no automatic overwrite update source is advertised.

Chinese localization changes displayed text only, preserving condition keys, option values, and saved preferences. The URL-bar hide option is respected.

## Credits

SpaceTheme by SpaceEnergy: MIT, with original notices preserved. Lumina by Fina / Fisnetia: consumed locally, not redistributed here. New localization, adaptation CSS and installer code: MIT. See [THIRD-PARTY.md](THIRD-PARTY.md).

This is an independent community modification, not an official Valve, Steam, Millennium, SpaceTheme or Lumina release.
