import { app } from "electron";
import { spawn } from "child_process";
import { promises as fs } from "fs";
import { extname, isAbsolute, join } from "path";
import {
  ScriptChainSchema,
  type Script,
} from "../../shared/schemas/store.schema";
import type { ChainStatus } from "../../shared/api/api.types";
import { resolveAliasPath } from "../../shared/utils/pathAliases";
import { SettingsStorage } from "../storage/settings.storage";
import { store } from "../storage/store";
import { getMainWindow, sendToRenderer } from "../window";
import { ProjectService } from "../services/projects.service";
import { trustedIpcMain as ipcMain } from "./trustedIpc";
import { translateErrorMessage } from "../i18n/errors";

type Run = { status: ChainStatus; stopped: boolean; pid?: number };
const runs = new Map<string, Run>();
const statuses = (): ChainStatus[] =>
  [...runs.values()].map(({ status }) => ({
    ...status,
    ...(status.message
      ? { message: translateErrorMessage(status.message) }
      : {}),
  }));
export const publishChainStatuses = (): void =>
  sendToRenderer("chains:status", statuses());
const publish = publishChainStatuses;
const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function acknowledgeFocusedChains(): void {
  let changed = false;
  for (const run of runs.values()) {
    if (run.status.state === "success" && !run.status.seenAt) {
      run.status.seenAt = Date.now();
      changed = true;
    }
  }
  if (changed) publish();
}

function stopProcess(pid: number): void {
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(pid), "/T", "/F"], {
      windowsHide: true,
    }).on("error", () => undefined);
  } else {
    spawn("pkill", ["-TERM", "-P", String(pid)]).on("error", () => undefined);
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      /* Process already exited */
    }
  }
}

async function runStep(
  script: Script,
  closeAfter: boolean,
  run: Run,
): Promise<number> {
  const resolve = (path: string): string =>
    resolveAliasPath(path, SettingsStorage.getAliases());
  const file = resolve(script.path);
  const cwd = resolve(script.workingDirectory);
  if (
    !isAbsolute(file) ||
    !isAbsolute(cwd) ||
    !(await fs.stat(file).catch(() => null))?.isFile() ||
    !(await fs.stat(cwd).catch(() => null))?.isDirectory()
  )
    throw new Error(
      `Файл или рабочая папка скрипта «${script.name}» не найдены`,
    );
  if (run.stopped) return -1;
  const extension = extname(file).toLowerCase();
  const values = script.parameters ?? [];
  let consoleName: string;
  let command: string;
  if (process.platform === "win32" && [".bat", ".cmd"].includes(extension)) {
    if ([file, ...values.map((v) => v.value)].some((v) => /[%!"\r\n]/.test(v)))
      throw new Error(
        "Путь или параметры содержат неподдерживаемые символы CMD",
      );
    consoleName = "cmd";
    command = `call "${file}"${values.map((v) => ` "${v.value}"`).join("")}`;
  } else if (process.platform === "win32" && extension === ".ps1") {
    consoleName = "powershell";
    command = `& '${file.replace(/'/g, "''")}'${values.map((v) => ` -${v.name} '${v.value.replace(/'/g, "''")}'`).join("")}`;
  } else if (extension === ".sh") {
    consoleName = "bash";
    const shellFile =
      process.platform === "win32" ? file.replace(/\\/g, "/") : file;
    const quote = (v: string): string => `'${v.replace(/'/g, "'\\''")}'`;
    command = `bash ${quote(shellFile)}${values.map((v) => ` ${quote(v.value)}`).join("")}`;
  } else throw new Error(`Тип ${extension} не поддерживается на этой системе`);

  const directory = await fs.mkdtemp(
    join(app.getPath("temp"), "hangar-chain-"),
  );
  const marker = join(directory, "result");
  const started = join(directory, "started");
  const bashQuote = (v: string): string =>
    `'${(process.platform === "win32" ? v.replace(/\\/g, "/") : v).replace(/'/g, "'\\''")}'`;
  const wrapped =
    consoleName === "cmd"
      ? `${command}\r\n>"${marker}" echo %errorlevel%`
      : consoleName === "powershell"
        ? `$global:LASTEXITCODE = 0; try { ${command}; $hangarCode = if ($?) { if ($LASTEXITCODE) { $LASTEXITCODE } else { 0 } } else { 1 } } catch { Write-Error $_; $hangarCode = 1 }; [IO.File]::WriteAllText('${marker.replace(/'/g, "''")}', [string]$hangarCode)`
        : `printf '%s' "$$" > ${bashQuote(started)}\n${command}\nhangar_code=$?\nprintf '%s' "$hangar_code" > ${bashQuote(marker)}`;
  let pid: number | undefined;
  try {
    pid = await ProjectService.openTerminalWithCommand(
      cwd,
      consoleName,
      wrapped,
      closeAfter,
    );
    run.pid = pid;
    const deadline = Date.now() + 30000;
    while (true) {
      if (!pid && consoleName === "bash") {
        const value = await fs.readFile(started, "utf8").catch(() => "");
        if (/^[1-9]\d*$/.test(value)) run.pid = pid = Number(value);
      }
      if (run.stopped) {
        if (pid) stopProcess(pid);
        return -1;
      }
      const result = await fs.readFile(marker, "utf8").catch(() => "");
      if (/^-?\d+$/.test(result.trim())) return Number(result.trim());
      if (pid) {
        try {
          process.kill(pid, 0);
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code === "ESRCH")
            throw new Error(
              `Окно скрипта «${script.name}» закрылось до завершения`,
              { cause: e },
            );
        }
      } else if (Date.now() > deadline)
        throw new Error("Не удалось отследить запуск терминала");
      await delay(300);
    }
  } finally {
    run.pid = undefined;
    await fs
      .rm(directory, { recursive: true, force: true })
      .catch(() => undefined);
  }
}

