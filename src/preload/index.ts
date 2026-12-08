import { contextBridge, ipcRenderer } from "electron";
import type { ElectronApi, RuntimeInfo } from "../shared/api/api.types";
import {
  resolveLanguage,
  type LanguagePreference,
} from "../shared/utils/language";

window.addEventListener("DOMContentLoaded", () => {
  if (!document.querySelector(".splash__status")) return;
  void ipcRenderer
    .invoke("app:language")
    .then((data: { preference: LanguagePreference; systemLocale: string }) => {
      const language = resolveLanguage(data.preference, data.systemLocale);
      document.documentElement.lang = language;
      const status = document.querySelector(".splash__status");
      if (status)
        status.textContent =
          language === "ru"
            ? "Выкатываем проекты…"
            : "Preparing your projects…";
    })
    .catch(() => undefined);
});

/** Подписка на событие из main. Возвращает функцию отписки */
const subscribe = <T>(
  channel: string,
  callback: (payload: T) => void,
): (() => void) => {
  const listener = (_event: unknown, payload: T): void => callback(payload);
  ipcRenderer.on(channel, listener);
  return (): void => {
    ipcRenderer.removeListener(channel, listener);
  };
};

const api: ElectronApi = {
  chains: {
    list: () => ipcRenderer.invoke("chains:list"),
    save: (chain) => ipcRenderer.invoke("chains:save", chain),
    remove: (id) => ipcRenderer.invoke("chains:remove", id),
    run: (id) => ipcRenderer.invoke("chains:run", id),
    stop: (id) => ipcRenderer.invoke("chains:stop", id),
    acknowledge: (id) => ipcRenderer.invoke("chains:acknowledge", id),
    status: () => ipcRenderer.invoke("chains:status"),
    onStatus: (callback) => subscribe("chains:status", callback),
  },
  scripts: {
    catalog: () => ipcRenderer.invoke("scripts:catalog"),
    catalogContent: (id) => ipcRenderer.invoke("scripts:catalogContent", id),
    catalogStatus: () => ipcRenderer.invoke("scripts:catalogStatus"),
    getAll: () => ipcRenderer.invoke("scripts:getAll"),
    getRunning: () => ipcRenderer.invoke("scripts:getRunning"),
    selectFile: () => ipcRenderer.invoke("scripts:selectFile"),
    selectNewFile: (type) => ipcRenderer.invoke("scripts:selectNewFile", type),
    defaultDirectory: () => ipcRenderer.invoke("scripts:defaultDirectory"),
    readContent: (id) => ipcRenderer.invoke("scripts:readContent", id),
    writeContent: (id, content, revision, bom) =>
      ipcRenderer.invoke("scripts:writeContent", id, content, revision, bom),
    createFile: (script, content) =>
      ipcRenderer.invoke("scripts:createFile", script, content),
    save: (script) => ipcRenderer.invoke("scripts:save", script),
    remove: (id, trashFile) =>
      ipcRenderer.invoke("scripts:remove", id, trashFile),
    run: (id) => ipcRenderer.invoke("scripts:run", id),
    openFolder: (id) => ipcRenderer.invoke("scripts:openFolder", id),
    copyContent: (id) => ipcRenderer.invoke("scripts:copyContent", id),
    prepareCatalog: (id, revision, metadata) =>
      ipcRenderer.invoke("scripts:prepareCatalog", id, revision, metadata),
    onChanged: (callback) => subscribe("scripts:changed", callback),
    onRunning: (callback) => subscribe("scripts:running", callback),
  },
  settings: {
    get: () => ipcRenderer.invoke("settings:get"),
    set: (settings) => ipcRenderer.invoke("settings:set", settings),
    onChanged: (callback) => subscribe("settings:changed", callback),
  },
  projects: {
    getAll: () => ipcRenderer.invoke("projects:getAll"),
    add: (project) => ipcRenderer.invoke("projects:add", project),
    addMany: (projects) => ipcRenderer.invoke("projects:addMany", projects),
    import: (items, options) =>
      ipcRenderer.invoke("projects:import", items, options),
    remove: (id) => ipcRenderer.invoke("projects:remove", id),
    update: (id, data) => ipcRenderer.invoke("projects:update", id, data),
    openFolder: (id) => ipcRenderer.invoke("projects:openFolder", id),
    openInIde: (id) => ipcRenderer.invoke("projects:openInIde", id),
    openTerminal: (id) => ipcRenderer.invoke("projects:openTerminal", id),
    getNpmScripts: (id) => ipcRenderer.invoke("projects:getNpmScripts", id),
    runCommand: (id, command, shell) =>
      ipcRenderer.invoke("projects:runCommand", id, command, shell),
    inspectPath: (projectPath) =>
      ipcRenderer.invoke("projects:inspectPath", projectPath),
    scan: (rootPath, depth) =>
      ipcRenderer.invoke("projects:scan", rootPath, depth),
    suggestions: (query) => ipcRenderer.invoke("projects:suggestions", query),
    applyAlias: (aliasId) => ipcRenderer.invoke("projects:applyAlias", aliasId),
    refreshStatus: (force) =>
      ipcRenderer.invoke("projects:refreshStatus", force),
    onChanged: (callback) => subscribe("projects:changed", callback),
    onHealth: (callback) => subscribe("projects:health", callback),
    onActivity: (callback) => subscribe("projects:activity", callback),
    onCheckedAt: (callback) => subscribe("projects:checkedAt", callback),
  },
  git: {
    sync: (projectId, action) =>
      ipcRenderer.invoke("git:sync", projectId, action),
    branches: (projectId) => ipcRenderer.invoke("git:branches", projectId),
    switchBranch: (projectId, branch) =>
      ipcRenderer.invoke("git:switchBranch", projectId, branch),
  },
  folders: {
    getAll: () => ipcRenderer.invoke("folders:getAll"),
    add: (folder) => ipcRenderer.invoke("folders:add", folder),
    remove: (id, deleteContents) =>
      ipcRenderer.invoke("folders:remove", id, deleteContents),
    update: (id, data) => ipcRenderer.invoke("folders:update", id, data),
    openInIde: (id) => ipcRenderer.invoke("folders:openInIde", id),
    onChanged: (callback) => subscribe("folders:changed", callback),
  },
  fileSystem: {
    selectFolder: (defaultPath) =>
      ipcRenderer.invoke("dialog:selectFolder", defaultPath),
  },
  app: {
    undoDeletion: (token) => ipcRenderer.invoke("app:undoDeletion", token),
    onUndoError: (callback) => subscribe("app:undo-error", callback),
    get: () => ipcRenderer.invoke("app:get"),
    showPalette: () => ipcRenderer.invoke("app:showPalette"),
    hidePalette: () => ipcRenderer.invoke("app:hidePalette"),
    onPaletteHidden: (callback) =>
      subscribe("palette:hidden", () => callback()),
    openInMain: (route) => ipcRenderer.invoke("app:openInMain", route),
    onNavigate: (callback) => subscribe("app:navigate", callback),
    onSystemLanguage: (callback) => subscribe("app:system-language", callback),
  },
  updates: {
    getStatus: () => ipcRenderer.invoke("updates:getStatus"),
    check: () => ipcRenderer.invoke("updates:check"),
    download: () => ipcRenderer.invoke("updates:download"),
    install: () => ipcRenderer.invoke("updates:install"),
    onStatus: (callback) => subscribe("update:status", callback),
  },
  dev: {
    getInfo: () => ipcRenderer.invoke("dev:getInfo"),
    openDataFolder: () => ipcRenderer.invoke("dev:openDataFolder"),
    openDevTools: () => ipcRenderer.invoke("dev:openDevTools"),
    relaunch: () => ipcRenderer.invoke("dev:relaunch"),
    resetData: () => ipcRenderer.invoke("dev:resetData"),
    exportData: () => ipcRenderer.invoke("dev:exportData"),
    pickImport: () => ipcRenderer.invoke("dev:pickImport"),
    applyImport: () => ipcRenderer.invoke("dev:applyImport"),
    copyText: (text) => ipcRenderer.invoke("dev:copyText", text),
  },
};

/** Только платформа и версии: универсальный доступ к IPC странице не нужен */
const runtime: RuntimeInfo = {
  process: {
    platform: process.platform,
    versions: {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
    },
  },
};

contextBridge.exposeInMainWorld("electron", runtime);
contextBridge.exposeInMainWorld("api", api);
