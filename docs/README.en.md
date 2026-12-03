<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>All your projects within reach.</strong><br>A personal hub for repositories, folders and IDEs.</p>
  <p><a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a> <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha"> <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-59617a?style=flat-square" alt="Platforms: Windows, macOS, Linux"> <img src="https://img.shields.io/badge/Electron-45-47848f?style=flat-square" alt="Electron 45"> <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later"></p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

![Hangar](screenshots/themes.png)

<details>
<summary>Quick search</summary>

![Quick search](screenshots/search-light.png)

</details>

Hangar is a local desktop hub for work and personal projects, repositories, folders and IDEs. The screenshots use demonstration projects.

## ✨ Features

- Organize projects with descriptions, favorites, colored folders up to three levels deep, path aliases and task-tracker links. Import projects with their folder structure.
- Open projects in your IDE, file manager or terminal; view Git status, switch branches and detect technology stacks.
- Search globally, use the tray and launch at system login. Choose light, dark or system themes, grid or list view, and an always-on-top window.
- On Windows, activity indicators use IDE window titles and process arguments. Detection is local and may not find every window or process.
- Run project commands and root `package.json` scripts in a terminal. Node.js and npm are needed for npm scripts.

Search includes projects and folders and can be filtered to favorites. On Windows, activity is checked locally when returning to Hangar and periodically while the window is active.

### Project commands

The terminal button on a project card lists commands from the root `package.json` and custom commands. You can add, edit or remove custom commands; they are saved in Hangar data and included in exports.

Commands run manually in a separate terminal in the project directory. The default shell comes from settings and can be changed for an individual run. npm scripts require Node.js and npm.

### Scripts

Add existing scripts or create and edit them with syntax highlighting and line numbers. Configure parameters and whether the terminal closes after execution. Search and sort scripts, or browse the GitHub catalog, review the code and save a local copy. Windows supports BAT, CMD, PS1 and SH (SH requires Bash in `PATH`); macOS and Linux support SH. The catalog does not run scripts automatically.

Deleting a project, folder or script can be undone for seven seconds. When deleting a script file, moving it to the trash is delayed until that period ends. Exports include script records, not the script files themselves.

## 🔎 Quick search

Use `Ctrl+K` in Hangar or the global shortcut `Ctrl+Shift+Space`. On macOS, use `⌘` for the in-app shortcuts.

| Shortcut     | Action                      |
| ------------ | --------------------------- |
| `Enter`      | Open in IDE or enter folder |
| `Ctrl+Enter` | Open in file manager        |
| `Ctrl+T`     | Open project terminal       |
| `Ctrl+B`     | Select Git branch           |

The global shortcut can be changed in settings.

## 📦 Installation

Download an installer from [GitHub Releases](https://github.com/yavabit/hangar/releases): Windows `.exe`, macOS `.dmg`, or Linux `.AppImage` / `.deb`. Builds are unsigned; Windows and macOS may warn on installation or first launch. Git status requires `git` in `PATH`; opening projects requires an installed IDE and its CLI or supported URL protocol.

Available IDE CLIs include `code`, `webstorm` and `idea`.

## 🔄 Updates

Settings offer manual update checks, automatic checking and downloading, and an early-release channel. macOS updates are downloaded and installed manually. Installers and update behavior still need testing across platforms.

Alpha builds receive early updates automatically; stable builds can opt in.

## 🛠️ Development

Hangar uses Electron, React, TypeScript, Ant Design and Zustand.

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build:win
npm run build:mac
npm run build:linux
```

The Electron installation script is permitted through `allowScripts` in `package.json`.

| Directory      | Purpose                                           |
| -------------- | ------------------------------------------------- |
| `src/main`     | Windows, system actions, storage, Git and updates |
| `src/preload`  | Bridge between UI and main process                |
| `src/renderer` | Application interface                             |
| `src/shared`   | Shared types, schemas and utilities               |
| `build`        | Icons and build resources                         |
| `out` / `dist` | Compiled output / installers; not stored in Git   |

## 🚀 Releases

Pushing a `v*` tag matching `package.json` starts the [release workflow](../.github/workflows/release.yml), which builds packages and creates a draft to review and publish manually. The badge above reports the latest run of this workflow, not every commit.

For the next alpha, `npm version prerelease --preid alpha` updates the version and creates a commit and tag. Push the commit and tag separately.

## 🔐 Data and security

Projects and settings are stored locally. On Windows the data file is `%APPDATA%\Hangar\launcher-data.json`. Developer mode offers export, import and application information; back up data before migrating or updating. The Electron renderer is sandboxed and accesses system functions through the preload bridge. Git status is local; update checks contact GitHub and can be disabled.

Developer mode also lets you preview the first-run welcome screen.

## 📄 License

[GNU GPL v3 or later](../LICENSE).
