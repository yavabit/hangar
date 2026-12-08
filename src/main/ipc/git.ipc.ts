import { trustedIpcMain as ipcMain } from "./trustedIpc";

import { ProjectsStorage } from "../storage/projects.storage";
import { ProjectService } from "../services/projects.service";
import { GitService } from "../services/git.service";
import { StatusService } from "../services/status.service";
import type { Project } from "../../shared/schemas/store.schema";
import { validateSender } from "./validateSender";

const syncing = new Set<string>();

const getRepositoryPath = async (id: Project["id"]): Promise<string> => {
  const project = ProjectsStorage.getById(id);
  if (!project) {
    throw new Error("Проект не найден");
  }

  const path = ProjectService.resolvePath(project.path);
  if (!(await GitService.isRepository(path))) {
    throw new Error("Папка проекта не является git-репозиторием");
  }

  return path;
};

export function registerGitIpc(): void {
  ipcMain.handle("git:sync", async (event, id: string, action: unknown) => {
    validateSender(event, true);
    if (action !== "pull" && action !== "push")
      throw new Error("Некорректное действие Git");
    if (syncing.has(id)) throw new Error("Синхронизация Git уже выполняется");
    syncing.add(id);
    try {
      const path = await getRepositoryPath(id);
      await GitService.sync(path, action);
    } finally {
      syncing.delete(id);
      await StatusService.refreshProject(id);
    }
  });
  ipcMain.handle("git:branches", async (_, id: Project["id"]) => {
    return GitService.getBranches(await getRepositoryPath(id));
  });

  ipcMain.handle(
    "git:switchBranch",
    async (event, id: Project["id"], branch: string) => {
      validateSender(event, true);
      const path = await getRepositoryPath(id);
      const { local, remote } = await GitService.getBranches(path);

      if (
        branch.startsWith("-") ||
        (!local.includes(branch) && !remote.includes(branch))
      ) {
        throw new Error(`Ветка «${branch}» не найдена`);
      }

      try {
        await GitService.switchBranch(path, branch, remote.includes(branch));
      } finally {
        await StatusService.refreshProject(id);
      }
    },
  );
}
