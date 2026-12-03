import { FC, useEffect, useState } from "react";
import { Button } from "antd";
import { useUndoStore } from "@renderer/store/undo.store";
import { useAppNotification } from "@renderer/shared/hooks/useAppNotification";
import { UNDO_DURATION_MS } from "@common/utils/undoDuration";
import "./UndoBar.scss";

const UndoNotice: FC<{
  notice: { token: string; label: string; expiresAt: number };
  onUndo: () => void;
}> = ({ notice, onUndo }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = Math.max(0, notice.expiresAt - now);
  return (
    <div className="undo-bar glass">
      <span>{notice.label}</span>
      <span
        className="undo-bar__timer"
        aria-label={`Осталось ${Math.ceil(remaining / 1000)} секунд`}
      >
        {Math.ceil(remaining / 1000)} с
      </span>
      <Button type="link" onClick={onUndo}>
        Отменить
      </Button>
      <div className="undo-bar__track">
        <div
          className="undo-bar__progress"
          style={{ width: `${(remaining / UNDO_DURATION_MS) * 100}%` }}
        />
      </div>
    </div>
  );
};

export const UndoBar: FC = () => {
  const notices = useUndoStore((state) => state.notices);
  const remove = useUndoStore((state) => state.remove);
  const { showError } = useAppNotification();
  useEffect(
    () =>
      window.api.app.onUndoError((message) =>
        showError("undo-file-error", {
          message: "Не удалось переместить файл в корзину",
          description: message,
          duration: 8,
        }),
      ),
    [showError],
  );
  return (
    <div className="undo-bars" aria-live="polite">
      {notices.map((notice) => (
        <UndoNotice
          key={notice.token}
          notice={notice}
          onUndo={() => {
            void window.api.app
              .undoDeletion(notice.token)
              .then(() => remove(notice.token))
              .catch((error: unknown) => {
                remove(notice.token);
                showError("undo-error", {
                  message: "Не удалось отменить удаление",
                  description:
                    error instanceof Error ? error.message : String(error),
                  duration: 8,
                });
              });
          }}
        />
      ))}
    </div>
  );
};
