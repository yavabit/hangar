import type { ElectronApi } from "@common/api/api.types";

export const gitApi: ElectronApi["git"] = {
  sync: (projectId, action) => window.api.git.sync(projectId, action),
  branches: (projectId) => window.api.git.branches(projectId),

  switchBranch: (projectId, branch) =>
    window.api.git.switchBranch(projectId, branch),
};
