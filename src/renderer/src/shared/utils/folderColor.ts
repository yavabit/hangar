/** Цвета папок на выбор. Без цвета папка берёт цвет родителя, а на верхнем уровне — акцентный */
import type { MessageKey } from "@renderer/shared/i18n/messages";
export const FOLDER_COLORS: { value: string; label: MessageKey }[] = [
  { value: "#6366f1", label: "colorIndigo" },
  { value: "#3b82f6", label: "colorBlue" },
  { value: "#06b6d4", label: "colorCyan" },
  { value: "#10b981", label: "colorGreen" },
  { value: "#84cc16", label: "colorLime" },
  { value: "#f59e0b", label: "colorAmber" },
  { value: "#f97316", label: "colorOrange" },
  { value: "#ef4444", label: "colorRed" },
  { value: "#ec4899", label: "colorPink" },
  { value: "#a855f7", label: "colorPurple" },
  { value: "#64748b", label: "colorGray" },
];

/** CSS-переменная с цветом папки: стили берут из неё фон и цвет значка */
export const folderColorStyle = (
  color: string | undefined,
): React.CSSProperties | undefined =>
  color ? ({ "--folder-color": color } as React.CSSProperties) : undefined;
