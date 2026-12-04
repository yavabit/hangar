import { FC, ReactNode, useLayoutEffect } from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import type { ThemeConfig } from "antd";
import ruRU from "antd/locale/ru_RU";
import enUS from "antd/locale/en_US";
import { useLanguage } from "@renderer/shared/hooks/useTranslation";
import type { Language } from "@common/utils/language";
import { useEffectiveTheme, type EffectiveTheme } from "./theme";

const shared: ThemeConfig["token"] = {
  fontFamily: "'Geist Variable', 'Segoe UI', system-ui, sans-serif",
  fontFamilyCode: "'Geist Mono Variable', Consolas, monospace",
  borderRadius: 10,
  borderRadiusLG: 14,
  borderRadiusSM: 7,
  colorBgLayout: "transparent",
  controlHeight: 34,
  wireframe: false,
};

/** Без цветной «подложки» под кнопками: на стекле она выглядит как грязная тень */
const button: NonNullable<ThemeConfig["components"]>["Button"] = {
  primaryShadow: "none",
  defaultShadow: "none",
  dangerShadow: "none",
};

const themes: Record<EffectiveTheme, ThemeConfig> = {
  light: {
    algorithm: antdTheme.defaultAlgorithm,
    token: {
      ...shared,
      colorPrimary: "#5150d8",
      colorText: "#141821",
      colorTextSecondary: "#5b6272",
      colorBgContainer: "rgba(255, 255, 255, 0.66)",
      colorBgElevated: "#fbfcfe",
      colorBorder: "rgba(15, 23, 42, 0.12)",
      colorBorderSecondary: "rgba(15, 23, 42, 0.07)",
      colorFillTertiary: "rgba(15, 23, 42, 0.05)",
    },
    components: {
      Button: button,
      Segmented: {
        trackBg: "rgba(15, 23, 42, 0.05)",
        itemSelectedBg: "#ffffff",
      },
      Tooltip: { colorBgSpotlight: "rgba(20, 24, 33, 0.92)" },
    },
  },
  dark: {
    algorithm: antdTheme.darkAlgorithm,
    token: {
      ...shared,
      colorPrimary: "#6f6ff0",
      colorLink: "#a5a5ff",
      colorText: "#ecedef",
      colorTextSecondary: "#9a9eaa",
      colorBgContainer: "rgba(255, 255, 255, 0.04)",
      colorBgElevated: "#1a1c23",
      colorBorder: "rgba(255, 255, 255, 0.1)",
      colorBorderSecondary: "rgba(255, 255, 255, 0.07)",
      colorFillTertiary: "rgba(255, 255, 255, 0.06)",
    },
    components: {
      Button: button,
      Segmented: {
        trackBg: "rgba(255, 255, 255, 0.05)",
        itemSelectedBg: "rgba(255, 255, 255, 0.12)",
      },
      Tooltip: { colorBgSpotlight: "rgba(38, 41, 51, 0.96)" },
    },
  },
};

const locales: Record<Language, typeof ruRU> = { ru: ruRU, en: enUS };

export const ThemeProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const theme = useEffectiveTheme();
  const language = useLanguage();

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <ConfigProvider locale={locales[language]} theme={themes[theme]}>
      {children}
    </ConfigProvider>
  );
};