export function registerChainsIpc(): void {
  ipcMain.handle("chains:list", () => store.get("scriptChains") ?? []);
  ipcMain.handle("chains:save", (_event, input: unknown) => {
    const chain = ScriptChainSchema.parse(input);
    if (
      chain.scriptIds.some(
        (id) =>
          !(store.get("scripts") ?? []).some((script) => script.id === id),
      )
    )
      throw new Error("Один из скриптов больше не существует");
    const chains = [
      ...(store.get("scriptChains") ?? []).filter(
        (item) => item.id !== chain.id,
      ),
      chain,
    ];
    store.set("scriptChains", chains);
    return chains;
  });
  ipcMain.handle("chains:remove", (_event, id: string) => {
    if (runs.get(id)?.status.state === "running")
      throw new Error("Сначала остановите цепочку");
    const chains = (store.get("scriptChains") ?? []).filter(
      (chain) => chain.id !== id,
    );
    store.set("scriptChains", chains);
    runs.delete(id);
    return chains;
  });
  ipcMain.handle("chains:status", () => statuses());
  ipcMain.handle("chains:acknowledge", (_event, id: string) => {
    const run = runs.get(id);
    if (run?.status.state === "success" && !run.status.seenAt) {
      run.status.seenAt = Date.now();
      publish();
    }
  });
  ipcMain.handle("chains:run", (_event, id: string) => {
    if (runs.get(id)?.status.state === "running")
      throw new Error("Цепочка уже выполняется");
    const chain = (store.get("scriptChains") ?? []).find(
      (item) => item.id === id,
    );
    if (!chain) throw new Error("Цепочка не найдена");
    store.set(
      "scriptChains",
      (store.get("scriptChains") ?? []).map((item) =>
        item.id === id
          ? { ...item, lastRunAt: new Date().toISOString() }
          : item,
      ),
    );
    const run: Run = {
      stopped: false,
      status: { id, state: "running", index: 0 },
    };
    runs.set(id, run);
    publish();
    void (async () => {
      try {
        for (const [index, scriptId] of chain.scriptIds.entries()) {
          if (run.stopped) break;
          const script = (store.get("scripts") ?? []).find(
            (item) => item.id === scriptId,
          );
          if (!script) throw new Error("Скрипт цепочки удалён");
          run.status.index = index;
          publish();
          const code = await runStep(
            script,
            chain.closeAfterRun?.[index] ?? script.closeAfterRun ?? false,
            run,
          );
          if (run.stopped) break;
          if (code !== 0)
            throw new Error(`«${script.name}» завершился с кодом ${code}`);
        }
        run.status.state = run.stopped ? "stopped" : "success";
      } catch (error) {
        run.status.state = run.stopped ? "stopped" : "error";
        run.status.message =
          error instanceof Error ? error.message : String(error);
      }
      publish();
      if (getMainWindow()?.isFocused()) acknowledgeFocusedChains();
    })();
  });
  ipcMain.handle("chains:stop", (_event, id: string) => {
    const run = runs.get(id);
    if (!run || run.status.state !== "running") return;
    run.stopped = true;
  });
}
