<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>Alle Projekte griffbereit.</strong><br>Ein persönlicher Hub für Projekte, Repositories und Entwicklungswerkzeuge.</p>
  <p>
    <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha">
    <a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a>
    <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-59617a?style=flat-square" alt="Windows, macOS, Linux">
    <img src="https://img.shields.io/badge/Electron-45-47848f?style=flat-square" alt="Electron 45">
    <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later">
  </p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · Deutsch · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

Hangar vereint berufliche und private Projekte in einer Anwendung. Finde Projekte, öffne sie in deiner IDE und starte Befehle ohne manuelle Ordnersuche.

![Hangar im hellen und dunklen Design](screenshots/themes.png)

<details>
<summary>Schnellsuche</summary>

![Schnellsuche](screenshots/search-light.png)

</details>

Die Screenshots zeigen Beispieldaten.

## ✨ Funktionen

- Projekte mit Beschreibungen und Favoriten in farbigen Ordnern mit bis zu drei Ebenen organisieren.
- Projekte samt Ordnerstruktur importieren und Pfad-Aliase sowie Task-Tracker-Links nutzen.
- Projekte und Ordner in der App oder per globalem Tastenkürzel suchen.
- Projekte in IDE, Dateimanager oder Terminal öffnen, Git-Status prüfen und Branches wechseln.
- Projektbefehle und eigenständige Skripte ausführen, auch Beispiele aus dem gemeinsamen Katalog.
- Autostart, Infobereich, helles oder dunkles Design und ein Fenster im Vordergrund einstellen.

Hangar erkennt Projekt-Stacks, unterstützt helles, dunkles und Systemdesign sowie Karten- und Listenansicht. Die Suche lässt sich auf Favoriten filtern.

## 📦 Erste Schritte

