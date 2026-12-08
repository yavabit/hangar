import { ipcMain } from "electron";
import { validateSender } from "./validateSender";
import { translateErrorMessage } from "../i18n/errors";

const paletteChannels = new Set([
  "app:get",
  "app:language",
  "app:hidePalette",
  "app:openInMain",
  "projects:openFolder",
  "projects:openInIde",
  "projects:openTerminal",
  "projects:suggestions",
  "git:branches",
  "git:switchBranch",
  "git:sync",
  "scripts:getAll",
  "scripts:run",
]);

export const trustedIpcMain: Pick<typeof ipcMain, "handle"> = {
  handle(channel, listener) {
    ipcMain.handle(channel, async (event, ...args) => {
      try {
        validateSender(event, paletteChannels.has(channel));
        return await listener(event, ...args);
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        const translated = translateErrorMessage(error.message);
        if (translated === error.message) throw error;
        throw new Error(translated, { cause: error });
      }
    });
  },
};
