import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import { FC, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Cloud,
  Folder as FolderIcon,
  FolderPlus,
  Plus,
  GitBranch,
  Search,
  TerminalSquare,
  Star,
  TriangleAlert,
} from "lucide-react";
import { useAppStore } from "@renderer/store/app.store";
import { useProjects } from "@renderer/shared/hooks/useProjects";
import { usePathAliases } from "@renderer/shared/hooks/usePathAliases";
import { useAppNotification } from "@renderer/shared/hooks/useAppNotification";
import { gitApi } from "@renderer/shared/api/git.api";
import { ProjectPath } from "@renderer/shared/components/ProjectPath/ProjectPath";
import { StackAvatar } from "@renderer/shared/components/StackAvatar/StackAvatar";
import { GitBadge } from "@renderer/shared/components/UI/GitBadge/GitBadge";
import { formatRelativeTime } from "@renderer/shared/utils/relativeTime";
import { formatFolderPath, resolveFolderColor } from "@common/utils/folderTree";
import { folderColorStyle } from "@renderer/shared/utils/folderColor";
import { sortProjects } from "@renderer/shared/utils/projectFilters";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";
import type { GitBranches } from "@common/api/api.types";
import type { Folder, Project, Script } from "@schemas/store.schema";

import "./CommandPalette.scss";

const MAX_RESULTS = 50;

type PaletteItem =
  | { type: "script"; key: string; script: Script; score: number }
  | { type: "project"; key: string; project: Project; score: number }
  | { type: "folder"; key: string; folder: Folder; score: number }
  | {
      type: "action";
      key: string;
      action: "project" | "folder";
      name: string;
      score: number;
    }
  | { type: "disk"; key: string; name: string; path: string; score: number };

type BranchItem = { name: string; remote: boolean; current: boolean };

type PaletteViewProps = {
  standalone?: boolean;
  /** Перейти на страницу: в главном окне — роутером, из окна поиска — через main */
  onNavigate: (route: string) => void;
  /** Действие выполнено или нажат Esc */
  onClose: () => void;
};

/**
 * Насколько текст подходит под запрос: точное совпадение > начало > начало слова > подстрока > буквы по порядку.
 * «Буквы по порядку» включаются только для коротких строк вроде названий: в длинном пути они находят что угодно.
 */
const matchScore = (
  text: string | undefined,
  query: string,
  fuzzy = false,
): number => {
  if (!text) {
    return 0;
  }

  const value = text.toLowerCase();
  if (value === query) return 100;
  if (value.startsWith(query)) return 80;
  if (value.split(/[\s\-_./\\@]+/).some((word) => word.startsWith(query)))
    return 60;
  if (value.includes(query)) return 40;
  if (!fuzzy) return 0;

  let position = 0;
  for (const char of value) {
    if (char === query[position]) {
      position++;
      if (position === query.length) return 10;
    }
  }
  return 0;
};

