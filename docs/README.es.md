<div align="center">
  <img src="../src/renderer/src/shared/assets/logo/logo.svg" width="96" alt="Hangar">
  <h1>Hangar</h1>
  <p><strong>Todos tus proyectos al alcance.</strong><br>Un centro personal para proyectos, repositorios y herramientas de desarrollo.</p>
  <p>
    <img src="https://img.shields.io/badge/status-alpha-786ee6?style=flat-square" alt="Alpha">
    <a href="https://github.com/yavabit/hangar/actions/workflows/release.yml"><img src="https://github.com/yavabit/hangar/actions/workflows/release.yml/badge.svg" alt="Release workflow"></a>
    <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-59617a?style=flat-square" alt="Windows, macOS, Linux">
    <img src="https://img.shields.io/badge/Electron-45-47848f?style=flat-square" alt="Electron 45">
    <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-59617a?style=flat-square" alt="GPL-3.0-or-later">
  </p>
</div>

<p align="center"><a href="../README.md">Русский</a> · <a href="README.en.md">English</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a> · Español · <a href="README.zh-CN.md">简体中文</a></p>

Hangar reúne proyectos personales y de trabajo en una aplicación. Encuentra un proyecto, ábrelo en tu IDE y ejecuta comandos sin recorrer carpetas manualmente.

![Temas claro y oscuro de Hangar](screenshots/themes.png)

<details>
<summary>Búsqueda rápida</summary>

![Búsqueda rápida](screenshots/search-light.png)

</details>

Las capturas muestran proyectos de demostración.

## ✨ Funciones

- Organiza proyectos en carpetas de colores de hasta tres niveles, con descripciones y favoritos.
- Importa proyectos conservando su estructura y utiliza alias de rutas y enlaces al gestor de tareas.
- Busca proyectos y carpetas desde la aplicación o con un atajo global.
- Abre proyectos en el IDE, el explorador o el terminal; consulta Git y cambia de rama.
- Ejecuta comandos de proyectos y scripts independientes, incluidos ejemplos del catálogo compartido.
- Configura el inicio automático, la bandeja, el tema claro u oscuro y la ventana siempre visible.

Hangar detecta las tecnologías del proyecto, admite temas claro, oscuro y del sistema y ofrece vistas de tarjetas o lista. La búsqueda puede filtrarse por favoritos.

## 📦 Primeros pasos

