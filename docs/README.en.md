<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>All your projects within reach.</strong><br>A personal hub for projects, repositories and development tools.</p>
  <p>
    <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha">
    <a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a>
    <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-59617a?style=flat-square" alt="Windows, macOS, Linux">
    <img src="https://img.shields.io/badge/Electron-45-47848f?style=flat-square" alt="Electron 45">
    <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later">
  </p>
</div>

<p align="center"><a href="../README.md">Русский</a> · English · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

Hangar brings work and personal projects into one application. Find a project, open it in your IDE and run commands without navigating folders by hand.

![Hangar light and dark themes](screenshots/themes.png)

<details>
<summary>Quick search</summary>

![Quick search](screenshots/search-light.png)

</details>

The screenshots show demonstration projects.

## ✨ Features

- Organize projects in colored folders up to three levels deep, with descriptions and favorites.
- Import projects with their folder structure; use path aliases and task-tracker links.
- Find projects and folders in the app or with a global shortcut.
- Open projects in an IDE, file manager or terminal; inspect Git status and switch branches.
- Run project commands and standalone scripts, including examples from the shared catalog.
- Configure startup at login, the system tray, light or dark themes and an always-on-top window.

Hangar detects project stacks, supports light, dark and system themes, and offers grid and list views. Search can be filtered to favorites.

## 📦 Getting started

1. Download an installer from [Releases](https://github.com/yavabit/hangar/releases): `.exe` for Windows, `.dmg` for macOS, or `.AppImage` / `.deb` for Linux.
2. Open Hangar and add a project manually or import a folder of projects.
3. Choose your IDE, terminal and path aliases in settings if needed.

Builds are not signed yet; Windows and macOS may display a warning. Git status requires `git` in `PATH`. Opening a project requires an installed IDE and its CLI (`code`, `webstorm` or `idea`), or a supported URL protocol.

## 🔎 Quick search

Open search from the header or with `Ctrl+K`. The default global shortcut is `Ctrl+Shift+Space` and can be changed in settings.

| Action       |                                             |
| ------------ | ------------------------------------------- |
| `Enter`      | Open a project in the IDE or enter a folder |
| `Ctrl+Enter` | Open a project in the file manager          |
| `Ctrl+T`     | Open the project terminal                   |
| `Ctrl+B`     | Choose a Git branch                         |

On macOS, use `⌘` instead of `Ctrl` for in-app shortcuts.

## 💻 Commands and scripts

A project card provides custom commands and scripts from its root `package.json`. Commands run manually in a separate terminal in the project directory; choose the shell before running. npm scripts require Node.js and npm.

Under Scripts, add an existing file or create one, edit it with syntax highlighting and line numbers, configure parameters and choose whether the terminal closes after execution. Search, sort and run your scripts and see when each last ran.

Windows supports BAT, CMD, PS1 and SH (SH requires Bash in `PATH`); macOS and Linux support SH. PS1 parameters are passed by name; BAT/CMD and SH values are positional. Parameter values are stored as plain text in Hangar data, so do not use them for secrets.

The card shows the declared platforms; you can set them in the properties of your own scripts.

## 🛍️ Script catalog

Open Script catalog in the Scripts section, select a platform and category, review the code and add a local copy. Catalog scripts never run automatically; later catalog changes do not overwrite your copy.

In installed builds the catalog is fetched from [`script-catalog/catalog.v2.json`](../script-catalog/catalog.v2.json) on the GitHub `master` branch; development builds use the local file. Access to GitHub is required to load the published catalog.

To propose a script, add an entry to the JSON file’s `scripts` array and open a pull request. Provide a unique `id` using lowercase Latin letters, digits and hyphens, a name, description, category, supported platforms (`win32`, `linux`, `darwin`), type (`ps1`, `bat`, `cmd`, `sh`) and a `path` to a UTF-8 file inside `script-catalog/scripts/` (for example, `scripts/show-date.sh`). Use only lowercase Latin letters, digits, hyphens and underscores in the path; the extension must match the type. Add the script file to the repository. The format is checked against the [catalog schema](../src/shared/schemas/scriptCatalog.schema.ts).

The `catalog.json` file remains for older Hangar versions; add new entries to `catalog.v2.json`.

Each entry includes the file’s `sha256`; Hangar checks it before displaying the code. This verifies integrity, not a digital signature. See the [catalog README](../script-catalog/README.md) for creating, contributing and using scripts.

Hangar saves the catalog version’s SHA-256. The catalog icon’s color shows whether local content matches the version that was added; the original fingerprint is available in the script’s properties.

```json
{
  "id": "unix-disk-space",
  "name": "Disk space",
  "description": "Show available disk space",
  "category": "System",
  "platforms": ["linux", "darwin"],
  "type": "sh",
  "path": "scripts/unix/unix-disk-space.sh",
  "sha256": "9b5b6dd6b560779926f3521c722bcbe7124dc0fd3988e3604c838db40c87be65"
}
```

Check the script on the listed platforms and explain its purpose and requirements in your pull request. Do not include secrets or unexpected actions.

## 🛠️ Development

The project uses Electron, React, TypeScript, Ant Design and Zustand.

```bash
npm install
npm run dev
```

```bash
npm run typecheck
npm run lint
npm run build:win
npm run build:mac
npm run build:linux
```

Build platform packages on their respective operating systems. Electron’s install script is permitted through `allowScripts` in `package.json`.

## 🔐 Data and updates

Projects and settings are stored locally; on Windows the data file is `%APPDATA%\Hangar\launcher-data.json`. Developer mode provides data export and import, application information and a welcome-screen preview. Script records are exported; transfer the script files separately.

Deletion of a project, folder or script record can be undone for seven seconds. If a script file is selected for deletion, moving it to the trash is delayed for that period.

Check updates manually or automatically; automatic downloads and early releases are configurable. On macOS, install new versions manually. Installers and updates still require further cross-platform verification.

On Windows, activity indicators are determined locally from IDE window titles and process arguments; not every window or process can be identified. The Electron renderer is sandboxed and accesses system functions through a preload bridge.

## 🌍 Localization

Hangar's interface is available in **Russian and English**. Choose a language in settings or use the system setting: the app selects a supported language from your system preferences and falls back to English if none is supported.

## 🤝 Feedback and contributing

Found a bug, have an idea or want to add a catalog script? Open an [issue](https://github.com/yavabit/hangar/issues) or submit a [pull request](https://github.com/yavabit/hangar/pulls).

## 📄 License

[GNU GPL v3 or later](../LICENSE).
