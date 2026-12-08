import { app } from "electron";
import { resolveLanguage } from "../../shared/utils/language";
import { SettingsStorage } from "../storage/settings.storage";

const english: Record<string, string> = {
  "Проект не найден": "Project not found",
  "Папка не найдена": "Folder not found",
  "Папка проекта не является git-репозиторием":
    "The project folder is not a Git repository",
  "Не удалось прочитать package.json: некорректный JSON":
    "Could not read package.json: invalid JSON",
  "Некорректная команда": "Invalid command",
  "Выбранная оболочка недоступна на этой системе":
    "The selected shell is unavailable on this system",
  "Скрипт больше не найден в package.json":
    "The script is no longer in package.json",
  "Имя npm-скрипта содержит неподдерживаемые символы":
    "The npm script name contains unsupported characters",
  "Команда проекта не найдена": "Project command not found",
  "Не удалось найти терминал": "Could not find a terminal",
  "Алиас не найден. Сохраните настройки и попробуйте снова":
    "Alias not found. Save settings and try again",
  "Скрипт не найден": "Script not found",
  "Файл по новому пути уже существует": "A file already exists at the new path",
  "Синхронизация Git уже выполняется":
    "Git synchronization is already in progress",
  "Остановите скрипт перед перемещением": "Stop the script before moving it",
  "Файл изменился во время перемещения; попробуйте снова":
    "The file changed while it was being moved; try again",
  "Недопустимый путь или тип файла скрипта": "Invalid script path or file type",
  "Файл должен быть меньше 1 МБ": "The file must be smaller than 1 MB",
  "Редактор поддерживает только текстовые файлы в UTF-8":
    "The editor only supports UTF-8 text files",
  "Файл изменился после просмотра. Откройте подготовку заново и проверьте содержимое.":
    "The file changed after review. Reopen preparation and review its contents again.",
  "Файл пуст или превышает 1 МБ": "The file is empty or larger than 1 MB",
  "Неподдерживаемый тип скрипта": "Unsupported script type",
  "Недопустимое содержимое скрипта": "Invalid script contents",
  "Файл изменился вне Hangar. Откройте редактор заново, чтобы не перезаписать изменения.":
    "The file changed outside Hangar. Reopen the editor to avoid overwriting changes.",
  "Снова откройте скрипт в каталоге, чтобы подтвердить исходную версию":
    "Reopen the script in the catalog to confirm its source version",
  "Недопустимые данные скрипта": "Invalid script data",
  "Укажите абсолютные пути к файлу и рабочей папке":
    "Enter absolute paths for the file and working directory",
  "Этот файл используется другой записью скрипта":
    "This file is used by another script entry",
  "Файл изменился после удаления записи; он оставлен на диске":
    "The file changed after its entry was removed, so it was left on disk",
  "Путь к скрипту или рабочей папке недействителен":
    "Invalid script or working directory path",
  "Файл скрипта не найден": "Script file not found",
  "Рабочая папка не найдена": "Working directory not found",
  "Путь скрипта содержит неподдерживаемые для CMD символы":
    "The script path contains characters unsupported by CMD",
  "Параметры CMD не поддерживают символы %, !, кавычки и переносы строк":
    "CMD parameters do not support %, !, quotes or line breaks",
  "Этот тип скрипта не поддерживается на текущей системе":
    "This script type is not supported on the current system",
  "Недопустимый путь в каталоге": "Invalid catalog path",
  "Файл каталога слишком большой или недоступен":
    "The catalog file is too large or unavailable",
  "Файл каталога слишком большой": "The catalog file is too large",
  "Время загрузки каталога истекло": "Catalog download timed out",
  "Контрольная сумма скрипта не совпадает с каталогом. Обновите каталог и попробуйте снова.":
    "The script checksum does not match the catalog. Refresh the catalog and try again.",
  "Файл каталога должен быть текстом UTF-8":
    "The catalog file must be UTF-8 text",
  "Каталог содержит некорректные данные": "The catalog contains invalid data",
  "Недопустимый идентификатор скрипта": "Invalid script identifier",
  "Скрипт не найден в загруженном каталоге":
    "The script is not in the loaded catalog",
  "Файл скрипта пуст": "The script file is empty",
  "Путь или параметры содержат неподдерживаемые символы CMD":
    "The path or parameters contain characters unsupported by CMD",
  "Не удалось отследить запуск терминала": "Could not track terminal startup",
  "Один из скриптов больше не существует":
    "One of the scripts no longer exists",
  "Сначала остановите цепочку": "Stop the chain first",
  "Цепочка уже выполняется": "The chain is already running",
  "Цепочка не найдена": "Chain not found",
  "Скрипт цепочки удалён": "A script in the chain was removed",
  "Файл не похож на JSON": "The file is not valid JSON",
  "Сначала выберите файл": "Choose a file first",
  "Связанные данные изменились; отмена невозможна без потери изменений":
    "Related data changed; undo would overwrite changes",
  "Родительская папка больше не существует":
    "The parent folder no longer exists",
  "Время отмены истекло": "The undo period has expired",
  "Недопустимый источник запроса": "Invalid request origin",
  "Имена параметров должны быть уникальны": "Parameter names must be unique",
  "Тип скрипта не совпадает с расширением файла":
    "The script type does not match the file extension",
  "Идентификаторы скриптов должны быть уникальны":
    "Script identifiers must be unique",
  "Пути скриптов должны быть уникальны": "Script paths must be unique",
  "Папки проектов не найдены на диске":
    "Project folders were not found on disk",
  "В папке нет проектов": "There are no projects in the folder",
};

