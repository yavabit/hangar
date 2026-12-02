import { FC } from "react";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { useAppStore } from "@renderer/store/app.store";

export const ProjectActivity: FC<{ projectId: string }> = ({ projectId }) => {
  const activity = useAppStore((state) => state.activity[projectId]);
  if (!activity) return null;
  return (
    <span className="project-activity">
      {activity.ide && (
        <Tooltip title="Открыт в IDE">
          <span className="project-activity__badge">
            <span className="project-activity__dot" />
            IDE
          </span>
        </Tooltip>
      )}
      {activity.process && (
        <Tooltip title="Найден процесс проекта">
          <span className="project-activity__badge">
            <span className="project-activity__dot" />
            Процесс
          </span>
        </Tooltip>
      )}
    </span>
  );
};
