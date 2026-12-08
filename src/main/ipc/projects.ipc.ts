import { trustedIpcMain as ipcMain } from "./trustedIpc";
import { registerUndo, snapshot } from "../services/undo.service";

import { ProjectsStorage } from "../storage/projects.storage";
import { ProjectSchema, type Project } from "../../shared/schemas/store.schema";
import type {
  ImportItem,
  ImportOptions,
  NewProject,
  ProjectCommandRef,
  ProjectCommandShell,
} from "../../shared/api/api.types";
import { FoldersStorage } from "../storage/folders.storage";
import { ProjectService } from "../services/projects.service";
import { StatusService } from "../services/status.service";
import { ActivityService } from "../services/projectActivity.service";
import { validateSender } from "./validateSender";
import { findProjectSuggestions } from "../services/projectSuggestions.service";

const withDefaults = (project: NewProject): Omit<Project, "id"> =>
  ProjectSchema.omit({ id: true }).parse({
    ...project,
    isFavorite: project.isFavorite ?? false,
    lastModified: project.lastModified || new Date().toISOString(),
  });

/** Реальная дата изменения и состояние папки считаются в фоне, чтобы не держать UI */
const inspectInBackground = (projects: Project[]): void => {
  void (async () => {
    for (const project of projects) {
      await ProjectService.refreshProjectLastModified(project.id);
      await StatusService.refreshProject(project.id);
    }
  })();
};

export function registerProjectsIpc(): void {
  ipcMain.handle("projects:suggestions", (_event, query: unknown) =>
    findProjectSuggestions(query),
  );
  ipcMain.handle("projects:getAll", () => {
    return ProjectsStorage.getAll();
  });

  ipcMain.handle("projects:add", (_, project: NewProject) => {
    const created = ProjectsStorage.add(withDefaults(project));
    inspectInBackground([created]);
    return created;
  });

  ipcMain.handle("projects:addMany", (_, projects: NewProject[]) => {
    const created = ProjectsStorage.addMany(projects.map(withDefaults));
    inspectInBackground(created);
    return created;
  });

  ipcMain.handle(
    "projects:import",
    (_, items: ImportItem[], options: ImportOptions) => {
      ProjectsStorage.assertUniquePaths(
        items.map(({ project }) => project.path),
      );
      const projects = items.map(({ project, dirs }) =>
        withDefaults({
          ...project,
          folderId: options.keepStructure
            ? FoldersStorage.ensurePath(dirs, options.folderId)
            : options.folderId,
        }),
      );
      const created = ProjectsStorage.addMany(projects);
      inspectInBackground(created);
      return created;
    },
  );

  ipcMain.handle(
    "projects:update",
    (_, id: Project["id"], patch: Partial<Project>) => {
      const prev = ProjectsStorage.getById(id);
      if (!prev) throw new Error("Проект не найден");
      const safePatch = ProjectSchema.omit({ id: true }).partial().parse(patch);
      const updated = ProjectsStorage.update(id, safePatch);

      if (safePatch.path !== undefined && safePatch.path !== prev.path) {
        inspectInBackground([updated]);
      }

      return updated;
    },
  );

  ipcMain.handle("projects:remove", (_, id: string) => {
    const before = snapshot();
    ProjectsStorage.remove(id);
    return registerUndo(before);
  });

  ipcMain.handle("projects:openFolder", async (_, id: Project["id"]) => {
    try {
      return await ProjectService.openProjectFolder(id);
    } finally {
      void StatusService.refreshProject(id);
    }
  });

  ipcMain.handle("projects:openInIde", async (_, id: Project["id"]) => {
    let launching = false;
    try {
      const project = await ProjectService.openProjectInIde(id, () => {
        launching = true;
        ActivityService.markIdeOpened(id);
      });
      void StatusService.refreshProject(id);
      return project;
    } catch (error) {
      if (launching) ActivityService.clearIdeOpened(id);
      void StatusService.refreshProject(id);
      throw error;
    }
  });

  ipcMain.handle("projects:openTerminal", (_, id: Project["id"]) => {
    return ProjectService.openProjectTerminal(id);
  });

  ipcMain.handle("projects:getNpmScripts", (_, id: string) =>
    ProjectService.getNpmScripts(id),
  );
  ipcMain.handle(
    "projects:runCommand",
    (
      event,
      id: string,
      command: ProjectCommandRef,
      shell: ProjectCommandShell,
    ) => {
      validateSender(event);
      return ProjectService.runProjectCommand(id, command, shell);
    },
  );

  ipcMain.handle("projects:inspectPath", (_, projectPath: string) => {
    return ProjectService.inspectPath(projectPath);
  });

  ipcMain.handle("projects:scan", (_, rootPath: string, depth: number) => {
    return ProjectService.scanForProjects(rootPath, depth);
  });

  ipcMain.handle("projects:applyAlias", (_, aliasId: string) => {
    const count = ProjectService.applyAlias(aliasId);
    void StatusService.refresh("existence");
    return count;
  });

  ipcMain.handle("projects:refreshStatus", (_, force?: boolean) => {
    return StatusService.refresh(force ? "force" : "auto");
  });
}
