import { store } from "./store";
import { ProjectsStorage } from "./projects.storage";
import {
  renameAliasInPath,
  resolveAliasPath,
} from "../../shared/utils/pathAliases";
import {
  AppSettingsSchema,
  withDefaultSettings,
  type AppSettings,
} from "../../shared/schemas/store.schema";

type PathAliases = NonNullable<AppSettings["common"]["pathAliases"]>;

export class SettingsStorage {
  static get(): AppSettings {
    return withDefaultSettings(store.get("settings"));
  }

  static getAliases(): PathAliases {
    return this.get().common.pathAliases ?? [];
  }

  static save(settings: AppSettings): AppSettings {
    const prev = this.get();
    const next = AppSettingsSchema.parse(withDefaultSettings(settings));

    this.syncProjectsWithAliases(
      prev.common.pathAliases ?? [],
      next.common.pathAliases ?? [],
    );
    store.set("settings", next);

    return next;
  }

  /**
   * Проекты ссылаются на алиас по имени. При переименовании алиаса пути проектов
   * переписываются на новое имя, а при удалении — разворачиваются в полные пути.
   */
  private static syncProjectsWithAliases(
    prevAliases: PathAliases,
    nextAliases: PathAliases,
  ): void {
    const nextById = new Map(nextAliases.map((alias) => [alias.id, alias]));

    const updatePath = (original: string): string => {
      let path = original;
      for (const prevAlias of prevAliases) {
        const nextAlias = nextById.get(prevAlias.id);

        if (!nextAlias) {
          path = resolveAliasPath(path, [prevAlias]);
        } else if (nextAlias.alias !== prevAlias.alias) {
          path = renameAliasInPath(path, prevAlias.alias, nextAlias.alias);
        }
      }
      return path;
    };

    const projects = ProjectsStorage.getAll();
    let changed = false;
    const updated = projects.map((project) => {
      const path = updatePath(project.path);
      if (path !== project.path) {
        changed = true;
        return { ...project, path };
      }
      return project;
    });

    if (changed) {
      ProjectsStorage.setAll(updated);
    }

    const scripts = store.get("scripts") ?? [];
    const updatedScripts = scripts.map((script) => ({
      ...script,
      path: updatePath(script.path),
      workingDirectory: updatePath(script.workingDirectory),
    }));
    if (
      updatedScripts.some(
        (script, index) =>
          script.path !== scripts[index].path ||
          script.workingDirectory !== scripts[index].workingDirectory,
      )
    ) {
      store.set("scripts", updatedScripts);
    }
  }
}
