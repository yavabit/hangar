import { app, Menu, nativeImage, Notification, Tray } from "electron";
import type { MenuItemConstructorOptions } from "electron";
import Store from "electron-store";
import icon from "../../resources/icon.png?asset";
import type { Project } from "../shared/schemas/store.schema";
import type { UpdateStatus } from "../shared/api/api.types";
import { store } from "./storage/store";
import { ProjectsStorage } from "./storage/projects.storage";
import { ProjectService } from "./services/projects.service";
import { StatusService } from "./services/status.service";
import { UpdateService } from "./services/update.service";
import { SettingsStorage } from "./storage/settings.storage";
import { getRegisteredHotkey } from "./hotkey";
import {
  getMainWindow,
  sendToMainWindow,
  setQuitting,
  showMainWindow,
} from "./window";
import { showPalette } from "./palette";
import { resolveLanguage } from "../shared/utils/language";

const trayMessages = {
  ru: {
    open: "Открыть Hangar",
    search: "Найти проект…",
    favorites: "Избранное",
    empty: "Пусто",
    recent: "Недавние",
    quit: "Выход",
    update: "Обновить до",
    restart: "и перезапустить",
    failed: "Не удалось открыть",
    ready: "готов к установке",
    newVersion: "Вышла версия",
    download: "Скачать её можно в настройках",
    installHint:
      "Перезапустите приложение из меню трея или настроек. Иначе обновление установится при выходе",
    trayTitle: "Hangar работает в трее",
    trayHint: "Откройте его значком в трее",
    trayShortcut: "или сочетанием",
  },
  en: {
    open: "Open Hangar",
    search: "Find a project…",
    favorites: "Favorites",
    empty: "Empty",
    recent: "Recent",
    quit: "Quit",
    update: "Update to",
    restart: "and restart",
    failed: "Could not open",
    ready: "is ready to install",
    newVersion: "New version",
    download: "Download it in settings",
    installHint:
      "Restart from the tray menu or settings. Otherwise the update will be installed on exit",
    trayTitle: "Hangar is running in the tray",
    trayHint: "Open it from the tray icon",
    trayShortcut: "or use",
  },
} as const;
const messages = ():
  (typeof trayMessages)["ru"] | (typeof trayMessages)["en"] =>
  trayMessages[
    resolveLanguage(
      SettingsStorage.get().appearance.language,
      app.getPreferredSystemLanguages(),
    )
  ];

const MAX_FAVORITES = 10;
const MAX_RECENT = 5;

//@ts-ignore def export
const StoreClass = (Store.default ?? Store) as typeof Store;

/** Служебные флаги интерфейса, которые не относятся к данным пользователя */
const uiState = new StoreClass<{ trayHintShown: boolean }>({
  name: "ui-state",
  defaults: { trayHintShown: false },
});

let tray: Tray | null = null;
/** Версия и состояние, о которых уже напомнили: уведомление не повторяется при каждой проверке */
let notifiedUpdate: string | null = null;

export const resetTrayState = (): void => uiState.clear();

const openProject = async (project: Project): Promise<void> => {
  try {
    await ProjectService.openProjectInIde(project.id);
    void StatusService.refreshProject(project.id);
  } catch (error) {
    new Notification({
      title: `${messages().failed} «${project.name}»`,
      body: error instanceof Error ? error.message : String(error),
    }).show();
  }
};

const projectItem = (project: Project): MenuItemConstructorOptions => ({
  label: project.name,
  click: () => void openProject(project),
});

const buildMenu = (): Menu => {
  const text = messages();
  const projects = ProjectsStorage.getAll();

  const favorites = projects
    .filter((p) => p.isFavorite)
    .sort((a, b) => a.name.localeCompare(b.name, "ru"))
    .slice(0, MAX_FAVORITES);

  const recent = projects
    .filter((p) => p.lastOpenedAt && !p.isFavorite)
    .sort((a, b) => (b.lastOpenedAt ?? "").localeCompare(a.lastOpenedAt ?? ""))
    .slice(0, MAX_RECENT);

  const hotkey = getRegisteredHotkey();

  const template: MenuItemConstructorOptions[] = [
    { label: text.open, click: showMainWindow },
    {
      label: text.search,
      click: showPalette,
      ...(hotkey ? { accelerator: hotkey, registerAccelerator: false } : {}),
    },
    { type: "separator" },
    { label: text.favorites, enabled: false },
    ...(favorites.length
      ? favorites.map(projectItem)
      : [{ label: text.empty, enabled: false }]),
  ];

  const update = UpdateService.getStatus();
  if (update.state === "ready") {
    template.push(
      { type: "separator" },
      {
        label: `${text.update} ${update.version} ${text.restart}`,
        click: () => UpdateService.install(),
      },
    );
  }

  if (recent.length) {
    template.push(
      { type: "separator" },
      { label: text.recent, enabled: false },
      ...recent.map(projectItem),
    );
  }

  template.push(
    { type: "separator" },
    {
      label: text.quit,
      click: () => {
        setQuitting();
        app.quit();
      },
    },
  );

  return Menu.buildFromTemplate(template);
};

export const rebuildTrayMenu = (): void => {
  tray?.setContextMenu(buildMenu());
};

export function createTray(): void {
  const source = nativeImage.createFromPath(icon);
  const { width, height } = source.getSize();
  const inset = Math.round(Math.min(width, height) * 0.04);
  const image = source
    .crop({
      x: inset,
      y: inset,
      width: width - 2 * inset,
      height: height - 2 * inset,
    })
    .resize({ width: 32, height: 32, quality: "best" });

  tray = new Tray(image);
  tray.setToolTip("Hangar");
  tray.on("click", showMainWindow);

  rebuildTrayMenu();
  store.onDidChange("projects", rebuildTrayMenu);
  store.onDidChange("settings", rebuildTrayMenu);
}

const openSettings = (): void => {
  showMainWindow();
  sendToMainWindow("app:navigate", "/settings");
};

/**
 * Системное уведомление о новой версии, когда окно Hangar не в фокусе: приложение может неделями жить в трее.
 * Если окно открыто, о версии сообщит сам интерфейс
 */
export function notifyAboutUpdate(status: UpdateStatus): void {
  const text = messages();
  const waitsForUser =
    status.state === "ready" ||
    (status.state === "available" &&
      !(status.canInstall && SettingsStorage.get().updates.autoDownload));

  if (!waitsForUser || !("version" in status) || getMainWindow()?.isFocused()) {
    return;
  }

  const key = `${status.state}:${status.version}`;
  if (notifiedUpdate === key) {
    return;
  }
  notifiedUpdate = key;

  const notification = new Notification(
    status.state === "ready"
      ? {
          title: `Hangar ${status.version} ${text.ready}`,
          body: text.installHint,
        }
      : {
          title: `${text.newVersion} Hangar ${status.version}`,
          body: text.download,
        },
  );
  notification.on("click", openSettings);
  notification.show();
}

/** Один раз подсказывает, что приложение не закрылось, а ушло в трей */
export function showTrayHintOnce(): void {
  if (!tray || uiState.get("trayHintShown")) {
    return;
  }

  uiState.set("trayHintShown", true);

  const hotkey = getRegisteredHotkey();
  const text = messages();
  const content = hotkey
    ? `${text.trayHint} ${text.trayShortcut} ${hotkey.replace("CommandOrControl", "Ctrl")}`
    : text.trayHint;

  if (process.platform === "win32") {
    tray.displayBalloon({
      title: text.trayTitle,
      content,
      iconType: "info",
    });
  } else {
    new Notification({ title: text.trayTitle, body: content }).show();
  }
}
