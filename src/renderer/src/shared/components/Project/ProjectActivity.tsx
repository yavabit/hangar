import { FC } from "react";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { useAppStore } from "@renderer/store/app.store";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

export const ProjectActivity: FC<{ projectId: string }> = ({ projectId }) => {
  const t = useTranslation();
  const activity = useAppStore((state) => state.activity[projectId]);
  if (!activity) return null;
  return (
    <span className="project-activity">
      {activity.ide && (
        <Tooltip title={t("openedIde")}>
          <span className="project-activity__badge">
            <span className="project-activity__dot" />
            IDE
          </span>
        </Tooltip>
      )}
      {activity.process && (
        <Tooltip title={t("projectProcess")}>
          <span className="project-activity__badge">
            <span className="project-activity__dot" />
            {t("process")}
          </span>
        </Tooltip>
      )}
    </span>
  );
};
