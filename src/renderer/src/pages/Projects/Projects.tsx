import { FC, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Folders as FoldersIcon, Inbox, Rows3 } from "lucide-react";
import { Segmented } from "antd";
import { Filters } from "@renderer/shared/components/Filters/Filters";
import { ProjectList } from "@renderer/shared/components/Project/ProjectList";
import { ProjectModal } from "@renderer/shared/components/Modals/ProjectModal";
import { ImportProjectsModal } from "@renderer/shared/components/Modals/ImportProjectsModal";
import { PageHeader } from "@renderer/shared/components/PageHeader/PageHeader";
import { AddProjectButton } from "@renderer/shared/components/AddProjectButton/AddProjectButton";
import { RefreshStatusButton } from "@renderer/shared/components/RefreshStatusButton/RefreshStatusButton";
import { ProjectDropZone } from "@renderer/shared/components/ProjectDropZone/ProjectDropZone";
import { Section } from "@renderer/shared/components/Section/Section";
import { useAppStore } from "@renderer/store/app.store";
import {
  usePageFilters,
  useUiStore,
  type ProjectsView,
} from "@renderer/store/ui.store";
import { useProjects } from "@renderer/shared/hooks/useProjects";
import { usePathAliases } from "@renderer/shared/hooks/usePathAliases";
import { useFolderTree } from "@renderer/shared/hooks/useFolderTree";
import {
  applyProjectFilters,
  matchesFolder,
} from "@renderer/shared/utils/projectFilters";
import { pluralize } from "@renderer/shared/utils/pluralize";
import { Folders } from "./components/Folders/Folders";
import { Onboarding } from "./components/Onboarding/Onboarding";
import { AddOrEditFolderModal } from "./components/Modals/AddFolderModal";
import { useFolders } from "@renderer/shared/hooks/useFolders";

