import {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  nativeTheme,
  session,
} from "electron";
import { electronApp, optimizer } from "@electron-toolkit/utils";
import { registerSettingsIpc } from "./ipc/settings.ipc";
import { registerProjectsIpc } from "./ipc/projects.ipc";
import { registerFileSystemIpc } from "./ipc/file-system.ipc";
import { registerAppIpc } from "./ipc/app.ipc";
import { registerFoldersIpc } from "./ipc/folders.ipc";
import { registerGitIpc } from "./ipc/git.ipc";
import { registerDevIpc } from "./ipc/dev.ipc";
import { registerUpdateIpc } from "./ipc/update.ipc";
import { registerScriptsIpc } from "./ipc/scripts.ipc";
import { nativeText } from "./i18n/native";
import { resolveLanguage } from "../shared/utils/language";
import {
  acknowledgeFocusedChains,
  publishChainStatuses,
  registerChainsIpc,
} from "./ipc/chains.ipc";
import { finishPendingDeletions } from "./services/undo.service";
import { store, validateStore } from "./storage/store";
import { SettingsStorage } from "./storage/settings.storage";
import { StatusService } from "./services/status.service";
import { ActivityService } from "./services/projectActivity.service";
import { UpdateService } from "./services/update.service";
import { applyAutostart, wasOpenedAtLogin } from "./autostart";
import { applyGlobalHotkey } from "./hotkey";
import {
  createTray,
  notifyAboutUpdate,
  rebuildTrayMenu,
  showTrayHintOnce,
} from "./tray";
import {
  createMainWindow,
  getMainWindow,
  sendToRenderer,
  setQuitting,
  showMainWindow,
} from "./window";
import { createPaletteWindow } from "./palette";

const PROJECTS_EVENT_DEBOUNCE_MS = 100;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", showMainWindow);

  app.whenReady().then(() => {
    // Set app user model id for windows
    electronApp.setAppUserModelId("com.yavabit.hangar");
    session.defaultSession.setPermissionRequestHandler(
      (_webContents, _permission, callback) => callback(false),
    );

    const validation = validateStore();
    nativeTheme.themeSource = SettingsStorage.get().appearance.theme;

    registerAppIpc();
    registerSettingsIpc();
    registerFoldersIpc();
    registerProjectsIpc();
    registerFileSystemIpc();
    registerGitIpc();
    registerDevIpc();
    registerUpdateIpc();
    registerScriptsIpc();
    registerChainsIpc();

    let systemLanguage = resolveLanguage(
      "system",
      app.getPreferredSystemLanguages(),
    );
    app.on("browser-window-focus", () => {
      const next = resolveLanguage("system", app.getPreferredSystemLanguages());
      if (next === systemLanguage) return;
      systemLanguage = next;
      sendToRenderer("app:system-language", next);
      rebuildTrayMenu();
      publishChainStatuses();
    });

    app.on("browser-window-created", (_, window) => {
      optimizer.watchWindowShortcuts(window);
    });

    const settings = SettingsStorage.get();
    const mainWindow = createMainWindow({
      onHiddenToTray: showTrayHintOnce,
      startHidden: settings.startup.startHidden && wasOpenedAtLogin(),
    });
    createPaletteWindow();

    if (!validation.ok) {
      void dialog.showMessageBox(mainWindow, {
        type: "warning",
        title: "Hangar",
        message: nativeText("invalidData"),
        detail: `${validation.message}\n\n${nativeText("backupSaved")}: ${validation.backupPath ?? "-"}`,
      });
    }

    createTray();
    applyGlobalHotkey(settings.common.globalHotkey);
    // Путь к приложению мог измениться: AppImage после обновления, переустановка в другую папку
    try {
      applyAutostart(settings.startup);
    } catch (error) {
      console.error("Автозапуск не обновлён", error);
    }

    UpdateService.onStatus((status) => {
      sendToRenderer("update:status", status);
      rebuildTrayMenu();
      notifyAboutUpdate(status);
    });
    UpdateService.init();

    let projectsTimer: NodeJS.Timeout | undefined;
    store.onDidChange("projects", () => {
      clearTimeout(projectsTimer);
      projectsTimer = setTimeout(
        () => sendToRenderer("projects:changed", store.get("projects")),
        PROJECTS_EVENT_DEBOUNCE_MS,
      );
    });
    store.onDidChange("folders", () =>
      sendToRenderer("folders:changed", store.get("folders")),
    );
    store.onDidChange("scripts", () =>
      sendToRenderer("scripts:changed", store.get("scripts") ?? []),
    );
    StatusService.onUpdate((health) =>
      sendToRenderer("projects:health", health),
    );
    ActivityService.onUpdate((activity) =>
      sendToRenderer("projects:activity", activity),
    );
    ActivityService.start(() => !!getMainWindow()?.isFocused());
    StatusService.onChecked((checkedAt) =>
      sendToRenderer("projects:checkedAt", checkedAt),
    );

    mainWindow.webContents.once(
      "did-finish-load",
      () => void StatusService.refresh("force"),
    );
    mainWindow.on("focus", () => {
      acknowledgeFocusedChains();
      void StatusService.onWindowFocus();
      void StatusService.refreshGitOnFocus();
      void ActivityService.refresh();
    });
    StatusService.applySchedule(() => !!getMainWindow()?.isVisible());

    app.on("activate", function () {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow({ onHiddenToTray: showTrayHintOnce });
      } else {
        showMainWindow();
      }
    });
  });

  let pendingQuit = false;
  app.on("before-quit", (event) => {
    if (pendingQuit) return;
    event.preventDefault();
    pendingQuit = true;
    setQuitting();
    void finishPendingDeletions().finally(() => app.quit());
  });

  app.on("will-quit", () => {
    globalShortcut.unregisterAll();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
