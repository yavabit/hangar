import { app, dialog, shell } from "electron";
import { trustedIpcMain as ipcMain } from "./trustedIpc";
import { promises as fs } from "fs";
import { createHash } from "crypto";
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

const maxScriptSize = 1024 * 1024;
const hash = (data: Buffer): string =>
  createHash("sha256").update(data).digest("hex");
const checkFile = (file: string): void => {
  if (
    !isAbsolute(file) ||
    ![".bat", ".cmd", ".ps1", ".sh"].includes(extname(file).toLowerCase())
  )
    throw new Error("Недопустимый путь или тип файла скрипта");
};
const readScript = async (
  file: string,
): Promise<{ content: string; revision: string; bom: boolean }> => {
  checkFile(file);
  const stat = await fs.stat(file);
  if (!stat.isFile() || stat.size > maxScriptSize)
    throw new Error("Файл должен быть меньше 1 МБ");
  const data = await fs.readFile(file);
  if (data.length > maxScriptSize)
    throw new Error("Файл должен быть меньше 1 МБ");
  try {
    const bom = data.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]));
    const content = new TextDecoder("utf-8", { fatal: true }).decode(data);
    if (content.includes("\0")) throw new Error();
    return { content, revision: hash(data), bom };
  } catch {
    throw new Error("Редактор поддерживает только текстовые файлы в UTF-8");
  }
};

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
  ipcMain.handle("scripts:selectNewFile", async (event) => {
    validateSender(event);
    const result = await dialog.showSaveDialog({
      title: "Создать скрипт",
      defaultPath: app.getPath("documents"),
      filters:
        process.platform === "win32"
          ? [{ name: "Скрипты Windows", extensions: ["bat", "cmd", "ps1"] }]
          : [{ name: "Shell-скрипты", extensions: ["sh"] }],
    });
    return result.canceled ? null : (result.filePath ?? null);
  });
  ipcMain.handle("scripts:readContent", async (event, id: string) => {
    validateSender(event);
    return readScript(resolvePath(findScript(id).path));
  });
  ipcMain.handle(
    "scripts:writeContent",
    async (
      event,
      id: string,
      content: unknown,
      revision: unknown,
      bom: unknown,
    ) => {
      validateSender(event);
      if (
        typeof content !== "string" ||
        typeof revision !== "string" ||
        typeof bom !== "boolean" ||
        Buffer.byteLength(content) > maxScriptSize
      )
        throw new Error("Недопустимое содержимое скрипта");
      const file = resolvePath(findScript(id).path);
      const current = await readScript(file);
      if (current.revision !== revision)
        throw new Error(
          "Файл изменился вне Hangar. Откройте редактор заново, чтобы не перезаписать изменения.",
        );
      const data = Buffer.from((bom ? "\ufeff" : "") + content, "utf8");
      await fs.writeFile(file, data);
      return { content, revision: hash(data), bom };
    },
  );
  ipcMain.handle(
    "scripts:createFile",
    async (event, input: unknown, content: unknown) => {
      validateSender(event);
      const script = ScriptSchema.parse(input);
      const file = resolvePath(script.path);
      checkFile(file);
      if (
        !isAbsolute(resolvePath(script.workingDirectory)) ||
        typeof content !== "string" ||
        Buffer.byteLength(content) > maxScriptSize
      )
        throw new Error("Недопустимые данные скрипта");
      await fs.writeFile(file, content, { encoding: "utf8", flag: "wx" });
      return persist([...getScripts(), script]);
    },
  );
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