/** Содержимое быстрого поиска: общее для окна по Ctrl+K и отдельного окна по глобальному хоткею */
export const PaletteView: FC<PaletteViewProps> = ({
  onNavigate,
  onClose,
  standalone = false,
}) => {
  const t = useTranslation();
  const language = useLanguage();
  const projects = useAppStore((s) => s.projects);
  const folders = useAppStore((s) => s.folders);
  const health = useAppStore((s) => s.health);
  const { openProjectInIde, openProjectFolder, openProjectTerminal } =
    useProjects({ silentSuccess: standalone });
  const { resolvePath } = usePathAliases();
  const { showSuccess, showError } = useAppNotification();

  const [query, setQuery] = useState("");
  const [diskResults, setDiskResults] = useState<{
    query: string;
    items: { name: string; path: string }[];
  }>({ query: "", items: [] });
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [scriptsOnly, setScriptsOnly] = useState(false);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [branchMode, setBranchMode] = useState<{
    project: Project;
    branches: BranchItem[] | null;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef(0);

  useEffect(() => {
    if (!standalone) return;
    return window.api.app.onPaletteHidden(() => {
      sessionRef.current++;
      setQuery("");
      setDiskResults({ query: "", items: [] });
      setFavoritesOnly(false);
      setScriptsOnly(false);
      setActiveIndex(0);
      setBranchMode(null);
      if (listRef.current) listRef.current.scrollTop = 0;
    });
  }, [standalone]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3 || favoritesOnly || branchMode || scriptsOnly) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void window.api.projects
        .suggestions(q)
        .then((items) => {
          if (active) setDiskResults({ query: q, items });
        })
        .catch(() => {
          if (active) setDiskResults({ query: q, items: [] });
        });
    }, 600);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, favoritesOnly, branchMode, scriptsOnly]);

  useEffect(() => {
    if (!scriptsOnly) return;
    let active = true;
    void window.api.scripts
      .getAll()
      .then((items) => {
        if (active) setScripts(items);
      })
      .catch(() => {
        if (active) setScripts([]);
      });
    const unsubscribe = window.api.scripts.onChanged(setScripts);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [scriptsOnly]);

  useEffect(() => {
    const focus = (): void => {
      if (document.visibilityState === "visible" && document.hasFocus()) {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    focus();
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [branchMode]);

  /** Полный путь папки: «Работа / Заказчик 1» — по нему и ищем, и показываем */
  const folderNames = useMemo(
    () => new Map(folders.map((f) => [f.id, formatFolderPath(folders, f.id)])),
    [folders],
  );

  const items = useMemo((): PaletteItem[] => {
    const q = query.trim().toLowerCase();
    if (scriptsOnly)
      return scripts
        .filter(
          (script) =>
            !q ||
            [script.name, script.description, script.path].some((value) =>
              value?.toLowerCase().includes(q),
            ),
        )
        .slice(0, MAX_RESULTS)
        .map((script) => ({
          type: "script",
          key: script.id,
          script,
          score: 0,
        }));
    const visibleProjects = favoritesOnly
      ? projects.filter((project) => project.isFavorite)
      : projects;

    if (!q) {
      const recent = sortProjects(visibleProjects, "opened");
      const ordered = [
        ...recent.filter((p) => p.lastOpenedAt),
        ...recent.filter((p) => !p.lastOpenedAt && p.isFavorite),
        ...recent.filter((p) => !p.lastOpenedAt && !p.isFavorite),
      ];
      return ordered.slice(0, MAX_RESULTS).map((project) => ({
        type: "project",
        key: project.id,
        project,
        score: 0,
      }));
    }

    const projectItems: PaletteItem[] = visibleProjects
      .map((project) => ({
        type: "project" as const,
        key: project.id,
        project,
        score:
          Math.max(
            matchScore(project.name, q, true),
            matchScore(project.description, q) * 0.7,
            matchScore(project.path, q) * 0.6,
            matchScore(resolvePath(project.path), q) * 0.5,
            matchScore(
              project.folderId ? folderNames.get(project.folderId) : undefined,
              q,
            ) * 0.5,
          ) + (project.isFavorite ? 5 : 0),
      }))
      .filter((item) => item.score > 5);

    const folderItems: PaletteItem[] = (favoritesOnly ? [] : folders)
      .map((folder) => ({
        type: "folder" as const,
        key: folder.id,
        folder,
        score: Math.max(
          matchScore(folder.name, q, true) * 0.9,
          matchScore(folderNames.get(folder.id), q) * 0.6,
        ),
      }))
      .filter((item) => item.score > 0);

    const actions: PaletteItem[] = [];
    if (!favoritesOnly) {
      const name = query.trim();
      if (!projects.some((p) => p.name.trim().toLocaleLowerCase() === q))
        actions.push({
          type: "action",
          key: "action-project",
          action: "project",
          name,
          score: 0,
        });
      if (!folders.some((f) => f.name.trim().toLocaleLowerCase() === q))
        actions.push({
          type: "action",
          key: "action-folder",
          action: "folder",
          name,
          score: 0,
        });
    }
    const diskItems: PaletteItem[] =
      !favoritesOnly && diskResults.query === query.trim()
        ? diskResults.items.map((item) => ({
            type: "disk",
            key: `disk:${item.path}`,
            name: item.name,
            path: item.path,
            score: 1,
          }))
        : [];
    return [...projectItems, ...folderItems]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RESULTS - actions.length - diskItems.length)
      .concat(diskItems, actions);
  }, [
    query,
    projects,
    folders,
    folderNames,
    resolvePath,
    favoritesOnly,
    diskResults,
    scriptsOnly,
    scripts,
  ]);

  const branchItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (branchMode?.branches ?? []).filter(
      (b) => !q || b.name.toLowerCase().includes(q),
    );
  }, [branchMode, query]);

  const count = branchMode ? branchItems.length : items.length;

  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    if (!list || !item) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    if (itemRect.top < listRect.top)
      list.scrollTop -= listRect.top - itemRect.top;
    else if (itemRect.bottom > listRect.bottom)
      list.scrollTop += itemRect.bottom - listRect.bottom;
  }, [activeIndex]);

  const resetQuery = (): void => {
    setQuery("");
    setActiveIndex(0);
  };

  const openBranches = async (project: Project): Promise<void> => {
    if (!health[project.id]?.git) {
      showError("palette_branches", {
        message: t("palNotGit"),
        description: project.name,
      });
      return;
    }

    resetQuery();
    setBranchMode({ project, branches: null });
    const session = sessionRef.current;
    try {
      const result: GitBranches = await gitApi.branches(project.id);
      if (session !== sessionRef.current) return;
      setBranchMode({
        project,
        branches: [
          ...result.local.map((name) => ({
            name,
            remote: false,
            current: name === result.current,
          })),
          ...result.remote.map((name) => ({
            name,
            remote: true,
            current: false,
          })),
        ],
      });
    } catch (e) {
      if (session !== sessionRef.current) return;
      setBranchMode(null);
      showError("palette_branches", {
        message: t("palBranchesError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  const switchBranch = async (branch: BranchItem): Promise<void> => {
    if (!branchMode || branch.current) {
      return;
    }

    try {
      await gitApi.switchBranch(branchMode.project.id, branch.name);
      showSuccess("git_switch", {
        message: t("palSwitched"),
        description: `${branchMode.project.name}: ${branch.name}`,
        duration: 2,
      });
      onClose();
    } catch (e) {
      showError("git_switch", {
        message: t("palSwitchError"),
        description: getIpcErrorMessage(e),
        duration: 8,
      });
    }
  };

  const runItem = async (
    item: PaletteItem | undefined,
    action: "ide" | "explorer" | "terminal" = "ide",
  ): Promise<void> => {
    if (!item) {
      return;
    }

    if (item.type === "script") {
      try {
        await window.api.scripts.run(item.script.id);
        onClose();
      } catch (error) {
        showError("palette_script", {
          message: t("palScriptError"),
          description: getIpcErrorMessage(error),
        });
      }
      return;
    }

    if (item.type === "disk") {
      const params = new URLSearchParams({
        create: "project",
        name: item.name,
        path: item.path,
      });
      onNavigate(`/?${params.toString()}`);
      onClose();
      return;
    }
    if (item.type === "action") {
      const params = new URLSearchParams({
        create: item.action,
        name: item.name,
      });
      onNavigate(`/?${params.toString()}`);
      onClose();
      return;
    }
    if (item.type === "folder") {
      onNavigate(`/folder/${item.folder.id}`);
      onClose();
      return;
    }

    onClose();
    if (action === "explorer") {
      await openProjectFolder(item.project.id);
    } else if (action === "terminal") {
      await openProjectTerminal(item.project.id);
    } else {
      await openProjectInIde(item.project.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    const ctrl = e.ctrlKey || e.metaKey;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, Math.min(i + 1, count - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (branchMode) {
        setBranchMode(null);
        resetQuery();
      } else {
        onClose();
      }
    } else if (e.key === "Backspace" && branchMode && !query) {
      setBranchMode(null);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (branchMode) {
        const branch = branchItems[activeIndex];
        if (branch) {
          void switchBranch(branch);
        }
      } else {
        void runItem(items[activeIndex], ctrl ? "explorer" : "ide");
      }
    } else if (ctrl && e.code === "KeyT" && !branchMode) {
      e.preventDefault();
      void runItem(items[activeIndex], "terminal");
    } else if (ctrl && e.code === "KeyB" && !branchMode) {
      e.preventDefault();
      const item = items[activeIndex];
      if (item?.type === "project") {
        void openBranches(item.project);
      }
    }
  };

  const renderProject = (project: Project): React.ReactNode => {
    const projectHealth = health[project.id];
    const missing = projectHealth?.exists === false;

    return (
      <>
        <StackAvatar
          stacks={projectHealth?.stacks}
          name={project.name}
          size="sm"
        />
        <div className="palette__main">
          <div className="palette__title">
            <span className="palette__name">{project.name}</span>
            {project.isFavorite && (
              <Star size={12} fill="#f5a524" color="#f5a524" />
            )}
            {missing && (
              <span className="palette__missing">
                <TriangleAlert size={11} /> {t("palMissing")}
              </span>
            )}
            {project.description && (
              <span
                className="palette__description"
                title={project.description}
              >
                {project.description}
              </span>
            )}
          </div>
          <div className="palette__subtitle">
            <ProjectPath path={project.path} missing={missing} />
          </div>
        </div>
        <div className="palette__meta">
          {projectHealth?.git && (
            <span className="palette__branch">
              <GitBranch size={11} /> {projectHealth.git.branch ?? "detached"}
            </span>
          )}
          {projectHealth?.git && (
            <GitBadge git={projectHealth.git} projectId={project.id} />
          )}
          <span className="palette__time">
            {project.folderId && folderNames.get(project.folderId)}
            {project.lastOpenedAt &&
              ` · ${formatRelativeTime(project.lastOpenedAt, language)}`}
          </span>
        </div>
      </>
    );
  };

  return (
    <div className="palette">
      <div className="palette__input">
        {branchMode ? (
          <button
            type="button"
            className="palette__back"
            aria-label={t("palBack")}
            onClick={() => {
              setBranchMode(null);
              resetQuery();
            }}
          >
            <ArrowLeft size={16} />
          </button>
        ) : (
          <Search size={18} strokeWidth={2} className="palette__search-icon" />
        )}
        {branchMode && (
          <span className="palette__scope">{branchMode.project.name}</span>
        )}
        <input
          ref={inputRef}
          value={query}
          placeholder={
            branchMode
              ? t("palFindBranch")
              : scriptsOnly
                ? t("palFindScript")
                : t("palFindProject")
          }
          aria-label={t("search")}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
        {!branchMode && !scriptsOnly && (
          <button
            type="button"
            className={`palette__favorites ${favoritesOnly ? "palette__favorites--active" : ""}`}
            aria-pressed={favoritesOnly}
            onClick={() => {
              setFavoritesOnly((value) => !value);
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
          >
            <Star size={15} fill={favoritesOnly ? "currentColor" : "none"} />{" "}
            {t("favorites")}
          </button>
        )}
        {!branchMode && (
          <button
            type="button"
            className={`palette__favorites ${scriptsOnly ? "palette__favorites--active" : ""}`}
            aria-pressed={scriptsOnly}
            onClick={() => {
              setScriptsOnly((value) => !value);
              setFavoritesOnly(false);
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
          >
            <TerminalSquare size={15} /> {t("scripts")}
          </button>
        )}
        <kbd>Esc</kbd>
      </div>

      <div className="palette__list" ref={listRef} role="listbox">
        {branchMode && !branchMode.branches && (
          <div className="palette__empty">{t("palLoading")}</div>
        )}
        {count === 0 && (!branchMode || branchMode.branches) && (
          <div className="palette__empty">{t("nothingFound")}</div>
        )}

        {branchMode
          ? branchItems.map((branch, index) => (
              <div
                key={`${branch.remote}:${branch.name}`}
                role="option"
                aria-selected={index === activeIndex}
                data-index={index}
                className={`palette__item ${index === activeIndex ? "palette__item--active" : ""}`}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => void switchBranch(branch)}
              >
                <span className="palette__icon">
                  {branch.current ? (
                    <Check size={15} />
                  ) : branch.remote ? (
                    <Cloud size={15} />
                  ) : (
                    <GitBranch size={15} />
                  )}
                </span>
                <div className="palette__main">
                  <div className="palette__title">{branch.name}</div>
                  <div className="palette__subtitle">
                    {branch.current
                      ? t("palCurrentBranch")
                      : branch.remote
                        ? t("palRemoteBranch")
                        : t("palLocalBranch")}
                  </div>
                </div>
              </div>
            ))
          : items.map((item, index) => (
              <div
                key={item.key}
                role="option"
                aria-selected={index === activeIndex}
                data-index={index}
                className={`palette__item ${index === activeIndex ? "palette__item--active" : ""}`}
                onMouseMove={() => setActiveIndex(index)}
                onClick={(e) =>
                  void runItem(
                    item,
                    e.ctrlKey || e.metaKey ? "explorer" : "ide",
                  )
                }
              >
                {item.type === "script" ? (
                  <>
                    <span className="palette__icon">
                      <TerminalSquare size={15} />
                    </span>
                    <div className="palette__main">
                      <div className="palette__title">{item.script.name}</div>
                      <div className="palette__subtitle">
                        {item.script.description || item.script.path}
                      </div>
                    </div>
                  </>
                ) : item.type === "project" ? (
                  renderProject(item.project)
                ) : item.type === "folder" ? (
                  <>
                    <span
                      className="palette__icon palette__icon--folder"
                      style={folderColorStyle(
                        resolveFolderColor(folders, item.folder.id),
                      )}
                    >
                      <FolderIcon size={15} />
                    </span>
                    <div className="palette__main">
                      <div className="palette__title">{item.folder.name}</div>
                      <div className="palette__subtitle">
                        {item.folder.parentId &&
                        folderNames.has(item.folder.parentId)
                          ? `${t("palFolderInside")} ${folderNames.get(item.folder.parentId)} · ${t("palGo")}`
                          : t("palFolderOpen")}
                      </div>
                    </div>
                  </>
                ) : item.type === "disk" ? (
                  <>
                    <span className="palette__icon">
                      <Plus size={15} />
                    </span>
                    <div className="palette__main">
                      <div className="palette__title">
                        {t("palAddProject")} «{item.name}»
                      </div>
                      <div className="palette__subtitle">
                        {t("palFoundAlias")} · {item.path}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="palette__icon">
                      {item.action === "project" ? (
                        <Plus size={15} />
                      ) : (
                        <FolderPlus size={15} />
                      )}
                    </span>
                    <div className="palette__main">
                      <div className="palette__title">
                        {item.action === "project"
                          ? t("palAddProject")
                          : t("palCreateFolder")}{" "}
                        «{item.name}»
                      </div>
                      <div className="palette__subtitle">
                        {t("palOpenForm")}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
      </div>

      <div className="palette__footer">
        {branchMode ? (
          <>
            <span>
              <kbd>Enter</kbd> {t("palSwitch")}
            </span>
            <span>
              <kbd>Esc</kbd> {t("palBackAction")}
            </span>
          </>
        ) : scriptsOnly ? (
          <span>
            <kbd>Enter</kbd> {t("palRunScript")}
          </span>
        ) : (
          <>
            <span>
              <kbd>Enter</kbd> {t("palIde")}
            </span>
            <span>
              <kbd>Ctrl</kbd>
              <kbd>Enter</kbd> {t("palExplorer")}
            </span>
            <span>
              <kbd>Ctrl</kbd>
              <kbd>T</kbd> {t("palTerminal")}
            </span>
            <span>
              <kbd>Ctrl</kbd>
              <kbd>B</kbd> {t("palBranch")}
            </span>
          </>
        )}
        {standalone ? (
          <button
            type="button"
            className="palette__brand palette__brand--button"
            onClick={() => onNavigate("/")}
          >
            {t("palOpenHangar")}
          </button>
        ) : (
          <span className="palette__brand">Hangar</span>
        )}
      </div>
    </div>
  );
};
