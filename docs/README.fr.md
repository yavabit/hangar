<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>Tous vos projets à portée de main.</strong><br>Un espace personnel pour vos projets, dépôts et outils de développement.</p>
  <p>
    <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha">
    <a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a>
    <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-59617a?style=flat-square" alt="Windows, macOS, Linux">
    <img src="https://img.shields.io/badge/Electron-45-47848f?style=flat-square" alt="Electron 45">
    <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later">
  </p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · Français · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

Hangar réunit projets professionnels et personnels dans une application. Retrouvez un projet, ouvrez-le dans votre IDE et lancez des commandes sans parcourir les dossiers manuellement.

![Thèmes clair et sombre de Hangar](screenshots/themes.png)

<details>
<summary>Recherche rapide</summary>

![Recherche rapide](screenshots/search-light.png)

</details>

Les captures présentent des projets de démonstration.

## ✨ Fonctionnalités

- Organisez les projets dans des dossiers colorés sur trois niveaux maximum, avec descriptions et favoris.
- Importez les projets avec leur arborescence et utilisez des alias de chemins et des liens vers un outil de suivi.
- Recherchez projets et dossiers depuis l’application ou avec un raccourci global.
- Ouvrez les projets dans l’IDE, le gestionnaire de fichiers ou le terminal ; consultez l’état Git et changez de branche.
- Lancez des commandes de projet et des scripts autonomes, notamment depuis le catalogue partagé.
- Configurez le démarrage automatique, la zone de notification, le thème clair ou sombre et la fenêtre au premier plan.

Hangar détecte les technologies du projet, propose les thèmes clair, sombre et système ainsi que les vues en cartes ou en liste. La recherche peut être filtrée sur les favoris.

## 📦 Premiers pas

