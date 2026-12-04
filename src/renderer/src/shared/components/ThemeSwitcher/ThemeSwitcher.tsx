import { FC } from "react";
import { Segmented } from "antd";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { Monitor, Moon, Sun } from "lucide-react";
import type { ThemeMode } from "@schemas/store.schema";
import { useSettings } from "@renderer/shared/hooks/useSettings";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";
import type { MessageKey } from "@renderer/shared/i18n/messages";

const OPTIONS: {
  value: ThemeMode;
  label: MessageKey;
  icon: React.ReactNode;
}[] = [
  { value: "light", label: "light", icon: <Sun size={14} strokeWidth={2} /> },
  { value: "dark", label: "dark", icon: <Moon size={14} strokeWidth={2} /> },
  {
    value: "system",
    label: "systemTheme",
    icon: <Monitor size={14} strokeWidth={2} />,
  },
];

type ThemeSwitcherProps = {
  /** Одна кнопка, которая перебирает темы по кругу — для свёрнутого сайдбара */
  compact?: boolean;
  /** Показывать подписи рядом со значками */
  withLabels?: boolean;
};

export const ThemeSwitcher: FC<ThemeSwitcherProps> = ({
  compact = false,
  withLabels = false,
}) => {
  const { settings, updateSettings } = useSettings();
  const t = useTranslation();
  const current = settings.appearance.theme;

  const setTheme = (theme: ThemeMode): void => {
    void updateSettings(
      { ...settings, appearance: { ...settings.appearance, theme } },
      { silent: true },
    );
  };

  if (compact) {
    const index = OPTIONS.findIndex((o) => o.value === current);
    const option = OPTIONS[index];
    const next = OPTIONS[(index + 1) % OPTIONS.length];

    return (
      <Tooltip
        title={`${t("theme")}: ${t(option.label).toLowerCase()}. ${t("clickFor")}: ${t(next.label).toLowerCase()}`}
        placement="right"
      >
        <button
          type="button"
          className="sidebar__icon-button"
          aria-label={t("changeTheme")}
          onClick={() => setTheme(next.value)}
        >
          {option.icon}
        </button>
      </Tooltip>
    );
  }

  return (
    <Segmented<ThemeMode>
      block={!withLabels}
      value={current}
      onChange={setTheme}
      options={OPTIONS.map((option) => ({
        value: option.value,
        label: withLabels ? (
          t(option.label)
        ) : (
          <Tooltip title={t(option.label)}>
            <span className="theme-switcher__icon">{option.icon}</span>
          </Tooltip>
        ),
        icon: withLabels ? option.icon : undefined,
      }))}
    />
  );
};
