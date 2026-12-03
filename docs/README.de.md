<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>Alle Projekte griffbereit.</strong></p>
  <p><a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a> <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha"> <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later"></p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

![Hangar](screenshots/themes.png)

Hangar ist ein lokaler Desktop-Hub für private und berufliche Projekte, Repositories, Ordner und IDEs. Die Screenshots zeigen Beispieldaten.

## ✨ Funktionen

- Projekte mit Beschreibung, Favoriten, farbigen Ordnern bis zu drei Ebenen, Pfad-Aliasen und Links zum Task-Tracker organisieren; Ordnerstrukturen importieren.
- Projekte in IDE, Dateimanager oder Terminal öffnen, Git-Status prüfen, Branches wechseln und Technologie-Stacks erkennen.
- Globale Suche, Infobereich und Autostart nutzen; helles, dunkles oder Systemdesign, Karten- oder Listenansicht und Fenster im Vordergrund wählen.
- Windows-Aktivitätsanzeigen vergleichen IDE-Fenstertitel und Prozessargumente. Die lokale Erkennung findet möglicherweise nicht alle Fenster und Prozesse.
- Projektbefehle und Skripte aus der `package.json` im Projektverzeichnis im Terminal starten. Für npm-Skripte sind Node.js und npm nötig.

### Skripte

Vorhandene Skripte hinzufügen oder neue mit Syntaxhervorhebung und Zeilennummern erstellen und bearbeiten. Parameter und das Schließen des Terminals nach der Ausführung festlegen; Skripte suchen, sortieren oder im GitHub-Katalog den Code prüfen und eine lokale Kopie hinzufügen. Windows unterstützt BAT, CMD, PS1 und SH (für SH ist Bash im `PATH` nötig), macOS und Linux SH. Der Katalog startet nichts automatisch.

Das Löschen von Projekt, Ordner oder Skript lässt sich sieben Sekunden lang rückgängig machen. Das Verschieben einer Skriptdatei in den Papierkorb erfolgt erst nach Ablauf dieser Zeit. Exportiert werden Skripteinträge, nicht die Dateien selbst.

## 🔎 Schnellsuche

`Ctrl+K` in Hangar oder global `Ctrl+Shift+Space`; auf macOS bei den internen Tastenkürzeln `⌘` verwenden. Das globale Tastenkürzel lässt sich einstellen.

| Taste        | Aktion                             |
| ------------ | ---------------------------------- |
| `Enter`      | In IDE öffnen oder Ordner betreten |
| `Ctrl+Enter` | Im Dateimanager öffnen             |
| `Ctrl+T`     | Projektterminal öffnen             |
| `Ctrl+B`     | Git-Branch auswählen               |

## 📦 Installation und Updates

Installer auf [GitHub Releases](https://github.com/yavabit/hangar/releases): Windows `.exe`, macOS `.dmg`, Linux `.AppImage` oder `.deb`. Die Builds sind nicht signiert; Windows und macOS können warnen. Git-Status benötigt `git` im `PATH`, das Öffnen eine installierte IDE mit CLI oder unterstütztem URL-Protokoll.

Updates können manuell oder automatisch geprüft und heruntergeladen werden; frühe Versionen sind einstellbar. Auf macOS erfolgt die Installation manuell. Installer und Updates müssen plattformübergreifend noch geprüft werden.

## 🛠️ Entwicklung

Electron, React, TypeScript, Ant Design und Zustand:

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build:win
npm run build:mac
npm run build:linux
```

Plattformpakete möglichst auf dem jeweiligen Betriebssystem bauen. `src/main`: Systemdienste; `src/preload`: Brücke; `src/renderer`: Oberfläche; `src/shared`: gemeinsame Typen; `build`: Ressourcen; `out` / `dist`: generierte Dateien.

## 🚀 Releases

Ein zu `package.json` passender `v*`-Tag startet den [Release-Workflow](../.github/workflows/release.yml). Er erstellt Pakete und einen Entwurf zur manuellen Prüfung und Veröffentlichung. Das Badge zeigt den letzten Lauf dieses Workflows.

## 🔐 Daten und Sicherheit

Daten werden lokal gespeichert; unter Windows in `%APPDATA%\Hangar\launcher-data.json`. Der Entwicklermodus bietet Export, Import und Anwendungsinformationen. Vor Umzug oder Update eine Sicherung erstellen. Der Electron-Renderer läuft in einer Sandbox; Systemzugriffe erfolgen über die Preload-Brücke. Git-Status wird lokal geprüft; Updateprüfungen kontaktieren GitHub und sind abschaltbar.

## 📄 Lizenz

[GNU GPL v3 oder neuer](../LICENSE).
