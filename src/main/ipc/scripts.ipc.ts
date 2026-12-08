import { app, clipboard, dialog, shell } from "electron";
import { trustedIpcMain as ipcMain } from "./trustedIpc";
import { constants, promises as fs } from "fs";
import { createHash } from "crypto";
import { dirname, extname, isAbsolute, join } from "path";
import { ScriptSchema, type Script } from "../../shared/schemas/store.schema";
import { resolveAliasPath } from "../../shared/utils/pathAliases";
import { SettingsStorage } from "../storage/settings.storage";
import { store } from "../storage/store";
import { ProjectService } from "../services/projects.service";
import { validateSender } from "./validateSender";
import { sendToRenderer } from "../window";
import {
  loadScriptCatalog,
  loadCatalogScript,
  getInspectedCatalogEntry,
} from "../services/scriptCatalog.service";
import { scriptContentFingerprint } from "../services/scriptFingerprint";
import { registerUndo, snapshot } from "../services/undo.service";
import { CatalogEntrySchema } from "../../shared/schemas/scriptCatalog.schema";
import { nativeText } from "../i18n/native";

const runningScripts = new Map<string, number>();
const publishRunning = (): void =>
  sendToRenderer("scripts:running", [...runningScripts.keys()]);
const updateRunning = (id: string, delta: number): void => {
  const count = (runningScripts.get(id) ?? 0) + delta;
  if (count > 0) runningScripts.set(id, count);
  else runningScripts.delete(id);
  publishRunning();
};

