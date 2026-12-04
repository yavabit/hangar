import { ipcMain } from "electron";
import { validateSender } from "./validateSender";

const paletteChannels = new Set([
  "app:get",
  "app:hidePalette",
  "app:openInMain",
  "projects:openFolder",
  "projects:openInIde",
  "projects:openTerminal",
  "projects:suggestions",
  "git:branches",
  "git:switchBranch",
]);

export const trustedIpcMain: Pick<typeof ipcMain, "handle"> = {
  handle(channel, listener) {
    ipcMain.handle(channel, (event, ...args) => {
      validateSender(event, paletteChannels.has(channel));
      return listener(event, ...args);
    });
  },
};
