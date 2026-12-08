import { FC } from "react";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import {
  Clock,
  Folder as FolderIcon,
  Link2,
  TriangleAlert,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { ProjectHealth } from "@common/api/api.types";
import type { Folder, Project } from "@schemas/store.schema";
import { buildTaskUrl } from "@common/utils/taskTracker";
import {
  formatFolderPath,
  resolveFolderColor,
  resolveTaskTrackerUrl,
} from "@common/utils/folderTree";
import { folderColorStyle } from "@renderer/shared/utils/folderColor";
import { useAppStore } from "@renderer/store/app.store";
import { BranchSwitcher } from "@renderer/shared/components/BranchSwitcher/BranchSwitcher";
import { GitBadge } from "@renderer/shared/components/UI/GitBadge/GitBadge";
import { useProjects } from "@renderer/shared/hooks/useProjects";
import { usePathAliases } from "@renderer/shared/hooks/usePathAliases";
import { toAliasPath } from "@common/utils/pathAliases";
import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import {
  formatDateTime,
  formatRelativeTime,
} from "@renderer/shared/utils/relativeTime";

const stop = (e: React.SyntheticEvent): void => e.stopPropagation();

/** Ссылка на папку проекта, когда проект показан вне её */
export const FolderChip: FC<{ folder: Pick<Folder, "id" | "name"> }> = ({
  folder,
}) => {
  const navigate = useNavigate();
  const folders = useAppStore((s) => s.folders);
  const path = formatFolderPath(folders, folder.id);
  const color = resolveFolderColor(folders, folder.id);

  return (
    <Tooltip title={path !== folder.name ? path : undefined}>
      <button
        type="button"
        className="folder-chip"
        style={folderColorStyle(color)}
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/folder/${folder.id}`);
        }}
        onDoubleClick={stop}
      >
        <FolderIcon size={12} strokeWidth={2} />
        <span>{folder.name}</span>
      </button>
    </Tooltip>
  );
};

/** Последнее открытие из лаунчера, а если его не было — последнее изменение файлов */
export const ProjectDate: FC<{ project: Project }> = ({ project }) => {
  const t = useTranslation();
  const language = useLanguage();
  const opened = project.lastOpenedAt;

  if (!opened && !project.lastModified) {
    return null;
  }

  return (
    <Tooltip
      title={
        <div>
          {opened && (
            <div>
              {t("openedFromHangar")}: {formatDateTime(opened, language)}
            </div>
          )}
          <div>
            {t("filesModified")}:{" "}
            {formatDateTime(project.lastModified, language) || t("unknown")}
          </div>
        </div>
      }
    >
      <span className="project-date">
        <Clock size={12} strokeWidth={2} />
        {opened
          ? `${t("opened")} ${formatRelativeTime(opened, language)}`
          : `${t("modified")} ${formatRelativeTime(project.lastModified, language)}`}
      </span>
    </Tooltip>
  );
};

export const TaskLink: FC<{ project: Project }> = ({ project }) => {
  const t = useTranslation();
  const defaultTrackerUrl = useAppStore(
    (s) => s.settings.common.taskTrackerUrl,
  );
  const folders = useAppStore((s) => s.folders);
  const trackerUrl = resolveTaskTrackerUrl(
    folders,
    project.folderId,
    defaultTrackerUrl,
  );
  const url = buildTaskUrl(trackerUrl, project.taskPath);

  if (!project.taskPath) {
    return null;
  }

  return url ? (
    <a
      className="task-link"
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={stop}
      onDoubleClick={stop}
    >
      <Link2 size={12} strokeWidth={2} />
      {project.taskPath}
    </a>
  ) : (
    <Tooltip title={t("trackerMissing")}>
      <span className="task-link task-link--disabled">
        <Link2 size={12} strokeWidth={2} />
        {project.taskPath}
      </span>
    </Tooltip>
  );
};

/** Ветка и статус git. Пока статус не проверен — скелетон */
export const GitLine: FC<{ project: Project; health?: ProjectHealth }> = ({
  project,
  health,
}) => {
  const t = useTranslation();
  if (!health) {
    return (
      <>
        <span className="skeleton" style={{ width: 72, height: 22 }} />
        <span className="skeleton" style={{ width: 34, height: 22 }} />
      </>
    );
  }

  if (!health.git) {
    return <span className="no-git">{t("noGit")}</span>;
  }

  return (
    <>
      <BranchSwitcher
        projectId={project.id}
        branch={health.git.branch}
        changes={health.git.changes}
      />
      <GitBadge git={health.git} projectId={project.id} />
    </>
  );
};

export const MissingNotice: FC<{ project: Project; onFix: () => void }> = ({
  project,
  onFix,
}) => {
  const t = useTranslation();
  const { updateProject } = useProjects();
  const { aliases } = usePathAliases();
  const choose = async (): Promise<void> => {
    const path = await window.api.fileSystem.selectFolder();
    if (path)
      await updateProject(project.id, {
        path: toAliasPath(path, aliases) ?? path,
      });
  };
  return (
    <div className="missing-notice">
      <TriangleAlert size={14} strokeWidth={2} />
      <span>{t("folderMissing")}</span>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          void choose().catch(() => undefined);
        }}
        onDoubleClick={stop}
      >
        {t("browse")}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onFix();
        }}
        onDoubleClick={stop}
      >
        {t("fixPath")}
      </button>
    </div>
  );
};
