import { FC, ReactNode, useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Project } from "./Project";
import { ProjectRow } from "./ProjectRow";
import { Project as ProjectType } from "@schemas/store.schema";
import { useAppStore } from "@renderer/store/app.store";
import { useUiStore } from "@renderer/store/ui.store";
import { PROJECT_DRAG_TYPE } from "@renderer/shared/utils/dragAndDrop";
import { startDragPreview } from "@renderer/shared/utils/dragPreview";
import { EmptyState } from "../EmptyState/EmptyState";
import { ProjectModal } from "../Modals/ProjectModal";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

type ProjectListProps = {
  items: ProjectType[];
  showEmpty?: boolean;
  showFolder?: boolean;
  emptyDescription?: ReactNode;
  emptyExtra?: ReactNode;
};

/**
 * Плавная перестройка сетки при поиске и сортировке. На большом списке она дорогая:
 * framer-motion замеряет положение каждой карточки, поэтому включаем её только на небольших списках
 */
const LAYOUT_ANIMATION_LIMIT = 24;

/** Появление без прозрачности, чтобы не мигало размытие стекла; при исчезновении карточка всё равно уходит */
const itemMotion = {
  layout: true,
  initial: { scale: 0.96 },
  animate: { scale: 1 },
  exit: { opacity: 0, scale: 0.96 },
  transition: { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] as const },
};

export const ProjectList: FC<ProjectListProps> = ({
  items = [],
  showEmpty = true,
  showFolder = false,
  emptyDescription,
  emptyExtra,
}) => {
  const t = useTranslation();
  const folders = useAppStore((s) => s.folders);
  const health = useAppStore((s) => s.health);
  const layout = useUiStore((s) => s.layout);
  const draggingProjectId = useUiStore((s) => s.draggingProjectId);
  const setDraggingProjectId = useUiStore((s) => s.setDraggingProjectId);

  const [editing, setEditing] = useState<{
    id: ProjectType["id"] | null;
    open: boolean;
  }>({ id: null, open: false });
  const editingProject = items.find((p) => p.id === editing.id);

  const foldersById = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder])),
    [folders],
  );

  const handleEdit = useCallback(
    (id: ProjectType["id"]) => setEditing({ id, open: true }),
    [],
  );

  if (items.length === 0) {
    return showEmpty ? (
      <EmptyState
        title={emptyDescription ?? t("noProjectsFound")}
        actions={emptyExtra}
      />
    ) : null;
  }

  const View = layout === "list" ? ProjectRow : Project;

  const renderItem = (project: ProjectType): ReactNode => (
    <div
      className={`project-drag-wrapper ${draggingProjectId === project.id ? "project-drag-wrapper--dragging" : ""}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(PROJECT_DRAG_TYPE, project.id);
        e.dataTransfer.effectAllowed = "move";
        startDragPreview(e, e.currentTarget.firstElementChild);
        setDraggingProjectId(project.id);
      }}
      onDragEnd={() => setDraggingProjectId(null)}
    >
      <View
        item={project}
        health={health[project.id]}
        folder={
          showFolder && project.folderId
            ? foldersById.get(project.folderId)
            : undefined
        }
        onEdit={handleEdit}
      />
    </div>
  );

  return (
    <div>
      <div
        className={
          layout === "list" ? "project-list-rows glass" : "project-list-grid"
        }
      >
        {items.length <= LAYOUT_ANIMATION_LIMIT ? (
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((project) => (
              <motion.div key={project.id} {...itemMotion}>
                {renderItem(project)}
              </motion.div>
            ))}
          </AnimatePresence>
        ) : (
          items.map((project) => (
            <div key={project.id}>{renderItem(project)}</div>
          ))
        )}
      </div>
      <ProjectModal
        isOpen={editing.open && !!editingProject}
        project={editingProject}
        onClose={() => setEditing((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};
