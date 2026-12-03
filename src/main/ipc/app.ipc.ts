import { app } from "electron";
import { trustedIpcMain as ipcMain } from "./trustedIpc";
import { ProjectsStorage } from "../storage/projects.storage";
import { FoldersStorage } from "../storage/folders.storage";
import { SettingsStorage } from "../storage/settings.storage";
import { StatusService } from "../services/status.service";
import { ActivityService } from "../services/projectActivity.service";
import { UpdateService } from "../services/update.service";
import { getWindowInfo, sendToMainWindow, showMainWindow } from "../window";
import { hidePalette, showPalette } from "../palette";
import type { AppState } from "../../shared/api/api.types";
import { undoDeletion } from "../services/undo.service";

export function registerAppIpc(): void {
  ipcMain.handle("app:undoDeletion", (_, token: string) => undoDeletion(token));
  ipcMain.handle("app:get", (): AppState => {
    return {
      settings: SettingsStorage.get(),
      projects: ProjectsStorage.getAll(),
      folders: FoldersStorage.getAll(),
      health: StatusService.getHealth(),
      activity: ActivityService.get(),
      checkedAt: StatusService.getCheckedAt(),
      window: getWindowInfo(),
      version: app.getVersion(),
      packaged: app.isPackaged,
      update: UpdateService.getStatus(),
    };
  });

  ipcMain.handle("app:showPalette", () => {
    showPalette();
  });

  ipcMain.handle("app:hidePalette", () => {
    hidePalette();
  });

  ipcMain.handle("app:openInMain", (_, route: string) => {
    hidePalette();
    showMainWindow();
    sendToMainWindow("app:navigate", route);
  });
}
