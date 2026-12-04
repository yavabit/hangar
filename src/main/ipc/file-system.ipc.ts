import { app, dialog } from "electron";
import { trustedIpcMain as ipcMain } from "./trustedIpc";
import { nativeText } from "../i18n/native";

export function registerFileSystemIpc(): void {
  ipcMain.handle("dialog:selectFolder", async (_, defaultPath?: string) => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory"],
      title: nativeText("selectFolder"),
      buttonLabel: nativeText("select"),
      defaultPath: defaultPath || app.getPath("documents"),
    });

    return result.canceled ? null : result.filePaths[0];
  });
}
