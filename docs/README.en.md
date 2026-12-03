<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>All your projects within reach.</strong></p>
  <p><a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a> <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha"> <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later"></p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

![Hangar](screenshots/themes.png)

Hangar is a local desktop hub for work and personal projects, repositories, folders and IDEs. The screenshots use demonstration projects.

## ✨ Features

- Organize projects with descriptions, favorites, colored folders up to three levels deep, path aliases and task-tracker links. Import projects with their folder structure.
- Open projects in your IDE, file manager or terminal; view Git status, switch branches and detect technology stacks.
- Search globally, use the tray and launch at system login. Choose light, dark or system themes, grid or list view, and an always-on-top window.
- On Windows, activity indicators use IDE window titles and process arguments. Detection is local and may not find every window or process.
- Run project commands and root `package.json` scripts in a terminal. Node.js and npm are needed for npm scripts.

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

## 📦 Installation and updates

Download an installer from [GitHub Releases](https://github.com/yavabit/hangar/releases): Windows `.exe`, macOS `.dmg`, or Linux `.AppImage` / `.deb`. Builds are unsigned; Windows and macOS may warn on installation or first launch. Git status requires `git` in `PATH`; opening projects requires an installed IDE and its CLI or supported URL protocol.

Settings offer manual update checks, automatic checking and downloading, and an early-release channel. macOS updates are downloaded and installed manually. Installers and update behavior still need testing across platforms.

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

Build each platform on its respective OS. `src/main` contains system services, `src/preload` the bridge, `src/renderer` the UI, `src/shared` shared types; `build` contains build resources and `out` / `dist` contain generated output.

## 🚀 Releases

Pushing a `v*` tag matching `package.json` starts the [release workflow](../.github/workflows/release.yml), which builds packages and creates a draft to review and publish manually. The badge above reports the latest run of this workflow, not every commit.

## 🔐 Data and security

Projects and settings are stored locally. On Windows the data file is `%APPDATA%\Hangar\launcher-data.json`. Developer mode offers export, import and application information; back up data before migrating or updating. The Electron renderer is sandboxed and accesses system functions through the preload bridge. Git status is local; update checks contact GitHub and can be disabled.

## 📄 License

[GNU GPL v3 or later](../LICENSE).
