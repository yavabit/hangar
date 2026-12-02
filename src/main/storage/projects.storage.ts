import { store } from "./store";
import { resolve } from "path";
import { resolveAliasPath } from "../../shared/utils/pathAliases";

import type { Project } from "../../shared/schemas/store.schema";

export class ProjectsStorage {
  static assertUniquePaths(paths: string[], excludeId?: string): void {
    const aliases = store.get("settings").common.pathAliases;
    const key = (path: string): string => {
      const normalized = resolve(resolveAliasPath(path.trim(), aliases));
      return process.platform === "win32"
        ? normalized.toLowerCase()
        : normalized;
    };
    const existing = new Set(
      this.getAll()
        .filter((project) => project.id !== excludeId)
        .map((project) => key(project.path)),
    );
    for (const path of paths) {
      const normalized = key(path);
      if (existing.has(normalized)) {
        throw new Error(`Проект с таким путём уже добавлен: ${path}`);
      }
      existing.add(normalized);
    }
  }

  static getAll(): Project[] {
    return store.get("projects");
  }

  static getById(id: string): Project | undefined {
    return this.getAll().find((project) => project.id === id);
  }

  static setAll(projects: Project[]): void {
    store.set("projects", projects);
  }

  static add(project: Omit<Project, "id">): Project {
    return this.addMany([project])[0];
  }

  static addMany(items: Omit<Project, "id">[]): Project[] {
    this.assertUniquePaths(items.map((item) => item.path));
    const created = items.map((project) => ({
      ...project,
      id: crypto.randomUUID(),
    }));

    store.set("projects", [...store.get("projects"), ...created]);

    return created;
  }

  static update(id: string, patch: Partial<Project>): Project {
    const projects = store.get("projects");

    const index = projects.findIndex((project) => project.id === id);
    if (
      index !== -1 &&
      patch.path !== undefined &&
      patch.path !== projects[index].path
    ) {
      this.assertUniquePaths([patch.path], id);
    }

    if (index !== -1) {
      projects[index] = { ...projects[index], ...patch };
      store.set("projects", projects);
    }

    return projects[index];
  }

  /** Несколько изменений одной записью в файл, а не по записи на проект */
  static updateMany(patches: Map<string, Partial<Project>>): void {
    if (!patches.size) {
      return;
    }
    store.set(
      "projects",
      store
        .get("projects")
        .map((p) => (patches.has(p.id) ? { ...p, ...patches.get(p.id) } : p)),
    );
  }

  static remove(id: string): void {
    const projects = store.get("projects").filter((p) => p.id !== id);

    store.set("projects", projects);
  }

  /** Отмечает проекты открытыми сейчас */
  static touchOpened(ids: Set<string>): void {
    const openedAt = new Date().toISOString();
    store.set(
      "projects",
      store
        .get("projects")
        .map((p) => (ids.has(p.id) ? { ...p, lastOpenedAt: openedAt } : p)),
    );
  }

  static removeByFolders(folderIds: Set<string>): void {
    const projects = store
      .get("projects")
      .filter((p) => !p.folderId || !folderIds.has(p.folderId));

    store.set("projects", projects);
  }

  /** Переносит проекты папки в другую папку или, без targetId, в общий список */
  static moveFromFolder(folderId: string, targetId: string | undefined): void {
    const projects = store
      .get("projects")
      .map((p) => (p.folderId === folderId ? { ...p, folderId: targetId } : p));

    store.set("projects", projects);
  }
}
