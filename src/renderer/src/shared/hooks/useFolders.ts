import { useLanguage, useTranslation } from "./useTranslation";
import { useAppStore } from "@renderer/store/app.store";
import { useUndoStore } from "@renderer/store/undo.store";
import { useAppNotification } from "./useAppNotification";
import { foldersApi } from "../api/folders.api";
import { Folder } from "@schemas/store.schema";
import { getIpcErrorMessage } from "../utils/ipcError";
import { formatCount } from "@renderer/shared/i18n/counts";

export type FolderInput = Omit<Folder, "id">;

type UseFolderType = {
  folders: Folder[];
  addFolder: (folder: FolderInput) => Promise<void>;
  updateFolder: (id: Folder["id"], patch: Partial<Folder>) => Promise<void>;
  /** deleteContents — удалить вложенные папки и проекты, иначе они переедут на уровень выше */
  removeFolder: (id: Folder["id"], deleteContents: boolean) => Promise<void>;
  /** Перенос папки внутрь другой или, без parentId, на верхний уровень */
  moveFolder: (
    id: Folder["id"],
    parentId: Folder["id"] | undefined,
  ) => Promise<void>;
  openFolderInIde: (id: Folder["id"]) => Promise<void>;
};

export const useFolders = (): UseFolderType => {
  const t = useTranslation();
  const language = useLanguage();
  const folders = useAppStore((s) => s.folders);

  const addLocal = useAppStore((s) => s.addFolder);
  const updateLocal = useAppStore((s) => s.updateFolder);
  const removeLocal = useAppStore((s) => s.removeFolder);
  const setProjects = useAppStore((s) => s.setProjects);
  const setFolders = useAppStore((s) => s.setFolders);

  const { showSuccess, showError } = useAppNotification();

  const addFolder = async (folder: FolderInput): Promise<void> => {
    try {
      const newFolder = await foldersApi.add(folder);
      addLocal(newFolder);

      showSuccess("folder_add", {
        message: t("notifyFolderAdded"),
        description: newFolder.name,
      });
    } catch (e) {
      showError("folder_add", {
        message: t("notifyFolderAddError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  const updateFolder = async (
    id: Folder["id"],
    patch: Partial<Folder>,
  ): Promise<void> => {
    const prev = useAppStore.getState().folders;

    updateLocal(id, patch);

    try {
      await foldersApi.update(id, patch);
      showSuccess("folder_update", { message: t("notifyFolderUpdated") });
    } catch (e) {
      useAppStore.setState({ folders: prev });

      showError("folder_update", {
        message: t("notifyUpdateError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  const removeFolder = async (
    id: Folder["id"],
    deleteContents: boolean,
  ): Promise<void> => {
    const prev = useAppStore.getState().folders;

    removeLocal(id);

    try {
      const result = await foldersApi.remove(id, deleteContents);
      setFolders(result.folders);
      setProjects(result.projects);

      useUndoStore.getState().add({
        token: result.undoToken,
        label: deleteContents
          ? t("notifyFolderTreeDeleted")
          : t("notifyFolderDeleted"),
      });
    } catch (e) {
      useAppStore.setState({ folders: prev });

      showError("folder_remove", {
        message: t("notifyDeleteError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  const moveFolder = async (
    id: Folder["id"],
    parentId: Folder["id"] | undefined,
  ): Promise<void> => {
    const folder = useAppStore.getState().folders.find((f) => f.id === id);
    if (!folder || folder.parentId === parentId) {
      return;
    }

    const prev = useAppStore.getState().folders;
    updateLocal(id, { parentId });

    try {
      await foldersApi.update(id, { parentId });
      const target = prev.find((f) => f.id === parentId);
      showSuccess("folder_move", {
        message: target
          ? `${t("notifyMoved")} «${target.name}»`
          : t("notifyMovedRoot"),
        description: folder.name,
        duration: 2,
      });
    } catch (e) {
      useAppStore.setState({ folders: prev });
      showError("folder_move", {
        message: t("notifyFolderMoveError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  const openFolderInIde = async (id: Folder["id"]): Promise<void> => {
    try {
      const { opened, skipped } = await foldersApi.openInIde(id);
      showSuccess("folder_open", {
        message: `${t("notifyOpened")} ${formatCount("project", opened, language)}`,
        description: skipped ? `${t("notifyMissing")}: ${skipped}` : undefined,
        duration: 3,
      });
    } catch (e) {
      showError("folder_open", {
        message: t("notifyFolderOpenError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  return {
    folders,
    addFolder,
    updateFolder,
    removeFolder,
    moveFolder,
    openFolderInIde,
  };
};
