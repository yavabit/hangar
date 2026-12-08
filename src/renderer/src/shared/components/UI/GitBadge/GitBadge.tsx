import { FC, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import type { GitInfo } from "@common/api/api.types";
import { summarizeGit } from "@renderer/shared/utils/gitSummary";
import { useLanguage } from "@renderer/shared/hooks/useTranslation";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";
import { useAppNotification } from "@renderer/shared/hooks/useAppNotification";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";

import "./GitBadge.scss";

type GitBadgeProps = {
  /** undefined — ещё не проверено, null — не git-репозиторий */
  git: GitInfo | null | undefined;
  projectId?: string;
};

/** Короткий статус git: что не закоммичено, не отправлено или отстаёт */
export const GitBadge: FC<GitBadgeProps> = ({ git, projectId }) => {
  const language = useLanguage();
  const t = useTranslation();
  const { showError, showSuccess } = useAppNotification();
  const [busy, setBusy] = useState<"pull" | "push" | null>(null);
  const sync = async (action: "pull" | "push"): Promise<void> => {
    if (!projectId || busy) return;
    setBusy(action);
    try {
      await window.api.git.sync(projectId, action);
      showSuccess("git_sync", {
        message: t(action === "pull" ? "gitPullSuccess" : "gitPushSuccess"),
      });
    } catch (error) {
      showError("git_sync", {
        message: t("gitSyncError"),
        description: getIpcErrorMessage(error),
      });
    } finally {
      setBusy(null);
    }
  };
  if (git === undefined) {
    return <span className="skeleton" style={{ width: 36, height: 22 }} />;
  }

  if (!git) {
    return null;
  }

  const summary = summarizeGit(git, language);

  if (projectId && (git.ahead > 0 || git.behind > 0)) {
    return (
      <span
        className="git-badge__actions"
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        {git.behind > 0 && (
          <Tooltip title={t("gitPull")}>
            <button
              type="button"
              className="git-badge git-badge--behind git-badge--button"
              disabled={!!busy}
              onClick={() => void sync("pull")}
            >
              {busy === "pull" ? (
                <LoaderCircle size={13} className="git-badge__spinner" />
              ) : (
                `↓ ${git.behind}`
              )}
            </button>
          </Tooltip>
        )}
        {git.ahead > 0 && (
          <Tooltip title={t("gitPush")}>
            <button
              type="button"
              className="git-badge git-badge--ahead git-badge--button"
              disabled={!!busy}
              onClick={() => void sync("push")}
            >
              {busy === "push" ? (
                <LoaderCircle size={13} className="git-badge__spinner" />
              ) : (
                `↑ ${git.ahead}`
              )}
            </button>
          </Tooltip>
        )}
        {git.changes > 0 && (
          <span className="git-badge git-badge--changes">● {git.changes}</span>
        )}
      </span>
    );
  }

  return (
    <Tooltip
      title={
        <div>
          {summary.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      }
    >
      <span className={`git-badge git-badge--${summary.tone}`}>
        {summary.label}
      </span>
    </Tooltip>
  );
};
