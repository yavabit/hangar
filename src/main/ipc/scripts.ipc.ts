import { app, dialog, shell } from "electron";
import { trustedIpcMain as ipcMain } from "./trustedIpc";
import { promises as fs } from "fs";
import { dirname, extname, isAbsolute } from "path";
import { ScriptSchema, type Script } from "../../shared/schemas/store.schema";
import { resolveAliasPath } from "../../shared/utils/pathAliases";
import { SettingsStorage } from "../storage/settings.storage";
import { store } from "../storage/store";
import { ProjectService } from "../services/projects.service";
import { validateSender } from "./validateSender";

const getScripts = (): Script[] => store.get("scripts") ?? [];

const persist = (scripts: Script[]): Script[] => {
  store.set("scripts", scripts);
  return scripts;
};

const findScript = (id: string): Script => {
  const script = getScripts().find((item) => item.id === id);
  if (!script) throw new Error("Скрипт не найден");
  return script;
};

const resolvePath = (path: string): string =>
  resolveAliasPath(path, SettingsStorage.getAliases());

export function registerScriptsIpc(): void {
  ipcMain.handle("scripts:getAll", (event) => {
    validateSender(event);
    return getScripts();
  });
  ipcMain.handle("scripts:selectFile", async (event) => {
    validateSender(event);
    const result = await dialog.showOpenDialog({
      title: "Выберите файл скрипта",
      defaultPath: app.getPath("documents"),
      properties: ["openFile"],
      filters: [{ name: "Скрипты", extensions: ["bat", "cmd", "ps1", "sh"] }],
    });
    return result.canceled ? null : result.filePaths[0];
  });
  ipcMain.handle("scripts:save", (event, input: unknown) => {
    validateSender(event);
    const script = ScriptSchema.parse(input);
    if (
      !isAbsolute(resolvePath(script.path)) ||
      !isAbsolute(resolvePath(script.workingDirectory))
    ) {
      throw new Error("Укажите абсолютные пути к файлу и рабочей папке");
    }
    const extension = extname(script.path).toLowerCase();
    if (![".bat", ".cmd", ".ps1", ".sh"].includes(extension))
      throw new Error("Неподдерживаемый тип скрипта");
    return persist([
      ...getScripts().filter((item) => item.id !== script.id),
      script,
    ]);
  });
  ipcMain.handle("scripts:remove", (event, id: string) => {
    validateSender(event);
    return persist(getScripts().filter((item) => item.id !== id));
  });
  ipcMain.handle("scripts:openFolder", async (event, id: string) => {
    validateSender(event);
    const file = resolvePath(findScript(id).path);
    const error = await shell.openPath(dirname(file));
    if (error) throw new Error(error);
  });
  ipcMain.handle("scripts:run", async (event, id: string) => {
    validateSender(event);
    const script = findScript(id);
    const file = resolvePath(script.path);
    const cwd = resolvePath(script.workingDirectory);
    if (!isAbsolute(file) || !isAbsolute(cwd))
      throw new Error("Путь к скрипту или рабочей папке недействителен");
    if (!(await fs.stat(file).catch(() => null))?.isFile())
      throw new Error("Файл скрипта не найден");
    if (!(await fs.stat(cwd).catch(() => null))?.isDirectory())
      throw new Error("Рабочая папка не найдена");
    const extension = extname(file).toLowerCase();
    let command: string;
    let consoleName: string;
    if (process.platform === "win32" && [".bat", ".cmd"].includes(extension)) {
      if (/[%!"\r\n]/.test(file))
        throw new Error(
          "Путь скрипта содержит неподдерживаемые для CMD символы",
        );
      command = `call "${file}"`;
      consoleName = "cmd";
    } else if (process.platform === "win32" && extension === ".ps1") {
      command = `& '${file.replace(/'/g, "''")}'`;
      consoleName = "powershell";
    } else if (process.platform !== "win32" && extension === ".sh") {
      command = `/bin/bash '${file.replace(/'/g, "'\\''")}'`;
      consoleName = "bash";
    } else {
      throw new Error("Этот тип скрипта не поддерживается на текущей системе");
    }
    await ProjectService.openTerminalWithCommand(cwd, consoleName, command);
  });
}
