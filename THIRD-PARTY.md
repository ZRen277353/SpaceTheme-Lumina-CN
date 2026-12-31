# Attribution and distribution boundary

## SpaceTheme

Original project: https://github.com/SpaceTheme/Steam
Author: SpaceEnergy / SpaceTheme.
The original MIT license is preserved in LICENSE. Fluent UI System Icons attribution is preserved in THIRD-PARTY-SpaceTheme.md.

## Lumina

Original project: https://github.com/Fisnetia/lumina
Author: Fina / Fisnetia. Extraction rules target installed version 1.3.1.

Lumina source files are not part of this public repository, its release archives, or its Git history. Install.ps1 generates the required dependency files from the user's own installed Lumina theme. The generated vendor directory is Git-ignored. This repository's MIT license does not grant rights to those separately obtained source files.

The installer extracts only aurora, menu animation, morphing-menu, URL-bar, and associated CSS modules. It does not copy wallpapers, videos, fonts from Lumina, binaries, its wallpaper engine renderer, or the liquid-glass module.

Small local compatibility edits to generated files disable the aurora and URL width animation when reduced motion is requested. Menu-only CSS extraction omits unrelated library animations.

## New code

Chinese settings localization, SpaceTheme adaptation CSS, the installer, and release documentation are distributed under the repository MIT license. Original source notices remain in the SpaceTheme files.

## WebWallGL compatibility

The optional Scene player reads WebWallGL 3.1.0 (MIT, oneincase) from the user's installed Lumina theme. No renderer binary is published here. Source: https://github.com/oneincase/webwallgl/tree/3.1.0 . The compatibility adapter rotates control-point ring velocities and preserves consecutive size operators for those emitters. Wallpaper files are read locally without modification or redistribution. The upstream MIT notice is included in `src/lumina-mix/wallpaper/LICENSE-WebWallGL`.

The background service, isolated host and new settings interface are MIT-licensed additions. Web-host compatibility code is adapted from our standalone preview.

## Local wallpaper settings and playlists

Playlist scheduling, crossfade composition, and read-only configuration projection are new MIT-licensed code. Wallpaper Engine configuration, account/monitor metadata, user media and absolute installation paths are never distributed. Only declared supported property values and a normalized saved volume are projected to the isolated local player. The original wallpaper projects and configuration are not modified.

## Adaptive neutral-glyph contrast

The local low-resolution luminance sampler and opt-in neutral text/icon classifier are new MIT-licensed code. They send only four regional brightness numbers between the isolated loopback player and its theme host. No pixels, previews, user metadata or wallpaper files are uploaded or included in this repository. Web wallpapers use their declared local preview image rather than cross-origin page capture. The Downloads glyph is from the existing bundled FluentSystemIcons-Filled font; no new external icon dependency is introduced.

A compatible, unmodified WebWallGL 3.1.0 global build may be copied from the user’s Lumina installation or an explicitly provided local file into Millennium’s private runtime data cache, alongside the available upstream license. This isolates it from unrelated Lumina upgrades. The installer validates compatibility markers, never downloads it automatically, and does not include that cache or renderer binary in the public repository.
