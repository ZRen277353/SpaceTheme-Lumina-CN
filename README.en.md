# SpaceTheme · Aurora Chinese Mix

[简体中文](README.md)

A community customization combining the SpaceTheme layout and original button materials with locally installed Lumina aurora, menu motion, and URL capsule modules. Liquid-glass refraction is disabled.

## 1.6.1 Account menu alignment

- Align Library and floating-sidebar account menus to their user panel’s right edge, including both inline menus and native Steam popup windows. Reopening rechecks current geometry; limited space still triggers edge avoidance.
- Cache the validated Scene renderer in local Millennium data, independently of Lumina updates. The installer accepts a compatible local 3.1.0 global-min file via `./Install-WallpaperService.ps1 -RendererPath ./webwallgl.global.min.js -StartNow`, or reuses its existing compatible cache. It never automatically downloads or redistributes the renderer or modifies Lumina. Without a compatible local renderer it warns; video/web playback remains available.
- Leave the Steam root menu, navigation alignment and native account actions unchanged.

## 1.6.0 Wallpaper catalog and readability

- Fix Chinese category dropdown translation on the single-row background page and mixed-language menus. Category menus have a solid surface to prevent underlying lettering showing through.
- Deduplicate wallpapers by normalized local file path, not title. Historical asset IDs remain routable; saved selections and playlists migrate through catalog aliases when read. Separate same-title files are retained.
- Add an opt-in **adaptive neutral text/icon contrast** switch (off by default) for navigation, the game list and user controls. It enhances gray glyphs with a light color and dark fine shadow, preserving explicitly colored status labels, disabled controls and images where identifiable.
- Sampling stays local: 24×14 video/Scene samples at most every 2.5 seconds. Web wallpapers and unreadable frames use the declared preview image, not live webpage pixels. Periodic sampling stops while paused; switching off stops reads. Unknown brightness uses a conservative fallback without altering the wallpaper.
- Match Downloads to the existing local Fluent Filled user-panel icons, including color and size.

Isolated tests cover localization, path identity, ID migration, persistence, colored-status preservation, idle scanning and actual Scene/video/web integration. Reload the Steam UI to apply; Steam and games are not automatically restarted.

## 1.5.1 inactive playback and list spacing

Background settings adds **Continue wallpaper playback while inactive**, off by default. Enabling it keeps playback running when switching to another application. The option applies immediately and persists locally; a minimized/hidden Steam client still pauses to save resources.

Library and floating game lists share a 6px horizontal content gutter and normalized outer padding, keeping game icons and collection toggles consistently inset. Native virtual-row heights/offsets, downloads layout and drawer animation are unchanged. Regressions cover default migration, focus/visibility changes, live toggling, persistence and alignment at multiple window widths.

## 1.5.0 playlists and rotation

The background page now belongs to its native settings field and is disposed when changing categories. Create named playlists, add or remove downloaded wallpapers, reorder them, or add the current search/filter results. Choose random playback without consecutive repeats or sequential playback. Rotation is off by default, with fixed intervals, random interval bounds (10–86400 seconds), and once per Steam process session available. Reloading the UI does not trigger another startup choice. Aurora pauses rotation.

New media is preloaded before covering the old wallpaper with a configurable 0–5 second crossfade. The opaque old layer remains until the fade completes, avoiding dark midpoint flashes. Failed incoming media leaves the old wallpaper visible; obsolete players are released. Reduced motion skips the fade.

The companion read-only imports declared wallpaper properties and saved volume from Wallpaper Engine configuration. It prefers the current Windows account and Monitor0, falling back to the first available profile/monitor. Saved false/zero values are retained, missing values use project defaults, and the theme master mute takes priority. Disable **Use saved Wallpaper Engine properties** to restore project defaults. Refresh the catalog after changing settings in Wallpaper Engine; already-playing media uses updated values on its next load. No original configuration or wallpaper is modified. External user-selected files, audio-reactive input and unsupported native renderer effects are not guaranteed.

Open **Millennium → this theme → Background settings → Playlists and rotation**, add cards to the active list, choose the schedule and click Play current list. Names, list membership and scheduling state remain local. Missing/uninstalled entries are skipped. Isolated tests cover category lifecycle, list persistence, rotation bounds/session deduplication, crossfade/failure cleanup, and saved properties in the actual Scene/web/video players. Real Steam rendering still needs confirmation after UI reload.

## Version 1.3.2

The floating sidebar reserves real layout space for the live download footer. Starting or finishing a download, enabling the always-visible downloads option, and resizing the client update the list area without overlapping its rows. The user panel retains the measured Library alignment. Footer controls read the committed React state rather than a stale alternate or cached download height.