1. Téléchargez un installateur depuis les [versions publiées](https://github.com/yavabit/hangar/releases) : `.exe` pour Windows, `.dmg` pour macOS ou `.AppImage` / `.deb` pour Linux.
2. Ouvrez Hangar et ajoutez un projet manuellement ou importez un dossier de projets.
3. Choisissez si nécessaire l’IDE, le terminal et les alias de chemins dans les réglages.

Les versions ne sont pas encore signées ; Windows et macOS peuvent afficher un avertissement. L’état Git nécessite `git` dans le `PATH` ; ouvrir un projet nécessite un IDE installé et son CLI (`code`, `webstorm` ou `idea`) ou un protocole URL pris en charge.

## 🔎 Recherche rapide

Ouvrez la recherche depuis l’en-tête ou avec `Ctrl+K`. Le raccourci global par défaut est `Ctrl+Shift+Space` et peut être modifié dans les réglages.

| Action       |                                                       |
| ------------ | ----------------------------------------------------- |
| `Enter`      | Ouvrir le projet dans l’IDE ou entrer dans le dossier |
| `Ctrl+Enter` | Ouvrir le projet dans le gestionnaire de fichiers     |
| `Ctrl+T`     | Ouvrir le terminal du projet                          |
| `Ctrl+B`     | Choisir une branche Git                               |

Sur macOS, les raccourcis internes utilisent `⌘` au lieu de `Ctrl`.

## 💻 Commandes et scripts

La carte d’un projet propose ses commandes personnalisées et les scripts du `package.json` à sa racine. Les commandes sont lancées manuellement dans un terminal séparé, dans le dossier du projet ; le shell peut être choisi avant le lancement. Les scripts npm nécessitent Node.js et npm.

Dans « Scripts », ajoutez un fichier existant ou créez-en un, modifiez-le avec coloration syntaxique et numéros de ligne, définissez ses paramètres et choisissez si le terminal se ferme après exécution. Recherchez, triez et lancez vos scripts et consultez leur dernier lancement.

Windows prend en charge BAT, CMD, PS1 et SH (Bash doit être dans le `PATH` pour SH) ; macOS et Linux prennent en charge SH. Les paramètres PS1 sont transmis par nom, les valeurs BAT/CMD et SH par position. Les valeurs sont stockées en clair dans Hangar : ne les utilisez pas pour des secrets.

La carte affiche les systèmes déclarés ; pour vos propres scripts, vous pouvez les définir dans les propriétés.

## 🛍️ Catalogue de scripts

Dans « Scripts », ouvrez le catalogue, choisissez un système et une catégorie, examinez le code et ajoutez une copie locale. Les scripts ne sont pas exécutés automatiquement et les modifications ultérieures du catalogue n’écrasent pas votre copie.

Dans l’application installée, le catalogue est chargé depuis [`script-catalog/catalog.v2.json`](../script-catalog/catalog.v2.json) sur la branche GitHub `master` ; en développement, le fichier local est utilisé. L’accès à GitHub est nécessaire pour charger le catalogue publié.

Pour proposer un script, ajoutez une entrée au tableau `scripts` du fichier JSON et ouvrez une pull request. Indiquez un `id` unique composé de lettres latines minuscules, chiffres et tirets, le nom, la description, la catégorie, les systèmes pris en charge (`win32`, `linux`, `darwin`), le type (`ps1`, `bat`, `cmd`, `sh`) et le chemin `path` vers un fichier UTF-8 dans `script-catalog/scripts/` (par exemple `scripts/show-date.sh`). Le chemin utilise uniquement des lettres latines minuscules, chiffres, tirets et traits de soulignement ; l’extension doit correspondre au type. Ajoutez aussi le fichier au dépôt. Le format est vérifié par le [schéma du catalogue](../src/shared/schemas/scriptCatalog.schema.ts).

`catalog.json` reste disponible pour les anciennes versions de Hangar ; ajoutez les nouvelles entrées à `catalog.v2.json`.

Chaque entrée contient le `sha256` du fichier, vérifié avant l’affichage du code. Cela vérifie l’intégrité, mais ne constitue pas une signature numérique. Consultez le [README du catalogue](../script-catalog/README.md) pour créer, proposer et utiliser des scripts.

Hangar enregistre le SHA-256 de la version du catalogue. La couleur de l’icône indique si le contenu local correspond à la version ajoutée ; l’empreinte d’origine est disponible dans les propriétés du script.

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

Vérifiez le script sur les systèmes indiqués et décrivez son objectif et ses prérequis dans la pull request. N’incluez ni secrets ni actions inattendues.

## 🛠️ Développement

Le projet utilise Electron, React, TypeScript, Ant Design et Zustand.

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

Construisez chaque paquet sur le système correspondant. Le script d’installation d’Electron est autorisé par `allowScripts` dans `package.json`.

## 🔐 Données et mises à jour

Les projets et réglages sont stockés localement ; sous Windows, le fichier est `%APPDATA%\Hangar\launcher-data.json`. Le mode développeur propose l’export et l’import, les informations de l’application et l’aperçu de l’accueil. Les entrées de scripts sont exportées ; leurs fichiers doivent être transférés séparément.

La suppression d’un projet, dossier ou script peut être annulée pendant sept secondes. Si le fichier d’un script doit être supprimé, son déplacement dans la corbeille est différé d’autant.

Les mises à jour peuvent être vérifiées manuellement ou automatiquement ; téléchargement automatique et versions anticipées sont configurables. Sur macOS, les nouvelles versions s’installent manuellement. Les installateurs et mises à jour demandent encore des vérifications sur chaque plateforme.

Sous Windows, les indicateurs d’activité sont calculés localement à partir des titres de fenêtres IDE et des arguments de processus ; certains cas ne peuvent pas être identifiés. Le moteur de rendu Electron est isolé et accède au système par le pont preload.

## 🌍 Localisation

L’interface de Hangar est disponible en **russe et en anglais**. Choisissez la langue dans les paramètres ou utilisez la langue du système : l’application sélectionne une langue prise en charge parmi les préférences du système et utilise l’anglais si aucune ne convient.

## 🤝 Retours et contributions

Un bogue, une idée ou un script à ajouter ? Ouvrez une [issue](https://github.com/yavabit/hangar/issues) ou une [pull request](https://github.com/yavabit/hangar/pulls).

## 📄 Licence

[GNU GPL v3 ou version ultérieure](../LICENSE).
