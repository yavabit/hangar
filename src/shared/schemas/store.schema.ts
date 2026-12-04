import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "../utils/language";

/**
 * Версия формата данных. До первого релиза не повышается и миграций нет:
 * недостающие настройки добираются из значений по умолчанию.
 */
export const STORE_VERSION = 1;

export const ScriptSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1),
  description: z.string().optional(),
  path: z.string().trim().min(1),
  workingDirectory: z.string().trim().min(1),
  closeAfterRun: z.boolean().optional(),
  lastRunAt: z.string().optional(),
  catalogId: z.string().optional(),
  platforms: z.array(z.enum(["win32", "linux", "darwin"])).optional(),
  catalogSourceSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  catalogContentSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  parameters: z
    .array(
      z.object({
        id: z.uuid(),
        name: z
          .string()
          .trim()
          .regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
        value: z.string().max(4096),
      }),
    )
    .max(50)
    .optional()
    .refine(
      (items) =>
        !items ||
        new Set(items.map((item) => item.name.toLowerCase())).size ===
          items.length,
      "Имена параметров должны быть уникальны",
    ),
});

export type Script = z.infer<typeof ScriptSchema>;

export const ScriptChainSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional(),
  lastRunAt: z.string().optional(),
  scriptIds: z.array(z.uuid()).min(1).max(100),
  closeAfterRun: z.array(z.boolean()).max(100).optional(),
});
export type ScriptChain = z.infer<typeof ScriptChainSchema>;

export const ProjectSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  /** Пара слов о проекте: по ним тоже ищется */
  description: z.string().optional(),
  commands: z
    .array(
      z.object({
        id: z.uuid(),
        name: z.string().trim().min(1),
        command: z.string().trim().min(1),
      }),
    )
    .optional(),
  /** Полный путь или путь через алиас: "@work/shop-frontend" */
  path: z.string(),
  /** Дата последнего изменения файлов проекта */
  lastModified: z.string().optional(),
  /** Когда проект последний раз открывали из лаунчера */
  lastOpenedAt: z.string().optional(),
  isFavorite: z.boolean(),
  folderId: z.uuid().optional(),
  icon: z.string().optional(),
  gitUrl: z.string().optional(),
  /** Часть ссылки после адреса таск-трекера (из папки или из настроек): "issues/42" */
  taskPath: z.string().optional(),
});

export const FolderSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().optional(),
  /** Родительская папка. Без неё папка лежит на верхнем уровне */
  parentId: z.uuid().optional(),
  /** Цвет папки. Без него папка берёт цвет родителя */
  color: z.string().optional(),
  /** Свой адрес таск-трекера: переопределяет адрес из настроек для проектов папки и вложенных папок */
  taskTrackerUrl: z.string().optional(),
  path: z.string().optional(),
  lastDate: z.string().optional(),
  icon: z.string().optional(),
});

export const PathAliasSchema = z.object({
  id: z.uuid(),
  alias: z.string(),
  path: z.string(),
  color: z.string(),
});

export const CommonSettingsSchema = z.object({
  defaultIDE: z.enum(["vscode", "webstorm", "intellij"]),
  defaultConsole: z.string(),
  taskTrackerUrl: z.string(),
  pathAliases: z.array(PathAliasSchema).optional(),
  /** Глобальное сочетание клавиш для вызова поиска. Пустая строка — выключено */
  globalHotkey: z.string(),
  /** Крестик окна сворачивает приложение в трей */
  minimizeToTray: z.boolean(),
});

export const StatusRefreshSettingsSchema = z.object({
  /** Проверять git и даты изменения при возврате в окно */
  onFocus: z.boolean(),
  /** Проверять по таймеру, пока окно открыто */
  background: z.boolean(),
  /** Минимальный интервал между проверками и период таймера, в минутах */
  intervalMinutes: z.number().min(1).max(240),
});

export const ThemeModeSchema = z.enum(["system", "light", "dark"]);

export const AppearanceSettingsSchema = z.object({
  theme: ThemeModeSchema,
  alwaysOnTop: z.boolean(),
  language: z.enum(["system", ...SUPPORTED_LANGUAGES]),
});

export const StartupSettingsSchema = z.object({
  /** Запускать Hangar при входе в систему */
  openAtLogin: z.boolean(),
  /** При автозапуске не показывать окно: приложение сразу уходит в трей */
  startHidden: z.boolean(),
});

export const UpdateSettingsSchema = z.object({
  /** Проверять обновления при запуске и раз в несколько часов */
  autoCheck: z.boolean(),
  /** Скачивать найденное обновление сразу, без подтверждения */
  autoDownload: z.boolean(),
  /** Получать альфа- и бета-версии. На альфа-версии приложения они приходят всегда */
  prerelease: z.boolean(),
});

export const DeveloperSettingsSchema = z.object({
  enabled: z.boolean(),
});

export const AppSettingsSchema = z.object({
  common: CommonSettingsSchema,
  statusRefresh: StatusRefreshSettingsSchema,
  appearance: AppearanceSettingsSchema,
  startup: StartupSettingsSchema,
  updates: UpdateSettingsSchema,
  developer: DeveloperSettingsSchema,
});

export const StoreSchema = z.object({
  version: z.number(),
  settings: AppSettingsSchema,
  projects: z.array(ProjectSchema),
  folders: z.array(FolderSchema),
  scripts: z.array(ScriptSchema).optional(),
  scriptChains: z.array(ScriptChainSchema).optional(),
});

export type Project = z.infer<typeof ProjectSchema>;

export type Folder = z.infer<typeof FolderSchema>;

export type AppSettings = z.infer<typeof AppSettingsSchema>;

export type StatusRefreshSettings = z.infer<typeof StatusRefreshSettingsSchema>;

export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export type StoreType = z.infer<typeof StoreSchema>;

export type PathAliasSchemaType = z.infer<typeof PathAliasSchema>;

export const DEFAULT_SETTINGS: AppSettings = {
  common: {
    pathAliases: [],
    defaultIDE: "vscode",
    defaultConsole: "powershell",
    taskTrackerUrl: "",
    globalHotkey: "CommandOrControl+Shift+Space",
    minimizeToTray: true,
  },
  statusRefresh: {
    onFocus: true,
    background: false,
    intervalMinutes: 5,
  },
  appearance: {
    theme: "system",
    alwaysOnTop: false,
    language: "system",
  },
  startup: {
    openAtLogin: false,
    startHidden: true,
  },
  updates: {
    autoCheck: true,
    autoDownload: true,
    prerelease: false,
  },
  developer: {
    enabled: false,
  },
};

/** Сохранённые настройки поверх значений по умолчанию: новые поля появляются без миграций */
export const withDefaultSettings = (
  settings: Partial<AppSettings> | undefined,
): AppSettings => ({
  common: { ...DEFAULT_SETTINGS.common, ...settings?.common },
  statusRefresh: {
    ...DEFAULT_SETTINGS.statusRefresh,
    ...settings?.statusRefresh,
  },
  appearance: { ...DEFAULT_SETTINGS.appearance, ...settings?.appearance },
  startup: { ...DEFAULT_SETTINGS.startup, ...settings?.startup },
  updates: { ...DEFAULT_SETTINGS.updates, ...settings?.updates },
  developer: { ...DEFAULT_SETTINGS.developer, ...settings?.developer },
});