export const Projects: FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { addFolder } = useFolders();
  const folders = useAppStore((s) => s.folders);
  const projects = useAppStore((s) => s.projects);
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const draggingProjectId = useUiStore((s) => s.draggingProjectId);
  const onboardingPreview = useUiStore((s) => s.onboardingPreview);
  const setOnboardingPreview = useUiStore((s) => s.setOnboardingPreview);
  const { filters, setFilters } = usePageFilters("projects");
  const { resolvePath } = usePathAliases();
  const { moveProject } = useProjects();
  const tree = useFolderTree();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const suggestion = new URLSearchParams(location.search);
  const suggestedAction = suggestion.get("create");
  const suggestedName = (suggestion.get("name") ?? "").trim().slice(0, 200);
  const suggestedPath = suggestion.get("path") ?? "";

  const isSearching = filters.search.trim().length > 0;

  const folderIds = useMemo(() => new Set(folders.map((f) => f.id)), [folders]);

  const isUnfiled = (folderId?: string): boolean =>
    !folderId || !folderIds.has(folderId);

  const unfiledProjects = useMemo(
    () => projects.filter((p) => !p.folderId || !folderIds.has(p.folderId)),
    [projects, folderIds],
  );

  const rootFolders = tree.childrenOf(undefined);

  const matchedFolders = useMemo(
    () =>
      folders
        .filter((f) => matchesFolder(f, filters.search))
        .sort((a, b) =>
          a.name.localeCompare(b.name, "ru", { sensitivity: "base" }),
        ),
    [folders, filters.search],
  );

  const visibleProjects = useMemo(
    () =>
      applyProjectFilters(
        view === "all" || isSearching ? projects : unfiledProjects,
        filters,
        resolvePath,
      ),
    [projects, unfiledProjects, filters, view, isSearching, resolvePath],
  );

  const draggedProject = projects.find((p) => p.id === draggingProjectId);
  const showUnfiledDropTarget =
    !!draggedProject && !isUnfiled(draggedProject.folderId);

  const addButton = (
    <AddProjectButton
      onAdd={() => setAddModalOpen(true)}
      onImport={() => setImportModalOpen(true)}
    />
  );

  const unfiledDropTarget = showUnfiledDropTarget && (
    <ProjectDropZone
      onDropProject={(projectId) => void moveProject(projectId, null)}
    >
      <div className="unfiled-drop-target">
        <Inbox size={16} /> Перетащите сюда, чтобы убрать проект из папки
      </div>
    </ProjectDropZone>
  );

  const renderContent = (): React.ReactNode => {
    if (onboardingPreview || (projects.length === 0 && folders.length === 0)) {
      return (
        <Onboarding
          onImport={() => setImportModalOpen(true)}
          onAdd={() => setAddModalOpen(true)}
          onAliases={() => navigate("/settings")}
          onClosePreview={
            onboardingPreview ? () => setOnboardingPreview(false) : undefined
          }
        />
      );
    }

    if (view === "all") {
      return (
        <Section title="Все проекты" count={visibleProjects.length}>
          <ProjectList
            items={visibleProjects}
            showFolder
            emptyDescription={
              isSearching
                ? `Ничего не найдено по запросу «${filters.search.trim()}»`
                : "Проектов пока нет"
            }
            emptyExtra={isSearching ? undefined : addButton}
          />
        </Section>
      );
    }

    if (isSearching) {
      const nothingFound =
        matchedFolders.length === 0 && visibleProjects.length === 0;

      return nothingFound ? (
        <ProjectList
          items={[]}
          emptyDescription={`Ничего не найдено по запросу «${filters.search.trim()}»`}
        />
      ) : (
        <>
          {matchedFolders.length > 0 && (
            <Section title="Папки" count={matchedFolders.length}>
              <Folders items={matchedFolders} showCreate={false} showPath />
            </Section>
          )}
          {visibleProjects.length > 0 && (
            <Section title="Проекты" count={visibleProjects.length}>
              {unfiledDropTarget}
              <ProjectList items={visibleProjects} showFolder />
            </Section>
          )}
        </>
      );
    }

    return (
      <>
        <Section title="Папки" count={rootFolders.length}>
          <Folders items={rootFolders} />
        </Section>
        {visibleProjects.length > 0 && (
          <Section title="Без папки" count={visibleProjects.length}>
            <ProjectList items={visibleProjects} />
          </Section>
        )}
      </>
    );
  };

  return (
    <div>
      <PageHeader
        title="Проекты"
        description={`${projects.length} ${pluralize(projects.length, ["проект", "проекта", "проектов"])} · ${folders.length} ${pluralize(folders.length, ["папка", "папки", "папок"])}`}
        extra={
          <>
            <RefreshStatusButton />
            {addButton}
          </>
        }
      />
      <Filters
        value={filters}
        onChange={setFilters}
        extra={
          <Segmented<ProjectsView>
            size="large"
            value={view}
            onChange={setView}
            options={[
              {
                value: "folders",
                label: (
                  <span className="filters__option">
                    <FoldersIcon size={15} /> По папкам
                  </span>
                ),
              },
              {
                value: "all",
                label: (
                  <span className="filters__option">
                    <Rows3 size={15} /> Все
                  </span>
                ),
              },
            ]}
          />
        }
      />
      {view === "all" && unfiledDropTarget}
      {renderContent()}
      <ProjectModal
        isOpen={addModalOpen || suggestedAction === "project"}
        defaults={
          suggestedName
            ? {
                name: suggestedName,
                ...(suggestedPath ? { path: suggestedPath } : {}),
              }
            : undefined
        }
        onClose={() => {
          setAddModalOpen(false);
          if (suggestedAction === "project")
            navigate(location.pathname, { replace: true });
        }}
      />
      <AddOrEditFolderModal
        isOpen={suggestedAction === "folder"}
        defaultName={suggestedName}
        onFinish={(values) => void addFolder(values)}
        onClose={() => {
          navigate(location.pathname, { replace: true });
        }}
      />
      <ImportProjectsModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
      />
    </div>
  );
};
