# SpaceTheme · Lumina Chinese Mix

[简体中文](README.md)

Standalone SpaceTheme layout with **adapted Lumina 1.3.3 code** for aurora, menus, URL capsule and login/startup styling. Chinese settings, native panel materials; no liquid-glass refraction. **Installing Lumina separately is no longer required.**

## 1.7.3

- Preserve original linear sampling for single-mip particle atlases instead of using auto-generated RGB mipmaps contaminated by transparent black. No global brightening, texture edits or colour overrides; the Hina ring/size fixes remain. Supplied mip chains, non-atlas images and generated particles are unchanged.
- Embed owned morph-menu styles for the first paint, including centered labels, minimum width and text-sized hover highlights. Steam Root remains left-aligned; custom menu opacity is retained.
- Separate per-document size caches and invalidate on stylesheet/font changes. Relayout an open native host without another ShowWindow. Briefly retry takeover when Steam registers its navigation popup late, without continuous polling.
- Added WebGL colour-pixel and actual Hina playback checks, plus late-host/no-external-CSS, font/stylesheet reload and rapid-switch fixtures. Actual Steam/desktop colour matching still needs user confirmation after an interface reload.

## 1.7.2

- Initialize native context-menu bodies without relying on `DesktopUI` or a prior Library visit; handle root/body classes arriving after theme injection.
- Resolve the actual trigger from Steam's menu component, rejecting hidden stale Library anchors. Fit account geometry before the first native `ShowWindow`, not on a later frame.
- Publish the drawer's requested native origin and owning Steam client bounds; ignore lagging CEF screen coordinates and intermediate slide transforms. Like the Library host, use absolute account-menu positioning rather than stale parent restore snapshots, clamped to the owner's current monitor/work area.
- Handle account markers on either menu root or contents; keep one configurable translucent fill, clear native chrome and pseudo-element backgrounds, and preserve rounded clipping throughout open/close animations.
- Added cold-start, pre-show, stale-coordinate, in-motion anchor and real sidebar-integration fixtures plus four-corner/closing-animation pixel checks. Actual Steam visuals still need confirmation after reloading.

## 1.7.1

- Keep native account-popup geometry stable while closing in windowed mode; ignore Steam's retained-menu positioning callbacks until the window is hidden rather than jumping to the lower-left or following the sliding drawer.
- Reopening uses the current panel's right edge; stale asynchronous positioning cannot override it. Hidden windows can still prepare their next bounds normally.
- Scope geometry hooks to native account menus only, leaving Library morph hosts, unrelated menus and main windows unchanged; restore APIs on unload. No continuous polling.
- Isolated fixtures cover windowed, maximized and negative-coordinate monitors, reopen races and cleanup. Actual Steam visuals need confirmation after an interface reload.

## 1.7.0

- Bundle the relevant Lumina modules and offline build inputs; no extraction from another installed theme.
- Round/clip outer Downloads surfaces, not only the inner chart.
- Forward the moved Notifications button to Steam's own handler exactly once.
- Dismiss titlebar menus on leave, outside press and Escape, including cross-window Store menus.
- Cancel stale delayed hides before showing popup windows; dispose the old menu host during interface reload.
- Freeze closing account-menu geometry and remove rectangular popup chrome.
- Remove automatic wallpaper-brightness sampling and text/icon recoloring entirely. Preserve wallpaper playlists, saved parameters and other settings.

Tests use isolated browser fixtures, native-window API mocks and local playback. Actual Steam visuals still require confirmation after reloading the interface; this cannot guarantee removal of flicker originating inside Steam/Millennium itself.

## Install

Install [Millennium](https://steambrew.app/), download/clone this repository, then run from its complete source folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\Install.ps1
```

Select **SpaceTheme · 流光中文混搭** in Millennium. Reload the UI once when convenient to replace old in-memory scripts. Use `-SteamPath 'D:\Steam'` for another Steam location. Existing installations are backed up under `millennium/data/SpaceTheme-Lumina-CN/backups`; `-BackupRoot` overrides this. Steam and games are never stopped, and the theme installer does not change global preferences.

`Build-Theme.ps1` reproducibly regenerates flattened early CSS and the menu entry point offline. Runtime modules are included; no Lumina installation or network access is required. Updating uses the installer again rather than an automatic overwrite update source.

## Optional Wallpaper Engine library

Default Aurora needs no plugin. For locally installed scenes, web wallpapers and videos:

```powershell
powershell -ExecutionPolicy Bypass -File .\Install-WallpaperService.ps1 -StartNow
```

This installs/enables the separate **SpaceTheme background service**, backing up old code/configuration. A healthy existing helper is reused. The plugin loads at the next Steam start; `-StartNow` also starts it for the current session without terminating Steam.

The dedicated background page defaults to Aurora, mute on, 100% render scale and 0% blur. It includes search/filter/refresh, physical-path deduplication, playlists, fixed/random/startup rotation, shuffle/sequential playback and ready-before-crossfade transitions. UI reload is not counted as another Steam launch. Saved Wallpaper Engine properties/volume are read-only; master mute wins. Inactive playback is optional (off by default); minimized/hidden Steam still pauses.

The compatible **WebWallGL 3.1.0 (MIT)** build is bundled independently of Lumina. It is pinned for the existing mouse-petal/particle adapter. `-RendererPath` accepts an explicitly provided compatible build. This is not the official Wallpaper Engine runtime and cannot guarantee all native effects, external-file properties or audio-reactive input. Unsupported media reports an error and retains the previous wallpaper or falls back to Aurora.

## Privacy / rollback

No user media, screenshots, account data, Steam/Wallpaper Engine configuration, absolute personal paths or runtime connection tokens are published. Local manifests are ignored and excluded by the installer. The read-only helper binds only to loopback and uses a random URL token. Use trusted wallpapers: web wallpapers can execute their own scripts. There is no brightness sampling or automatic recoloring.

Current pre-change tag: `before-account-anchor-v1.7.2`; result tag: `account-anchor-v1.7.2`. The previous fix remains at `before-account-close-windowed-v1.7.1` / `account-close-windowed-v1.7.1`. The standalone baseline remains at `before-standalone-menus-v1.7.0` / `standalone-menus-v1.7.0`. Save local edits before restoring an older version. Installer backups are separate from Git. Older versions retain their historical dependency requirements. Selecting another theme in Millennium also disables this theme.

## Attribution / licensing

- [SpaceTheme](https://github.com/SpaceTheme/Steam), SpaceEnergy / SpaceTheme: MIT, original LICENSE and icon notices preserved.
- **[Lumina](https://github.com/Fisnetia/lumina), Fina / Fisnetia:** this theme uses and modifies its 1.3.3 code (commit `bbf88dcfd2e2ffcb6b4ddb65160585ecc0527e83`). At verification, this upstream release did not include a separate LICENSE. No claim is made that this project's MIT license covers those modules; all original-author rights are reserved. Attribution is not a substitute for permission; confirm upstream authorization for further use/redistribution. See [THIRD-PARTY.md](THIRD-PARTY.md).
- [WebWallGL](https://github.com/oneincase/webwallgl) 3.1.0, oneincase: MIT, complete notice included.
- New localization, compatibility adaptations, settings, service and installer code: MIT, without expanding third-party permissions.

Independent community modification; not affiliated with Valve, Steam, Millennium, SpaceTheme, Lumina or Wallpaper Engine.
