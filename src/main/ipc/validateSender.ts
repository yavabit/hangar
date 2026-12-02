import type { IpcMainInvokeEvent } from "electron";
import { getMainWindow } from "../window";
import { getPaletteWindow } from "../palette";

export const validateSender = (
  event: IpcMainInvokeEvent,
  allowPalette = false,
): void => {
  const sender = event.sender;
  const validWindow =
    sender === getMainWindow()?.webContents ||
    (allowPalette && sender === getPaletteWindow()?.webContents);
  if (!validWindow || event.senderFrame !== sender.mainFrame) {
    throw new Error("Недопустимый источник запроса");
  }
};
