import { FC, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Empty } from "antd";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { FolderOpen, Layers, LayoutGrid, Pencil } from "lucide-react";
import { Filters } from "@renderer/shared/components/Filters/Filters";
import { ProjectList } from "@renderer/shared/components/Project/ProjectList";
import { ProjectModal } from "@renderer/shared/components/Modals/ProjectModal";
import { ImportProjectsModal } from "@renderer/shared/components/Modals/ImportProjectsModal";
import {
  PageHeader,
  type PageBreadcrumb,
} from "@renderer/shared/components/PageHeader/PageHeader";
import { AddProjectButton } from "@renderer/shared/components/AddProjectButton/AddProjectButton";
import { RefreshStatusButton } from "@renderer/shared/components/RefreshStatusButton/RefreshStatusButton";
import { Section } from "@renderer/shared/components/Section/Section";
import { AddOrEditFolderModal } from "@renderer/pages/Projects/components/Modals/AddFolderModal";
import { Folders } from "@renderer/pages/Projects/components/Folders/Folders";
import { useAppStore } from "@renderer/store/app.store";
import { usePageFilters, useUiStore } from "@renderer/store/ui.store";
import { useFolders } from "@renderer/shared/hooks/useFolders";
import { useFolderTree } from "@renderer/shared/hooks/useFolderTree";
import { usePathAliases } from "@renderer/shared/hooks/usePathAliases";
import {
  applyProjectFilters,
  matchesFolder,
} from "@renderer/shared/utils/projectFilters";
import { formatCount } from "@renderer/shared/i18n/counts";
import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";

export const FolderPage: FC = () => {
  const t = useTranslation();
  const language = useLanguage();
  const rootCrumb: PageBreadcrumb = {
    title: t("projects"),
    icon: <LayoutGrid size={13} />,
    to: "/",
  };
  const { id = "" } = useParams();
  const navigate = useNavigate();

  const folder = useAppStore((s) => s.folders.find((f) => f.id === id));
  const projects = useAppStore((s) => s.projects);
  const tree = useFolderTree();
  const { addFolder, updateFolder, openFolderInIde } = useFolders();
  const { resolvePath } = usePathAliases();
  const { filters, setFilters } = usePageFilters(`folder:${id}`);
  const setSearch = useUiStore((s) => s.setSearch);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [subfolderModalOpen, setSubfolderModalOpen] = useState(false);

  const isSearching = filters.search.trim().length > 0;
  const subfolders = tree.childrenOf(id);
  const treeProjects = tree.projectsIn(id);

  const ownProjects = useMemo(
    () => projects.filter((p) => p.folderId === id),
    [projects, id],
  );
  const visibleProjects = useMemo(
    () =>
      applyProjectFilters(
        isSearching ? treeProjects : ownProjects,
        filters,
        resolvePath,
      ),
    [isSearching, treeProjects, ownProjects, filters, resolvePath],
  );
  const matchedFolders = useMemo(
    () =>
      isSearching
        ? tree.folders.filter(
            (f) =>
              f.id !== id &&
              tree.pathOf(f.id).some((p) => p.id === id) &&
              matchesFolder(f, filters.search),
          )
        : [],
    [isSearching, tree, id, filters.search],
  );

  if (!folder) {
    return (
      <div>
        <PageHeader breadcrumbs={[rootCrumb]} title={t("folderMissing")} />
        <Empty description={t("folderDeleted")}>
          <Button type="primary" onClick={() => navigate("/")}>
            {t("folderBack")}
          </Button>
        </Empty>
      </div>
    );
  }

  const canCreateSubfolder = tree.canCreateIn(folder.id);

  const addButton = (
    <AddProjectButton
      onAdd={() => setAddModalOpen(true)}
      onImport={() => setImportModalOpen(true)}
      onCreateFolder={
        canCreateSubfolder ? () => setSubfolderModalOpen(true) : undefined
      }
    />
  );

  const breadcrumbs: PageBreadcrumb[] = [
    rootCrumb,
    ...tree.pathOf(folder.id).map((f) => ({
      title: f.name,
      icon: <FolderOpen size={13} />,
      to: f.id === folder.id ? undefined : `/folder/${f.id}`,
    })),
  ];

  const contents = [
    formatCount("project", treeProjects.length, language),
    subfolders.length ? formatCount("folder", subfolders.length, language) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const renderContent = (): React.ReactNode => {
    if (isSearching) {
      return matchedFolders.length === 0 && visibleProjects.length === 0 ? (
        <ProjectList
          items={[]}
          emptyDescription={`${t("noResultsFor")} «${filters.search.trim()}»`}
        />
      ) : (
        <>
          {matchedFolders.length > 0 && (
            <Section title={t("folders")} count={matchedFolders.length}>
              <Folders items={matchedFolders} showCreate={false} showPath />
            </Section>
          )}
          {visibleProjects.length > 0 && (
            <Section title={t("projects")} count={visibleProjects.length}>
              <ProjectList items={visibleProjects} showFolder />
            </Section>
          )}
        </>
      );
    }

    return (
      <>
        {subfolders.length > 0 && (
          <Section title={t("folders")} count={subfolders.length}>
            <Folders items={subfolders} parentId={folder.id} />
          </Section>
        )}
        {(ownProjects.length > 0 || subfolders.length === 0) && (
          <Section
            title={subfolders.length ? t("folderProjects") : t("projects")}
            count={ownProjects.length}
          >
            <ProjectList
              items={visibleProjects}
              emptyDescription={t("folderNoProjects")}
              emptyExtra={addButton}
            />
          </Section>
        )}
      </>
    );
  };

  return (
    <div>
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={folder.name}
        description={
          folder.description ? `${folder.description} · ${contents}` : contents
        }
        extra={
          <>
            <RefreshStatusButton />
            <Tooltip
              title={
                treeProjects.length
                  ? t("folderOpenAllHint")
                  : t("folderNoProjectsShort")
              }
            >
              <span className="tooltip-anchor">
                <Button
                  icon={<Layers size={14} />}
                  disabled={!treeProjects.length}
                  onClick={() => void openFolderInIde(folder.id)}
                >
                  {t("folderOpenAll")}
                </Button>
              </span>
            </Tooltip>
            <Button
              icon={<Pencil size={14} />}
              onClick={() => setEditModalOpen(true)}
            >
              {t("editProject")}
            </Button>
            {addButton}
          </>
        }
      />
      <Filters
        value={filters}
        onChange={setFilters}
        placeholder={`${t("folderSearch")} «${folder.name}»...`}
        scopeTag={{
          label: folder.name,
          icon: <FolderOpen size={12} />,
          onRemove: () => {
            setSearch("projects", filters.search);
            setSearch(`folder:${folder.id}`, "");
            navigate("/");
          },
        }}
      />
      {renderContent()}
      <ProjectModal
        isOpen={addModalOpen}
        defaults={{ folderId: folder.id }}
        onClose={() => setAddModalOpen(false)}
      />
      <ImportProjectsModal
        isOpen={importModalOpen}
        defaultFolderId={folder.id}
        onClose={() => setImportModalOpen(false)}
      />
      <AddOrEditFolderModal
        isOpen={editModalOpen}
        editModalData={folder}
        onFinish={(values) => void updateFolder(folder.id, values)}
        onClose={() => setEditModalOpen(false)}
      />
      <AddOrEditFolderModal
        isOpen={subfolderModalOpen}
        defaultParentId={folder.id}
        onFinish={(values) => void addFolder(values)}
        onClose={() => setSubfolderModalOpen(false)}
      />
    </div>
  );
};
