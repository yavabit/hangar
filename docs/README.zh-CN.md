<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>所有项目，触手可及。</strong><br>用于管理项目、代码仓库和开发工具的个人工作台。</p>
  <p>
    <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha">
    <a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a>
    <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-59617a?style=flat-square" alt="Windows, macOS, Linux">
    <img src="https://img.shields.io/badge/Electron-45-47848f?style=flat-square" alt="Electron 45">
    <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later">
  </p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · 简体中文</p>

Hangar 将工作和个人项目集中到一个应用中。查找项目、在 IDE 中打开并运行命令，无须手动浏览文件夹。

![Hangar 浅色和深色主题](screenshots/themes.png)

<details>
<summary>快速搜索</summary>

![快速搜索](screenshots/search-light.png)

</details>

截图使用的是演示项目。

## ✨ 功能

- 使用最多三级的彩色文件夹、描述和收藏整理项目。
- 保留目录结构导入项目，并使用路径别名和任务跟踪链接。
- 在应用中或通过全局快捷键查找项目和文件夹。
- 在 IDE、文件管理器或终端中打开项目，查看 Git 状态并切换分支。
- 运行项目命令和独立脚本，也可使用共享目录中的示例。
- 配置开机启动、系统托盘、浅色或深色主题以及窗口置顶。

Hangar 可识别项目技术栈，支持浅色、深色和跟随系统主题，以及卡片和列表视图。搜索结果可以筛选收藏项目。

## 📦 快速开始

1. 从[发布页面](https://github.com/yavabit/hangar/releases)下载安装包：Windows 使用 `.exe`，macOS 使用 `.dmg`，Linux 使用 `.AppImage` 或 `.deb`。
2. 打开 Hangar，手动添加项目或导入项目文件夹。
3. 根据需要在设置中选择 IDE、终端和路径别名。

安装包尚未签名，Windows 和 macOS 可能显示警告。查看 Git 状态需要 `PATH` 中有 `git`；打开项目需要已安装的 IDE 及其命令行工具（`code`、`webstorm` 或 `idea`）或支持的 URL 协议。

## 🔎 快速搜索

点击顶部搜索按钮或使用 `Ctrl+K`。默认全局快捷键为 `Ctrl+Shift+Space`，可在设置中更改。

| 操作         |                               |
| ------------ | ----------------------------- |
| `Enter`      | 在 IDE 中打开项目或进入文件夹 |
| `Ctrl+Enter` | 在文件管理器中打开项目        |
| `Ctrl+T`     | 打开项目终端                  |
| `Ctrl+B`     | 选择 Git 分支                 |

macOS 中的应用内快捷键使用 `⌘` 代替 `Ctrl`。

## 💻 命令与脚本

项目卡片提供自定义命令和项目根目录 `package.json` 中的脚本。命令在项目目录下的独立终端中手动运行；启动前可以选择 shell。npm 脚本需要 Node.js 和 npm。

在“脚本”中，可添加现有文件或新建脚本，使用语法高亮和行号编辑、设置参数，并选择执行后是否关闭终端。支持搜索、排序、运行和查看上次运行时间。

Windows 支持 BAT、CMD、PS1 和 SH（SH 需要 `PATH` 中有 Bash）；macOS 和 Linux 支持 SH。PS1 参数按名称传递，BAT/CMD 和 SH 参数按顺序传递。参数值以明文保存在 Hangar 数据中，请勿用于存储密钥。

卡片会显示声明的平台；自己的脚本可以在属性中设置平台。

## 🛍️ 脚本目录

在“脚本”中打开脚本目录，选择系统和分类，检查代码后添加本地副本。目录中的脚本不会自动运行，后续目录更新也不会覆盖本地副本。

安装版从 GitHub 的 `master` 分支加载 [`script-catalog/catalog.v2.json`](../script-catalog/catalog.v2.json)；开发模式使用本地文件。加载已发布的目录需要访问 GitHub。

若要提供脚本，请在该 JSON 文件的 `scripts` 数组中添加条目并提交 pull request。请填写唯一的 `id`（小写拉丁字母、数字和连字符）、名称、描述、分类、支持的平台（`win32`、`linux`、`darwin`）、类型（`ps1`、`bat`、`cmd`、`sh`）以及指向 `script-catalog/scripts/` 中 UTF-8 文件的 `path`（例如 `scripts/show-date.sh`）。路径只能使用小写拉丁字母、数字、连字符和下划线，扩展名必须与类型一致。请同时将脚本文件添加到仓库。格式由[目录模式](../src/shared/schemas/scriptCatalog.schema.ts)验证。

`catalog.json` 为旧版 Hangar 保留；新条目请添加到 `catalog.v2.json`。

每个条目包含文件的 `sha256`，Hangar 会在显示代码前进行校验。这只能验证完整性，并非数字签名。创建、贡献和使用脚本的说明请参阅[目录 README](../script-catalog/README.md)。

Hangar 会保存目录版本的 SHA-256。目录图标的颜色表示本地内容是否与添加时的版本一致；原始指纹可在脚本属性中查看。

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

请在列出的平台上检查脚本，并在 pull request 中说明用途和要求。不要包含密钥或用户意料之外的操作。

## 🛠️ 开发

项目使用 Electron、React、TypeScript、Ant Design 和 Zustand。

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

请在对应操作系统上构建安装包。Electron 安装脚本通过 `package.json` 中的 `allowScripts` 获得许可。

## 🔐 数据与更新

项目和设置保存在本地；Windows 数据文件为 `%APPDATA%\Hangar\launcher-data.json`。开发者模式提供数据导出、导入、应用信息和欢迎界面预览。导出包含脚本记录，但脚本文件需要单独迁移。

删除项目、文件夹或脚本记录后可在七秒内撤销。如果同时选择删除脚本文件，文件会在该期限结束后移入回收站。

可手动或自动检查更新，并分别配置自动下载和抢先版本。macOS 新版本需要手动安装。各平台的安装包和更新仍需进一步验证。

在 Windows 上，活动标记根据 IDE 窗口标题和进程参数在本地判断，可能无法识别全部窗口或进程。Electron 渲染进程运行在沙箱中，通过 preload 桥接访问系统功能。

## 🌍 本地化

Hangar 界面支持**俄语和英语**。可在设置中选择语言或跟随系统：应用会从系统首选语言中选择受支持的语言；如果没有受支持的语言，则使用英语。

## 🤝 反馈与贡献

发现问题、有建议或想添加脚本？请提交 [issue](https://github.com/yavabit/hangar/issues) 或 [pull request](https://github.com/yavabit/hangar/pulls)。

## 📄 许可证

[GNU GPL v3 或更高版本](../LICENSE)。