1. Descarga un instalador desde [versiones](https://github.com/yavabit/hangar/releases): `.exe` para Windows, `.dmg` para macOS o `.AppImage` / `.deb` para Linux.
2. Abre Hangar y añade un proyecto manualmente o importa una carpeta de proyectos.
3. Si lo necesitas, selecciona el IDE, el terminal y los alias de rutas en los ajustes.

Las compilaciones aún no están firmadas; Windows y macOS pueden mostrar un aviso. El estado de Git requiere `git` en `PATH`; para abrir un proyecto necesitas un IDE instalado y su CLI (`code`, `webstorm` o `idea`) o un protocolo URL compatible.

## 🔎 Búsqueda rápida

Abre la búsqueda desde la cabecera o con `Ctrl+K`. El atajo global predeterminado es `Ctrl+Shift+Space` y puede cambiarse en los ajustes.

| Acción       |                                                     |
| ------------ | --------------------------------------------------- |
| `Enter`      | Abrir un proyecto en el IDE o entrar en una carpeta |
| `Ctrl+Enter` | Abrir el proyecto en el explorador                  |
| `Ctrl+T`     | Abrir el terminal del proyecto                      |
| `Ctrl+B`     | Elegir una rama Git                                 |

En macOS los atajos internos utilizan `⌘` en lugar de `Ctrl`.

## 💻 Comandos y scripts

La tarjeta del proyecto ofrece comandos personalizados y scripts del `package.json` de su raíz. Se ejecutan manualmente en un terminal independiente dentro de la carpeta del proyecto; puedes elegir la consola antes de iniciar. Los scripts npm requieren Node.js y npm.

En «Scripts» puedes añadir un archivo existente o crear uno, editarlo con resaltado y números de línea, definir parámetros y elegir si se cierra el terminal al terminar. Busca, ordena y ejecuta scripts y consulta su última ejecución.

Windows admite BAT, CMD, PS1 y SH (SH requiere Bash en `PATH`); macOS y Linux admiten SH. Los parámetros PS1 se pasan por nombre y los de BAT/CMD y SH por posición. Sus valores se guardan en texto plano en Hangar, así que no los uses para secretos.

La tarjeta muestra los sistemas declarados; puedes configurarlos en las propiedades de tus propios scripts.

## 🛍️ Catálogo de scripts

En «Scripts», abre el catálogo, elige sistema y categoría, revisa el código y añade una copia local. Los scripts no se ejecutan automáticamente y los cambios posteriores del catálogo no sobrescriben tu copia.

En la versión instalada el catálogo se descarga de [`script-catalog/catalog.v2.json`](../script-catalog/catalog.v2.json) en la rama `master` de GitHub; en desarrollo se usa el archivo local. Para cargar el catálogo publicado hace falta acceso a GitHub.

Para proponer un script, añade una entrada al array `scripts` del JSON y abre un pull request. Indica un `id` único con letras latinas minúsculas, números y guiones, nombre, descripción, categoría, plataformas (`win32`, `linux`, `darwin`), tipo (`ps1`, `bat`, `cmd`, `sh`) y la ruta `path` a un archivo UTF-8 dentro de `script-catalog/scripts/` (por ejemplo, `scripts/show-date.sh`). La ruta solo admite letras latinas minúsculas, números, guiones y guiones bajos; la extensión debe coincidir con el tipo. Añade también el archivo al repositorio. El formato se valida con el [esquema del catálogo](../src/shared/schemas/scriptCatalog.schema.ts).

`catalog.json` se conserva para versiones antiguas de Hangar; añade las nuevas entradas a `catalog.v2.json`.

Cada entrada incluye el `sha256` del archivo, que Hangar comprueba antes de mostrar el código. Verifica la integridad, pero no es una firma digital. Consulta el [README del catálogo](../script-catalog/README.md) para crear, aportar y utilizar scripts.

Hangar guarda el SHA-256 de la versión del catálogo. El color del icono indica si el contenido local coincide con la versión añadida; la huella original está disponible en las propiedades del script.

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

Comprueba el script en las plataformas indicadas y explica su finalidad y requisitos en el pull request. No incluyas secretos ni acciones inesperadas.

## 🛠️ Desarrollo

El proyecto utiliza Electron, React, TypeScript, Ant Design y Zustand.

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

Genera los paquetes en sus respectivos sistemas operativos. El script de instalación de Electron está permitido mediante `allowScripts` en `package.json`.

## 🔐 Datos y actualizaciones

Los proyectos y ajustes se guardan localmente; en Windows el archivo es `%APPDATA%\Hangar\launcher-data.json`. El modo desarrollador permite exportar e importar datos, consultar información y previsualizar la bienvenida. Las entradas de scripts se exportan; los archivos deben trasladarse por separado.

La eliminación de un proyecto, carpeta o entrada de script puede deshacerse durante siete segundos. Si se selecciona el archivo, su traslado a la papelera se retrasa ese tiempo.

Las actualizaciones se pueden comprobar manual o automáticamente; la descarga automática y las versiones anticipadas son configurables. En macOS las nuevas versiones se instalan manualmente. Los instaladores y las actualizaciones requieren más comprobaciones en cada plataforma.

En Windows, los indicadores de actividad se determinan localmente por títulos de ventanas del IDE y argumentos de procesos; no todos se pueden identificar. El renderizador de Electron está aislado y accede al sistema mediante preload.

## 🌍 Idiomas

La interfaz de Hangar está disponible en **ruso e inglés**. Elige el idioma en los ajustes o utiliza el idioma del sistema: la aplicación selecciona un idioma compatible de las preferencias del sistema y usa inglés si ninguno es compatible.

## 🤝 Comentarios y contribuciones

¿Has encontrado un error, tienes una idea o quieres añadir un script? Abre una [issue](https://github.com/yavabit/hangar/issues) o un [pull request](https://github.com/yavabit/hangar/pulls).

## 📄 Licencia

[GNU GPL v3 o posterior](../LICENSE).
