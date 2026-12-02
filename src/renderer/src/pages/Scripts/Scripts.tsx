import { FC } from "react";
import { PageHeader } from "@renderer/shared/components/PageHeader/PageHeader";
import { EmptyState } from "@renderer/shared/components/EmptyState/EmptyState";

export const Scripts: FC = () => {
  return (
    <div>
      <PageHeader
        title="Скрипты"
        description="Быстрый запуск отдельных файлов скриптов"
      />
      <div className="glass" style={{ borderRadius: "var(--radius-xl)" }}>
        <EmptyState
          title="Раздел в разработке"
          description="Здесь появится запуск отдельных файлов, например BAT, PowerShell и shell-скриптов. Команды проекта уже доступны на его карточке."
        />
      </div>
    </div>
  );
};
