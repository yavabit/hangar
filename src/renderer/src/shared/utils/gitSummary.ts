import type { GitInfo } from "@common/api/api.types";
import { formatCount } from "@renderer/shared/i18n/counts";
import { messages } from "@renderer/shared/i18n/messages";
import type { Language } from "@common/utils/language";

export type GitTone = "behind" | "changes" | "ahead" | "clean";

export type GitSummary = {
  tone: GitTone;
  /** Короткая метка для карточки: «↑ 2», «● 3», «✓» */
  label: string;
  /** Подробности для подсказки */
  lines: string[];
};

/** Описание локального состояния репозитория для интерфейса */
export const summarizeGit = (
  git: GitInfo,
  language: Language = "ru",
): GitSummary => {
  const t = messages[language];
  const lines = [
    git.branch ? `${t.gitBranchLabel} ${git.branch}` : "Detached HEAD",
  ];

  if (git.changes) {
    lines.push(formatCount("changedFile", git.changes, language));
  }
  if (git.ahead) {
    lines.push(formatCount("unpushedCommit", git.ahead, language));
  }
  if (git.behind) {
    lines.push(
      `${t.gitBehindPrefix} ${formatCount("commit", git.behind, language)} ${t.gitBehindSuffix}`,
    );
  }
  if (!git.changes && !git.ahead && !git.behind) {
    lines.push(git.hasUpstream ? t.gitCleanTracked : t.gitCleanUntracked);
  }

  if (git.behind) {
    return { tone: "behind", label: `↓ ${git.behind}`, lines };
  }
  if (git.changes) {
    return { tone: "changes", label: `● ${git.changes}`, lines };
  }
  if (git.ahead) {
    return { tone: "ahead", label: `↑ ${git.ahead}`, lines };
  }
  return { tone: "clean", label: "✓", lines };
};
