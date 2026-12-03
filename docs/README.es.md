<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>Todos tus proyectos al alcance.</strong></p>
  <p><a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a> <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha"> <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later"></p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.zh-CN.md">简体中文</a></p>

![Hangar](screenshots/themes.png)

Hangar es un centro de escritorio local para proyectos personales y de trabajo, repositorios, carpetas e IDE. Las capturas muestran proyectos de demostración.

## ✨ Funciones

- Organiza proyectos con descripciones, favoritos, carpetas de colores de hasta tres niveles, alias de rutas y enlaces al gestor de tareas. Importa proyectos conservando la estructura de carpetas.
- Abre proyectos en el IDE, el explorador o el terminal; consulta el estado de Git, cambia de rama y detecta tecnologías.
- Usa la búsqueda global, la bandeja y el inicio con el sistema. Elige tema claro, oscuro o del sistema, vista de tarjetas o lista y ventana siempre visible.
- En Windows, los indicadores de actividad usan títulos de ventanas del IDE y argumentos de procesos. La detección es local y puede no encontrar todos los casos.
- Ejecuta comandos del proyecto y scripts del `package.json` de su raíz en un terminal. Los scripts de npm requieren Node.js y npm.

### Scripts

Añade archivos existentes o crea y edita scripts con resaltado de sintaxis y números de línea. Configura parámetros y el cierre del terminal. Busca y ordena scripts, o explora el catálogo de GitHub, revisa el código y añade una copia local. Windows admite BAT, CMD, PS1 y SH (SH necesita Bash en `PATH`); macOS y Linux admiten SH. El catálogo no ejecuta scripts automáticamente.

Puedes deshacer durante siete segundos la eliminación de un proyecto, carpeta o script. Si eliges eliminar el archivo, se envía a la papelera al terminar ese plazo. La exportación incluye las entradas de scripts, no sus archivos.

## 🔎 Búsqueda rápida

Usa `Ctrl+K` en Hangar o `Ctrl+Shift+Space` de forma global. En macOS usa `⌘` para los atajos internos. El atajo global se puede cambiar.

| Tecla        | Acción                                  |
| ------------ | --------------------------------------- |
| `Enter`      | Abrir en el IDE o entrar en una carpeta |
| `Ctrl+Enter` | Abrir en el explorador                  |
| `Ctrl+T`     | Abrir el terminal del proyecto          |
| `Ctrl+B`     | Elegir una rama Git                     |

## 📦 Instalación y actualizaciones

Descarga los instaladores desde [GitHub Releases](https://github.com/yavabit/hangar/releases): `.exe` para Windows, `.dmg` para macOS y `.AppImage` o `.deb` para Linux. Las compilaciones no están firmadas; Windows y macOS pueden mostrar un aviso. Para el estado de Git se necesita `git` en `PATH`; para abrir proyectos, un IDE instalado con su CLI o protocolo URL compatible.

En ajustes puedes comprobar y descargar actualizaciones manual o automáticamente y activar versiones anticipadas. En macOS la instalación es manual. Los instaladores y las actualizaciones aún requieren pruebas en cada plataforma.

## 🛠️ Desarrollo

Electron, React, TypeScript, Ant Design y Zustand:

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build:win
npm run build:mac
npm run build:linux
```

Compila cada plataforma preferiblemente en su propio sistema. `src/main`: servicios del sistema; `src/preload`: puente; `src/renderer`: interfaz; `src/shared`: tipos compartidos; `build`: recursos; `out` / `dist`: archivos generados.

## 🚀 Lanzamientos

Un tag `v*` que coincida con `package.json` activa el [flujo de publicación](../.github/workflows/release.yml), que genera paquetes y un borrador para revisar y publicar manualmente. La insignia muestra el último resultado de ese flujo.

## 🔐 Datos y seguridad

Los datos se guardan localmente; en Windows, en `%APPDATA%\Hangar\launcher-data.json`. El modo desarrollador permite exportar, importar y consultar información de la aplicación. Haz una copia de seguridad antes de migrar o actualizar. El renderizador de Electron está aislado y accede al sistema a través de preload. El estado de Git se consulta localmente; las comprobaciones de actualizaciones contactan con GitHub y pueden desactivarse.

## 📄 Licencia

[GNU GPL v3 o posterior](../LICENSE).