async function runTracked(
  id: string,
  cwd: string,
  consoleName: string,
  command: string,
  closeAfter: boolean,
): Promise<void> {
  const directory = await fs.mkdtemp(
    join(app.getPath("temp"), "hangar-script-"),
  );
  const marker = join(directory, "finished");
  const started = join(directory, "started");
  const psMarker = marker.replace(/'/g, "''");
  const shellPath = (path: string): string =>
    (process.platform === "win32" ? path.replace(/\\/g, "/") : path).replace(
      /'/g,
      "'\\''",
    );
  const bashMarker = shellPath(marker);
  const bashStarted = shellPath(started);
  const wrapped =
    process.platform !== "win32"
      ? `hangar_finish() { printf done > '${bashMarker}'; }; trap hangar_finish EXIT; printf '%s' "$$" > '${bashStarted}';\n${command}\nhangar_finish; trap - EXIT`
      : consoleName === "powershell"
        ? `try { ${command} } finally { [IO.File]::WriteAllText('${psMarker}', 'done') }`
        : consoleName === "cmd"
          ? `${command}\r\n>"${marker}" echo done`
          : `${command}\nprintf done > '${bashMarker}'`;
  updateRunning(id, 1);
  let pid: number | undefined;
  try {
    pid = await ProjectService.openTerminalWithCommand(
      cwd,
      consoleName,
      wrapped,
      closeAfter,
    );
  } catch (error) {
    updateRunning(id, -1);
    await fs.rmdir(directory).catch(() => undefined);
    throw error;
  }
  let checking = false;
  let stopped = false;
  const deadline = Date.now() + 30000;
  const timer = setInterval(() => {
    if (checking || stopped) return;
    checking = true;
    void (async () => {
      try {
        const finished = await fs.stat(marker).then(
          () => true,
          () => false,
        );
        if (!pid && process.platform !== "win32") {
          const value = await fs.readFile(started, "utf8").catch(() => "");
          if (/^[1-9]\d*$/.test(value)) pid = Number(value);
        }
        let closed = false;
        if (pid) {
          try {
            process.kill(pid, 0);
          } catch (error) {
            closed = (error as NodeJS.ErrnoException).code === "ESRCH";
          }
        }
        if (!finished && !closed && (pid || Date.now() < deadline)) return;
        stopped = true;
        clearInterval(timer);
        updateRunning(id, -1);
        await fs.unlink(marker).catch(() => undefined);
        await fs.unlink(started).catch(() => undefined);
        await fs.rmdir(directory).catch(() => undefined);
      } finally {
        checking = false;
      }
    })();
  }, 1000);
  timer.unref();
}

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
  ipcMain.handle(
    "scripts:prepareCatalog",
    async (event, id: string, revision: string, metadata: unknown) => {
      validateSender(event);
      const script = findScript(id);
      const source = await readScript(resolvePath(script.path));
      if (source.revision !== revision)
        throw new Error(
          "Файл изменился после просмотра. Откройте подготовку заново и проверьте содержимое.",
        );
      const type = extname(script.path).slice(1).toLowerCase();
      const data = Buffer.from(
        source.content.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"),
        "utf8",
      );
      if (!data.length || data.length > maxScriptSize)
        throw new Error("Файл пуст или превышает 1 МБ");
      const candidate = metadata as Record<string, unknown>;
      const rawId = typeof candidate?.id === "string" ? candidate.id : "";
      const directory = type === "sh" ? "unix" : "windows";
      const entry = CatalogEntrySchema.parse({
        ...candidate,
        type,
        path: `scripts/${directory}/${rawId}.${type}`,
        sha256: hash(data),
      });
      const choice = await dialog.showOpenDialog({
        title: nativeText("proposalFolder"),
        properties: ["openDirectory", "createDirectory"],
      });
      if (choice.canceled || !choice.filePaths[0]) return null;
      const target = join(choice.filePaths[0], `hangar-catalog-${entry.id}`);
      await fs.mkdir(target);
      await fs.mkdir(join(target, "scripts", directory), { recursive: true });
      await fs.writeFile(join(target, ...entry.path.split("/")), data, {
        flag: "wx",
      });
      await fs.writeFile(
        join(target, "entry.json"),
        JSON.stringify(entry, null, 2) + "\n",
        { flag: "wx" },
      );
      return target;
    },
  );
  ipcMain.handle("scripts:catalog", (event) => {
    validateSender(event);
    return loadScriptCatalog();
  });
  ipcMain.handle("scripts:catalogContent", (event, id: string) => {
    validateSender(event);
    return loadCatalogScript(id);
  });
  ipcMain.handle("scripts:getAll", (event) => {
    validateSender(event, true);
    return getScripts();
  });
  ipcMain.handle("scripts:catalogStatus", async (event) => {
    validateSender(event);
    const items = getScripts().filter((script) => script.catalogId);
    const result: Record<
      string,
      "match" | "modified" | "unavailable" | "unknown"
    > = {};
    let next = 0;
    await Promise.all(
      Array.from({ length: Math.min(items.length, 4) }, async () => {
        while (next < items.length) {
          const script = items[next++];
          if (!script.catalogContentSha256 || !script.catalogSourceSha256) {
            result[script.id] = "unknown";
            continue;
          }
          try {
            const file = await readScript(resolvePath(script.path));
            result[script.id] =
              scriptContentFingerprint(file.content) ===
              script.catalogContentSha256
                ? "match"
                : "modified";
          } catch {
            result[script.id] = "unavailable";
          }
        }
      }),
    );
    return result;
  });
  ipcMain.handle("scripts:getRunning", (event) => {
    validateSender(event);
    return [...runningScripts.keys()];
  });
  ipcMain.handle("scripts:selectFile", async (event) => {
    validateSender(event);
    const result = await dialog.showOpenDialog({
      title: nativeText("selectScript"),
      defaultPath: app.getPath("documents"),
      properties: ["openFile"],
      filters: [
        {
          name: nativeText("scripts"),
          extensions: ["bat", "cmd", "ps1", "sh"],
        },
      ],
    });
    return result.canceled ? null : result.filePaths[0];
  });
  ipcMain.handle("scripts:selectNewFile", async (event, type: unknown) => {
    validateSender(event);
    if (typeof type !== "string" || !["bat", "cmd", "ps1", "sh"].includes(type))
      throw new Error("Неподдерживаемый тип скрипта");
    const result = await dialog.showSaveDialog({
      title: nativeText("createScript"),
      defaultPath: app.getPath("documents"),
      filters: [
        {
          name: `${nativeText("script")} ${type.toUpperCase()}`,
          extensions: [type],
        },
      ],
    });
    return result.canceled ? null : (result.filePath ?? null);
  });
  ipcMain.handle("scripts:defaultDirectory", (event) => {
    validateSender(event);
    return join(app.getPath("documents"), "Hangar", "Scripts");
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
      const useBom =
        bom ||
        (process.platform === "win32" &&
          extname(file).toLowerCase() === ".ps1");
      const data = Buffer.from((useBom ? "\ufeff" : "") + content, "utf8");
      await fs.writeFile(file, data);
      return { content, revision: hash(data), bom: useBom };
    },
  );
  ipcMain.handle(
    "scripts:createFile",
    async (event, input: unknown, content: unknown) => {
      validateSender(event);
      const script = ScriptSchema.parse(input);
      const provenance =
        script.catalogId && script.catalogSourceSha256
          ? getInspectedCatalogEntry(
              script.catalogId,
              script.catalogSourceSha256,
            )
          : undefined;
      if (script.catalogId && !provenance)
        throw new Error(
          "Снова откройте скрипт в каталоге, чтобы подтвердить исходную версию",
        );
      const file = resolvePath(script.path);
      checkFile(file);
      if (
        !isAbsolute(resolvePath(script.workingDirectory)) ||
        typeof content !== "string" ||
        Buffer.byteLength(content) > maxScriptSize
      )
        throw new Error("Недопустимые данные скрипта");
      const defaultDirectory = join(
        app.getPath("documents"),
        "Hangar",
        "Scripts",
      );
      if (dirname(file) === defaultDirectory)
        await fs.mkdir(defaultDirectory, { recursive: true });
      const useBom =
        process.platform === "win32" && extname(file).toLowerCase() === ".ps1";
      await fs.writeFile(file, (useBom ? "\ufeff" : "") + content, {
        encoding: "utf8",
        flag: "wx",
      });
      return persist([
        ...getScripts(),
        {
          ...script,
          catalogSourceSha256: provenance?.sourceSha256,
          catalogContentSha256: provenance?.contentSha256,
        },
      ]);
    },
  );
  ipcMain.handle("scripts:save", async (event, input: unknown) => {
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
    const current = getScripts().find((item) => item.id === script.id);
    const file = resolvePath(script.path);
    const source = current && resolvePath(current.path);
    const samePath = (a: string, b: string): boolean =>
      process.platform === "win32"
        ? a.toLowerCase() === b.toLowerCase()
        : a === b;
    let moved = false;
    if (source && !samePath(source, file)) {
      if (runningScripts.has(script.id))
        throw new Error("Остановите скрипт перед перемещением");
      if (
        getScripts().some(
          (item) =>
            item.id !== script.id && samePath(resolvePath(item.path), file),
        )
      )
        throw new Error("Этот файл используется другой записью скрипта");
      if (
        getScripts().some(
          (item) =>
            item.id !== script.id && samePath(resolvePath(item.path), source),
        )
      )
        throw new Error("Этот файл используется другой записью скрипта");
      const sourceStat = await fs
        .stat(source)
        .catch((error: NodeJS.ErrnoException) => {
          if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
          throw error;
        });
      if (!sourceStat) {
        const destination = await fs.stat(file).catch(() => null);
        if (!destination?.isFile()) throw new Error("Файл скрипта не найден");
      } else {
        if (!sourceStat.isFile()) throw new Error("Файл скрипта не найден");
        try {
          await fs.copyFile(source, file, constants.COPYFILE_EXCL);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "EEXIST")
            throw new Error("Файл по новому пути уже существует", {
              cause: error,
            });
          throw error;
        }
        try {
          const latest = await fs.stat(source);
          if (
            latest.ino !== sourceStat.ino ||
            latest.size !== sourceStat.size ||
            latest.mtimeMs !== sourceStat.mtimeMs
          )
            throw new Error(
              "Файл изменился во время перемещения; попробуйте снова",
            );
          await fs.unlink(source);
          moved = true;
        } catch (error) {
          await fs.unlink(file).catch(() => undefined);
          throw error;
        }
      }
    } else {
      const stat = await fs.stat(file).catch(() => null);
      if (!stat?.isFile()) throw new Error("Файл скрипта не найден");
    }
    try {
      return persist([
        ...getScripts().filter((item) => item.id !== script.id),
        {
          ...script,
          lastRunAt: current?.lastRunAt,
          catalogId: current?.catalogId ?? script.catalogId,
          catalogSourceSha256: current?.catalogSourceSha256,
          catalogContentSha256: current?.catalogContentSha256,
        },
      ]);
    } catch (error) {
      if (moved && source) {
        await fs.copyFile(file, source, constants.COPYFILE_EXCL);
        await fs.unlink(file);
      }
      throw error;
    }
  });
  ipcMain.handle(
    "scripts:remove",
    async (event, id: string, trashFile = false) => {
      validateSender(event);
      const before = snapshot();
      const script = findScript(id);
      let commit: (() => Promise<void>) | undefined;
      if (trashFile === true) {
        const file = resolvePath(script.path);
        checkFile(file);
        if (
          getScripts().some(
            (script) =>
              script.id !== id &&
              resolvePath(script.path).toLowerCase() === file.toLowerCase(),
          )
        )
          throw new Error("Этот файл используется другой записью скрипта");
        const original = await fs.lstat(file);
        commit = async () => {
          try {
            const current = await fs.lstat(file);
            if (
              current.ino !== original.ino ||
              current.size !== original.size ||
              current.mtimeMs !== original.mtimeMs
            )
              throw new Error(
                "Файл изменился после удаления записи; он оставлен на диске",
              );
            await shell.trashItem(file);
          } catch (error) {
            if (!getScripts().some((item) => item.id === id))
              persist([...getScripts(), script]);
            throw error;
          }
        };
      }
      const scripts = persist(getScripts().filter((item) => item.id !== id));
      return { scripts, undoToken: registerUndo(before, commit) };
    },
  );
  ipcMain.handle("scripts:openFolder", async (event, id: string) => {
    validateSender(event);
    const file = resolvePath(findScript(id).path);
    const error = await shell.openPath(dirname(file));
    if (error) throw new Error(error);
  });
  ipcMain.handle("scripts:copyContent", async (event, id: string) => {
    validateSender(event);
    const script = findScript(id);
    const file = await readScript(resolvePath(script.path));
    clipboard.writeText(file.content);
  });
  ipcMain.handle("scripts:run", async (event, id: string) => {
    validateSender(event, true);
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
    const parameters = script.parameters ?? [];
    let command: string;
    let consoleName: string;
    if (process.platform === "win32" && [".bat", ".cmd"].includes(extension)) {
      if (/[%!"\r\n]/.test(file))
        throw new Error(
          "Путь скрипта содержит неподдерживаемые для CMD символы",
        );
      if (parameters.some(({ value }) => /[%!"\r\n]/.test(value)))
        throw new Error(
          "Параметры CMD не поддерживают символы %, !, кавычки и переносы строк",
        );
      command = `call "${file}"${parameters.map(({ value }) => ` "${value}"`).join("")}`;
      consoleName = "cmd";
    } else if (process.platform === "win32" && extension === ".ps1") {
      command = `& '${file.replace(/'/g, "''")}'${parameters.map(({ name, value }) => ` -${name} '${value.replace(/'/g, "''")}'`).join("")}`;
      consoleName = "powershell";
    } else if (extension === ".sh") {
      const shellPath =
        process.platform === "win32" ? file.replace(/\\/g, "/") : file;
      command = `bash '${shellPath.replace(/'/g, "'\\''")}'${parameters.map(({ value }) => ` '${value.replace(/'/g, "'\\''")}'`).join("")}`;
      consoleName = "bash";
    } else {
      throw new Error("Этот тип скрипта не поддерживается на текущей системе");
    }
    await runTracked(
      id,
      cwd,
      consoleName,
      command,
      script.closeAfterRun === true,
    );
    persist(
      getScripts().map((item) =>
        item.id === id
          ? { ...item, lastRunAt: new Date().toISOString() }
          : item,
      ),
    );
  });
}