1. Installer auf der [Release-Seite](https://github.com/yavabit/hangar/releases) herunterladen: `.exe` für Windows, `.dmg` für macOS oder `.AppImage` / `.deb` für Linux.
2. Hangar öffnen und ein Projekt manuell hinzufügen oder einen Projektordner importieren.
3. Bei Bedarf IDE, Terminal und Pfad-Aliase in den Einstellungen wählen.

Die Builds sind noch nicht signiert; Windows und macOS können eine Warnung anzeigen. Für den Git-Status muss `git` im `PATH` sein; zum Öffnen benötigt man eine installierte IDE mit CLI (`code`, `webstorm` oder `idea`) oder ein unterstütztes URL-Protokoll.

## 🔎 Schnellsuche

Die Suche über die Schaltfläche im Kopfbereich oder mit `Ctrl+K` öffnen. Das globale Tastenkürzel ist standardmäßig `Ctrl+Shift+Space` und lässt sich ändern.

| Aktion       |                                            |
| ------------ | ------------------------------------------ |
| `Enter`      | Projekt in IDE öffnen oder Ordner betreten |
| `Ctrl+Enter` | Projekt im Dateimanager öffnen             |
| `Ctrl+T`     | Projektterminal öffnen                     |
| `Ctrl+B`     | Git-Branch auswählen                       |

Unter macOS wird bei App-Tastenkürzeln `⌘` statt `Ctrl` verwendet.

## 💻 Befehle und Skripte

Eine Projektkarte bietet eigene Befehle und Skripte aus der `package.json` im Projektverzeichnis. Sie werden manuell in einem separaten Terminal im Projektordner ausgeführt; die Shell lässt sich vor dem Start wählen. npm-Skripte benötigen Node.js und npm.

Unter „Skripte“ lassen sich vorhandene Dateien hinzufügen oder neue erstellen, mit Syntaxhervorhebung und Zeilennummern bearbeiten, Parameter setzen und das Schließen des Terminals festlegen. Skripte können gesucht, sortiert und gestartet werden; der letzte Start wird angezeigt.

Windows unterstützt BAT, CMD, PS1 und SH (für SH ist Bash im `PATH` erforderlich), macOS und Linux SH. PS1-Parameter werden namentlich, BAT/CMD- und SH-Werte nach Reihenfolge übergeben. Parameterwerte stehen unverschlüsselt in Hangar-Daten und eignen sich nicht für Geheimnisse.

Die Karte zeigt die angegebenen Plattformen; bei eigenen Skripten lassen sie sich in den Eigenschaften festlegen.

## 🛍️ Skriptkatalog

Im Bereich „Skripte“ den Katalog öffnen, System und Kategorie wählen, Code prüfen und eine lokale Kopie hinzufügen. Katalogskripte starten nicht automatisch; spätere Katalogänderungen überschreiben die Kopie nicht.

Installierte Versionen laden den Katalog aus [`script-catalog/catalog.v2.json`](../script-catalog/catalog.v2.json) im GitHub-Branch `master`; im Entwicklungsmodus wird die lokale Datei verwendet. Der veröffentlichte Katalog benötigt Zugriff auf GitHub.

Für einen Vorschlag einen Eintrag zum Array `scripts` dieser JSON-Datei hinzufügen und einen Pull Request öffnen. Anzugeben sind eine eindeutige `id` aus kleinen lateinischen Buchstaben, Ziffern und Bindestrichen, Name, Beschreibung, Kategorie, unterstützte Plattformen (`win32`, `linux`, `darwin`), Typ (`ps1`, `bat`, `cmd`, `sh`) und `path` zu einer UTF-8-Datei in `script-catalog/scripts/` (z. B. `scripts/show-date.sh`) an. Der Pfad darf nur kleine lateinische Buchstaben, Ziffern, Binde- und Unterstriche enthalten; die Endung muss dem Typ entsprechen. Die Skriptdatei ebenfalls zum Repository hinzufügen. Das Format wird anhand des [Katalogschemas](../src/shared/schemas/scriptCatalog.schema.ts) geprüft.

`catalog.json` bleibt für ältere Hangar-Versionen erhalten; neue Einträge gehören in `catalog.v2.json`.

Jeder Eintrag enthält `sha256` der Datei; Hangar prüft den Wert vor der Anzeige. Dies prüft die Integrität, ist aber keine digitale Signatur. Anleitungen zum Erstellen, Beitragen und Verwenden stehen in der [Katalog-README](../script-catalog/README.md).

Hangar speichert den SHA-256 der Katalogversion. Die Farbe des Katalogsymbols zeigt, ob der lokale Inhalt der hinzugefügten Version entspricht; der ursprüngliche Hash steht in den Skripteigenschaften.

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

Das Skript auf den angegebenen Plattformen prüfen und Zweck und Voraussetzungen im Pull Request beschreiben. Keine Geheimnisse oder unerwarteten Aktionen einfügen.

## 🛠️ Entwicklung

Das Projekt verwendet Electron, React, TypeScript, Ant Design und Zustand.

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

Plattformpakete auf dem jeweiligen Betriebssystem bauen. Das Electron-Installationsskript ist in `package.json` über `allowScripts` freigegeben.

## 🔐 Daten und Updates

Projekte und Einstellungen werden lokal gespeichert; unter Windows lautet die Datendatei `%APPDATA%\Hangar\launcher-data.json`. Der Entwicklermodus bietet Datenexport und -import, Anwendungsinformationen und eine Vorschau des Willkommensbildschirms. Skripteinträge werden exportiert, die Dateien müssen separat übertragen werden.

Das Löschen eines Projekts, Ordners oder Skripteintrags lässt sich sieben Sekunden lang rückgängig machen. Das Verschieben einer ausgewählten Skriptdatei in den Papierkorb wird entsprechend verzögert.

Updates lassen sich manuell oder automatisch prüfen; automatischer Download und frühe Versionen sind einstellbar. Auf macOS werden neue Versionen manuell installiert. Installer und Updates benötigen weitere plattformübergreifende Tests.

Unter Windows werden Aktivitätsanzeigen lokal aus IDE-Fenstertiteln und Prozessargumenten ermittelt; nicht jedes Fenster und jeder Prozess wird erkannt. Der Electron-Renderer läuft in einer Sandbox und nutzt für Systemzugriffe eine Preload-Brücke.

## 🌍 Lokalisierung

Die Hangar-Oberfläche ist auf **Russisch und Englisch** verfügbar. Wähle die Sprache in den Einstellungen oder verwende die Systemeinstellung: Die App übernimmt eine unterstützte Sprache aus den Systemeinstellungen und verwendet andernfalls Englisch.

## 🤝 Feedback und Mitwirkung

Fehler gefunden, eine Idee oder ein Skript für den Katalog? Eröffne ein [Issue](https://github.com/yavabit/hangar/issues) oder einen [Pull Request](https://github.com/yavabit/hangar/pulls).

## 📄 Lizenz

[GNU GPL v3 oder neuer](../LICENSE).
