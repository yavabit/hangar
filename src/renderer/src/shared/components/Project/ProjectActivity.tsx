import { FC } from "react";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { useAppStore } from "@renderer/store/app.store";

export const ProjectActivity: FC<{ projectId: string }> = ({ projectId }) => {
  const activity = useAppStore((state) => state.activity[projectId]);
  if (!activity) return null;
  return (
    <span className="project-activity">
      {activity.ide && (
        <Tooltip title="Имя проекта совпадает с заголовком открытого окна IDE. Определение приблизительное.">
          <span className="project-activity__badge">
            <span className="project-activity__dot" />
            IDE
          </span>
        </Tooltip>
      )}
      {activity.process && (
        <Tooltip title="В аргументах запущенного процесса найден путь проекта. Некоторые процессы могут не определяться.">
          <span className="project-activity__badge">
            <span className="project-activity__dot" />
            Процесс
          </span>
        </Tooltip>
      )}
    </span>
  );
};
