import { FC } from "react";
import { Popconfirm } from "antd";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

export type DeleteConfirm = {
  title: ReactNode;
  description: ReactNode;
  onConfirm: () => void;
  onOpenChange?: (open: boolean) => void;
};

/** Кнопка удаления с подтверждением для панели действий */
export const DeleteAction: FC<DeleteConfirm> = ({
  title,
  description,
  onConfirm,
  onOpenChange,
}) => {
  const t = useTranslation();
  return (
    <Popconfirm
      title={title}
      description={description}
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      okText={t("delete")}
      okButtonProps={{ danger: true }}
      cancelText={t("cancel")}
    >
      <span style={{ display: "inline-flex" }}>
        <Tooltip title={t("delete")}>
          <button
            type="button"
            aria-label={t("delete")}
            className="card-action card-action--danger"
          >
            <Trash2 size={15} strokeWidth={1.9} />
          </button>
        </Tooltip>
      </span>
    </Popconfirm>
  );
};
