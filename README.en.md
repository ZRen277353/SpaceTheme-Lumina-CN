# SpaceTheme · Aurora Chinese Mix

[简体中文](README.md)

A community customization combining the SpaceTheme layout and original button materials with locally installed Lumina aurora, menu motion, and URL capsule modules. Liquid-glass refraction is disabled.

## Install

1. Install Millennium for Steam on Windows.
2. Install [Lumina](https://github.com/Fisnetia/lumina) in Millennium. The extractor targets Lumina 1.3.1 and checks required source markers before installation.
3. Download or clone this repository, open PowerShell in its folder, and run `./Install.ps1`. Use `-SteamPath 'D:\Steam'` for a custom Steam location.
4. Select **SpaceTheme · 流光中文混搭** in Millennium.

The script builds a separate `SpaceTheme-Lumina-CN` theme directory. It backs up an existing installation in local application data, never ends Steam or games, and never edits global Millennium configuration. Source archives require this build step; they are not ready-to-install themes.

Generated Lumina modules are intentionally excluded from this repository and its Git history. The installer extracts them from the user's own local Lumina installation. No wallpapers, user screenshots or external renderer binaries are bundled. Run the installer again to update; no automatic overwrite update source is advertised.

Chinese localization changes displayed text only, preserving condition keys, option values, and saved preferences. The URL-bar hide option is respected.

## Credits

SpaceTheme by SpaceEnergy: MIT, with original notices preserved. Lumina by Fina / Fisnetia: consumed locally, not redistributed here. New localization, adaptation CSS and installer code: MIT. See [THIRD-PARTY.md](THIRD-PARTY.md).

This is an independent community modification, not an official Valve, Steam, Millennium, SpaceTheme or Lumina release.
