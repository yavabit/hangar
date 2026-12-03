<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>Tous vos projets à portée de main.</strong></p>
  <p><a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a> <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha"> <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later"></p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

![Hangar](screenshots/themes.png)

Hangar est un espace de travail local pour réunir projets professionnels et personnels, dépôts, dossiers et IDE. Les captures présentent des données de démonstration.

## ✨ Fonctionnalités

- Organisez vos projets avec descriptions, favoris, dossiers colorés jusqu’à trois niveaux, alias de chemins et liens vers un outil de suivi. Importez une arborescence de projets.
- Ouvrez un projet dans l’IDE, le gestionnaire de fichiers ou le terminal ; consultez l’état Git, changez de branche et détectez les technologies.
- Utilisez la recherche globale, la zone de notification et le démarrage automatique. Choisissez le thème clair, sombre ou système, la vue en cartes ou en liste et la fenêtre toujours au premier plan.
- Sous Windows, les indicateurs d’activité utilisent les titres des fenêtres IDE et les arguments des processus. Cette détection locale peut manquer certaines activités.
- Lancez les commandes du projet et les scripts du `package.json` à sa racine dans un terminal. Les scripts npm nécessitent Node.js et npm.

### Scripts

Ajoutez des fichiers existants ou créez et modifiez des scripts avec coloration syntaxique et numéros de ligne. Configurez leurs paramètres et la fermeture du terminal. Recherchez et triez vos scripts ou consultez le catalogue GitHub, examinez le code et ajoutez-en une copie locale. Windows prend en charge BAT, CMD, PS1 et SH (Bash requis dans le `PATH` pour SH), macOS et Linux SH. Aucun script du catalogue n’est lancé automatiquement.

La suppression d’un projet, dossier ou script peut être annulée pendant sept secondes. Si le fichier du script doit être supprimé, son déplacement vers la corbeille attend la fin de ce délai. L’export contient les entrées des scripts, pas leurs fichiers.

## 🔎 Recherche rapide

Dans Hangar, utilisez `Ctrl+K` ; le raccourci global est `Ctrl+Shift+Space`. Sur macOS, utilisez `⌘` pour les raccourcis internes. Le raccourci global est configurable.

| Raccourci    | Action                                      |
| ------------ | ------------------------------------------- |
| `Enter`      | Ouvrir dans l’IDE ou entrer dans le dossier |
| `Ctrl+Enter` | Ouvrir dans le gestionnaire de fichiers     |
| `Ctrl+T`     | Ouvrir le terminal du projet                |
| `Ctrl+B`     | Choisir une branche Git                     |

## 📦 Installation et mises à jour

Téléchargez sur [GitHub Releases](https://github.com/yavabit/hangar/releases) : `.exe` pour Windows, `.dmg` pour macOS, `.AppImage` ou `.deb` pour Linux. Les versions ne sont pas signées ; Windows et macOS peuvent afficher un avertissement. L’état Git nécessite `git` dans le `PATH`, et l’ouverture d’un projet nécessite un IDE installé avec son CLI ou un protocole URL pris en charge.

Les réglages permettent de vérifier et télécharger les mises à jour manuellement ou automatiquement et d’activer les versions anticipées. Sur macOS, l’installation est manuelle. Les installateurs et mises à jour restent à vérifier sur chaque plateforme.

## 🛠️ Développement

Electron, React, TypeScript, Ant Design et Zustand :

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build:win
npm run build:mac
npm run build:linux
```

Construisez de préférence chaque version sur son système. `src/main` contient les services système, `src/preload` le pont, `src/renderer` l’interface, `src/shared` les types partagés ; `build` contient les ressources et `out` / `dist` les résultats générés.

## 🚀 Versions

Un tag `v*` correspondant à `package.json` déclenche le [workflow de publication](../.github/workflows/release.yml), qui construit les paquets et prépare un brouillon à vérifier et publier manuellement. Le badge indique le dernier lancement de ce workflow.

## 🔐 Données et sécurité

Les données sont locales ; sous Windows : `%APPDATA%\Hangar\launcher-data.json`. Le mode développeur permet l’export, l’import et l’affichage des informations de l’application. Sauvegardez avant une migration ou une mise à jour. Le moteur de rendu Electron est isolé et accède au système par le pont preload. Git est interrogé localement ; la vérification des mises à jour contacte GitHub et peut être désactivée.

## 📄 Licence

[GNU GPL v3 ou version ultérieure](../LICENSE).
