<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>所有项目，触手可及。</strong><br>用于管理仓库、文件夹和 IDE 的个人工作台。</p>
  <p><a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a> <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha"> <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-59617a?style=flat-square" alt="平台：Windows、macOS、Linux"> <img src="https://img.shields.io/badge/Electron-45-47848f?style=flat-square" alt="Electron 45"> <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later"></p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

![Hangar](screenshots/themes.png)

<details>
<summary>快速搜索</summary>

![快速搜索](screenshots/search-light.png)

</details>

Hangar 是用于管理工作和个人项目、代码仓库、文件夹及 IDE 的本地桌面应用。截图使用的是演示项目。

## ✨ 功能

- 使用项目描述、收藏、最多三级的彩色文件夹、路径别名和任务跟踪链接整理项目；支持保留文件夹结构导入。
- 在 IDE、文件管理器或终端中打开项目；查看 Git 状态、切换分支并识别技术栈。
- 支持全局搜索、系统托盘和开机启动；可选择浅色、深色或跟随系统主题、卡片或列表视图以及窗口置顶。
- Windows 活动标记依据 IDE 窗口标题和进程参数在本地判断，可能无法识别所有窗口或进程。
- 在终端中运行项目命令和项目根目录 `package.json` 中的脚本。npm 脚本需要 Node.js 和 npm。

搜索涵盖项目和文件夹，并可筛选收藏项。在 Windows 上，返回 Hangar 时以及窗口处于活动状态时会定期在本地检查活动。

### 项目命令

项目卡片上的终端按钮会显示项目根目录 `package.json` 中的命令和自定义命令。自定义命令可以添加、修改或删除，保存在 Hangar 数据中并包含在导出文件里。

命令在项目目录中的独立终端里手动运行。默认 shell 来自设置，也可以为单次运行更改。npm 脚本需要安装 Node.js 和 npm。

### 脚本

添加现有脚本，或使用语法高亮和行号创建、编辑脚本。可设置参数和执行后是否关闭终端，并搜索、排序脚本。GitHub 脚本目录允许先查看代码，再添加本地副本；不会自动运行。Windows 支持 BAT、CMD、PS1 和 SH（SH 需要 `PATH` 中有 Bash）；macOS 和 Linux 支持 SH。

删除项目、文件夹或脚本后可在七秒内撤销。选择删除脚本文件时，文件会在倒计时结束后移入回收站。数据导出包含脚本记录，但不包含脚本文件。

## 🔎 快速搜索

在 Hangar 中使用 `Ctrl+K`，全局快捷键默认为 `Ctrl+Shift+Space`。macOS 的应用内快捷键使用 `⌘`；全局快捷键可在设置中更改。

| 快捷键       | 操作                          |
| ------------ | ----------------------------- |
| `Enter`      | 在 IDE 中打开项目或进入文件夹 |
| `Ctrl+Enter` | 在文件管理器中打开            |
| `Ctrl+T`     | 打开项目终端                  |
| `Ctrl+B`     | 选择 Git 分支                 |

## 📦 安装

从 [GitHub Releases](https://github.com/yavabit/hangar/releases) 下载：Windows 使用 `.exe`，macOS 使用 `.dmg`，Linux 使用 `.AppImage` 或 `.deb`。安装包尚未签名，Windows 和 macOS 可能显示警告。Git 状态需要 `PATH` 中有 `git`；打开项目需要已安装 IDE 及其命令行工具或支持的 URL 协议。

IDE 命令行工具包括 `code`、`webstorm` 和 `idea`。

## 🔄 更新

设置中可手动或自动检查、下载更新，并启用抢先版本。macOS 更新需手动安装。各平台的安装包和更新流程仍需验证。

Alpha 版本会自动接收抢先更新；稳定版可以选择启用。

## 🛠️ 开发

项目使用 Electron、React、TypeScript、Ant Design 和 Zustand：

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build:win
npm run build:mac
npm run build:linux
```

Electron 的安装脚本通过 `package.json` 中的 `allowScripts` 获得许可。

| 目录           | 用途                             |
| -------------- | -------------------------------- |
| `src/main`     | 窗口、系统操作、存储、Git 和更新 |
| `src/preload`  | 界面与主进程之间的桥接层         |
| `src/renderer` | 应用界面                         |
| `src/shared`   | 共享类型、模式和工具             |
| `build`        | 图标和构建资源                   |
| `out` / `dist` | 编译结果 / 安装包；不存入 Git    |

## 🚀 发布

推送与 `package.json` 版本一致的 `v*` 标签会触发[发布工作流](../.github/workflows/release.yml)，构建安装包并创建待人工检查和发布的草稿。顶部徽章显示该工作流最近一次运行的状态。

下一次 alpha 发布可使用 `npm version prerelease --preid alpha` 更新版本并创建提交和标签。提交和标签需分别推送。

## 🔐 数据与安全

项目和设置保存在本地；Windows 数据文件为 `%APPDATA%\Hangar\launcher-data.json`。开发者模式支持导出、导入和查看应用信息；迁移或更新前建议备份。Electron 渲染进程运行在沙箱中，通过 preload 桥接访问系统。Git 状态在本地检查；更新检查会连接 GitHub，可在设置中关闭。

开发者模式还可以预览首次启动欢迎界面。

## 📄 许可证

[GNU GPL v3 或更高版本](../LICENSE)。