The native window keeps fixed bounds while one CSS surface animates its contents and background. Native corner artifacts are removed, and loaded parent styles are reused to prevent an unthemed list flash. Steam owns virtual-list rendering and selection again. Download controls use the supported `steam://open/downloads` command; the URL capsule still displays the internal `steam://library/downloads` path. Navigation clicks on Millennium pages and redundant startup width/menu work are also corrected.

Isolated regressions cover download transitions, footer spacing, resizing, native list behavior, Downloads routing and navigation clicks. Reload the complete Steam UI after installation to replace old scripts. The current patch still needs visual confirmation in Steam after reload. Store homepage rate limiting remains under investigation and is not claimed as fixed in this release.

## 1.4.0 background settings

A separate background page defaults to Aurora, muted audio, 100% render scale and 0% blur. It discovers local Wallpaper Engine scenes, web projects and videos, with search, filters and refresh. It fixes cursor-ring particle velocities and preserves consecutive size operators for those emitters in the locally supplied WebWallGL 3.1.0 renderer.

For the optional local library, run `./Install-WallpaperService.ps1 -StartNow` from this source directory after installing the theme. This installs and enables the companion plugin with a local backup of previous code/configuration. It never ends Steam or games. The companion loads on the next Steam start; `-StartNow` starts its helper for the current session. The ordinary theme installer does not change global preferences. Default Aurora does not start a library scan or Scene renderer.

Wallpaper playback is isolated on loopback, pauses when hidden and releases old media on switching. Blur affects only the wallpaper. Missing or incompatible wallpapers fall back to Aurora. Only local web resources are permitted and the web audio-analysis callback receives silent data. Settings, wallpaper files, local paths and runtime tokens remain on the local machine. The player is a compatibility renderer, and every Wallpaper Engine effect is not guaranteed. Real Steam rendering still needs confirmation after UI reload.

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
- A keyboard-accessible Downloads button between Friends and Settings, plus a hide setting; both it and the lower-left download status use `steam://open/downloads` to open the native Downloads page.
- Centered Millennium settings, restored left navigation, top-corner clipping, and clearer Chinese system fonts without persistent panel transforms or blur.

New controls are under General → Titlebar → Dropdown opacity, General → Sidebar → Library sidebar opacity / Sidebar opacity, and General → Userpanel → Notification opacity / Downloads button. Existing condition keys and saved values are preserved.

## Install

1. Install Millennium for Steam on Windows.
2. Install [Lumina](https://github.com/Fisnetia/lumina) in Millennium. The extractor targets Lumina 1.3.1 and checks required source markers before installation.
3. Download or clone this repository, open PowerShell in its folder, and run `./Install.ps1`. Use `-SteamPath 'D:\Steam'` for a custom Steam location.
4. Select **SpaceTheme · 流光中文混搭** in Millennium.

The script builds a separate `SpaceTheme-Lumina-CN` theme directory. It backs up an existing installation under `Steam/millennium/data/SpaceTheme-Lumina-CN/backups` (or `-BackupRoot`), never ends Steam or games, and never edits global Millennium configuration. Source archives require this build step; they are not ready-to-install themes. Reload the complete Steam UI after updating scripts, or restart Steam when convenient, so old in-memory handlers are replaced.

Generated Lumina modules are intentionally excluded from this repository and its Git history. The installer extracts them from the user's own local Lumina installation. No wallpapers, user screenshots or external renderer binaries are bundled. Run the installer again to update; no automatic overwrite update source is advertised.

Chinese localization changes displayed text only, preserving condition keys, option values, and saved preferences. The URL-bar hide option is respected.

## Credits

SpaceTheme by SpaceEnergy: MIT, with original notices preserved. Lumina by Fina / Fisnetia: consumed locally, not redistributed here. New localization, adaptation CSS and installer code: MIT. See [THIRD-PARTY.md](THIRD-PARTY.md).

This is an independent community modification, not an official Valve, Steam, Millennium, SpaceTheme or Lumina release.

## Local wallpaper service

Aurora needs no plugin. To enable local Wallpaper Engine discovery, run `./Install-WallpaperService.ps1 -StartNow` from the full source checkout after installing the theme. Installing the theme alone does not install this companion. The script backs up the config and enables only **SpaceTheme 背景服务**. A running Millennium can retain its startup plugin list until the next Steam launch; the current-session service is usable immediately by reopening Background settings and refreshing the list. No Steam or game process is stopped.

Installed theme directories contain runtime resources, not development scripts or companion source. Keep the source checkout in a separate workspace.