const patterns: [RegExp, (...args: string[]) => string][] = [
  [
    /^Папки вкладываются не глубже (\d+) уровней$/,
    (value) => `Folders cannot be nested more than ${value} levels`,
  ],
  [
    /^Нельзя переместить папку: она окажется внутри себя или глубже (\d+) уровней$/,
    (value) =>
      `The folder cannot be moved inside itself or beyond ${value} levels`,
  ],
  [
    /^Сочетание (.*) уже занято другим приложением$/s,
    (value) => `Shortcut ${value} is already used by another application`,
  ],
  [
    /^Некорректное сочетание клавиш: (.*)$/s,
    (value) => `Invalid shortcut: ${value}`,
  ],
  [
    /^Не удалось изменить автозапуск: (.*)$/s,
    (value) => `Could not change startup setting: ${value}`,
  ],
  [
    /^В файле нет данных Hangar или они повреждены \((.*)\)$/s,
    (value) => `The file does not contain valid Hangar data (${value})`,
  ],
  [
    /^Проект с таким путём уже добавлен: (.*)$/s,
    (value) => `A project with this path already exists: ${value}`,
  ],
  [/^Папка не найдена: (.*)$/s, (value) => `Folder not found: ${value}`],
  [/^Ветка «(.*)» не найдена$/s, (value) => `Branch “${value}” not found`],
  [/^Неизвестная IDE: (.*)$/s, (value) => `Unknown IDE: ${value}`],
  [
    /^Не удалось открыть папку: (.*)$/s,
    (value) => `Could not open folder: ${value}`,
  ],
  [/^GitHub вернул ответ (.*)$/s, (value) => `GitHub returned ${value}`],
  [
    /^Файл или рабочая папка скрипта «(.*)» не найдены$/s,
    (value) => `The file or working directory for “${value}” was not found`,
  ],
  [
    /^Окно скрипта «(.*)» закрылось до завершения$/s,
    (value) => `The window for “${value}” closed before the script completed`,
  ],
  [
    /^Тип (.*) не поддерживается на этой системе$/s,
    (value) => `Type ${value} is not supported on this system`,
  ],
  [
    /^«(.*)» завершился с кодом (.*)$/s,
    (name, code) => `“${name}” exited with code ${code}`,
  ],
  [
    /^(.*) не найден\. Выберите другую консоль в настройках$/s,
    (value) => `${value} not found. Choose another terminal in settings`,
  ],
  [/^(.*) не найден$/s, (value) => `${value} not found`],
];

export function translateErrorMessage(message: string): string {
  if (
    resolveLanguage(
      SettingsStorage.get().appearance.language,
      app.getPreferredSystemLanguages(),
    ) !== "en"
  )
    return message;
  if (english[message]) return english[message];
  for (const [pattern, format] of patterns) {
    const match = pattern.exec(message);
    if (match) return format(...match.slice(1));
  }
  if (message.startsWith("[")) {
    return Object.entries(english).reduce(
      (value, [source, translated]) => value.replaceAll(source, translated),
      message,
    );
  }
  return message;
}
