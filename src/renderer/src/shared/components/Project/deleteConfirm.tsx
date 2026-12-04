import type { Project } from "@schemas/store.schema";
import type { DeleteConfirm } from "@renderer/shared/components/UI/DeleteAction/DeleteAction";
import type { MessageKey } from "@renderer/shared/i18n/messages";

/** Подтверждение удаления проекта: файлы на диске не трогаются */
export const getProjectDeleteConfirm = (
  item: Project,
  onConfirm: () => void,
  t: (key: MessageKey) => string,
): DeleteConfirm => ({
  title: t("projectDeleteTitle"),
  description: (
    <span>
      {t("projectRemove")} «{item.name}» {t("projectRemoveFrom")}
      <br />
      {t("projectFilesStay")}
    </span>
  ),
  onConfirm,
});
