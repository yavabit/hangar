import { FC } from "react";
import { Button, Dropdown, Space } from "antd";
import { ChevronDown, FolderPlus, FolderSearch, Plus } from "lucide-react";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

type AddProjectButtonProps = {
  onAdd: () => void;
  onImport: () => void;
  /** Пункт «Новая подпапка» — на странице папки */
  onCreateFolder?: () => void;
};

/** «Новый проект» с дополнительным пунктом «Импорт из папки» */
export const AddProjectButton: FC<AddProjectButtonProps> = ({
  onAdd,
  onImport,
  onCreateFolder,
}) => {
  const t = useTranslation();
  return (
    <Space.Compact>
      <Button
        type="primary"
        icon={<Plus size={16} strokeWidth={2.2} />}
        onClick={onAdd}
      >
        {t("newProject")}
      </Button>
      <Dropdown
        placement="bottomRight"
        menu={{
          items: [
            {
              key: "import",
              icon: <FolderSearch size={15} />,
              label: t("importFolder"),
              onClick: onImport,
            },
            ...(onCreateFolder
              ? [
                  {
                    key: "folder",
                    icon: <FolderPlus size={15} />,
                    label: t("newSubfolder"),
                    onClick: onCreateFolder,
                  },
                ]
              : []),
          ],
        }}
      >
        <Button
          type="primary"
          icon={<ChevronDown size={15} />}
          aria-label={t("addProjectMore")}
        />
      </Dropdown>
    </Space.Compact>
  );
};
