import type { ElectronApi } from "@common/api/api.types";

type ProjectsApi = ElectronApi["projects"];

export const projectsApi: ProjectsApi = {
  getAll: () => window.api.projects.getAll(),

  add: (project) => window.api.projects.add(project),

  addMany: (projects) => window.api.projects.addMany(projects),

  import: (items, options) => window.api.projects.import(items, options),

  remove: (id) => window.api.projects.remove(id),

  update: (id, data) => window.api.projects.update(id, data),

  openFolder: (id) => window.api.projects.openFolder(id),

  openInIde: (id) => window.api.projects.openInIde(id),

  openTerminal: (id) => window.api.projects.openTerminal(id),

  getNpmScripts: (id) => window.api.projects.getNpmScripts(id),

  runCommand: (id, command, shell) =>
    window.api.projects.runCommand(id, command, shell),

  inspectPath: (projectPath) => window.api.projects.inspectPath(projectPath),

  scan: (rootPath, depth) => window.api.projects.scan(rootPath, depth),
  suggestions: (query) => window.api.projects.suggestions(query),

  applyAlias: (aliasId) => window.api.projects.applyAlias(aliasId),

  refreshStatus: (force) => window.api.projects.refreshStatus(force),

  onChanged: (callback) => window.api.projects.onChanged(callback),

  onHealth: (callback) => window.api.projects.onHealth(callback),
  onActivity: (callback) => window.api.projects.onActivity(callback),

  onCheckedAt: (callback) => window.api.projects.onCheckedAt(callback),
};
