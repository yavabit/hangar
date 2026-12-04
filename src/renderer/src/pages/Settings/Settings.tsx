import { FC, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Languages, Palette, ShieldCheck } from "lucide-react";
import { Segmented } from "antd";
import { Versions } from "@renderer/shared/components/Versions";
import { PageHeader } from "@renderer/shared/components/PageHeader/PageHeader";
import { ThemeSwitcher } from "@renderer/shared/components/ThemeSwitcher/ThemeSwitcher";
import { SettingsForm } from "./SettingsForm/SettingsForm";
import { DeveloperSettings } from "./DeveloperSettings/DeveloperSettings";
import { UpdateSettings } from "./UpdateSettings/UpdateSettings";
import { useAppStore } from "@renderer/store/app.store";
import { useSettings } from "@renderer/shared/hooks/useSettings";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";
import {
  LANGUAGE_NAMES,
  SUPPORTED_LANGUAGES,
  type LanguagePreference,
} from "@common/utils/language";

import "./Settings.scss";

export const Settings: FC = () => {
  const version = useAppStore((s) => s.version);
  const location = useLocation();
  const { settings, updateSettings } = useSettings();
  const t = useTranslation();

  useEffect(() => {
    if (location.hash === "#updates") {
      document.getElementById("updates")?.scrollIntoView({ block: "start" });
    }
  }, [location.hash, location.key]);

  return (
    <div className="settings-page">
      <PageHeader
        title={t("settings")}
        description={t("settingsDescription")}
      />

      <section className="settings-note">
        <ShieldCheck size={16} strokeWidth={1.8} />
        <span>{t("privacy")}</span>
      </section>

      <section className="settings-card glass">
        <div className="settings-card__head">
          <Languages size={18} strokeWidth={1.8} />
          <div>
            <div className="settings-card__title">{t("language")}</div>
            <div className="settings-card__text">
              {t("languageDescription")}
            </div>
          </div>
        </div>
        <Segmented
          value={settings.appearance.language}
          options={[
            { label: t("system"), value: "system" },
            ...SUPPORTED_LANGUAGES.map((language) => ({
              label: LANGUAGE_NAMES[language],
              value: language,
            })),
          ]}
          onChange={(language) =>
            void updateSettings(
              {
                ...settings,
                appearance: {
                  ...settings.appearance,
                  language: language as LanguagePreference,
                },
              },
              { silent: true },
            )
          }
        />
      </section>

      <section className="settings-card glass">
        <div className="settings-card__head">
          <Palette size={18} strokeWidth={1.8} />
          <div>
            <div className="settings-card__title">{t("appearance")}</div>
            <div className="settings-card__text">
              {t("appearanceDescription")}
            </div>
          </div>
        </div>
        <ThemeSwitcher withLabels />
      </section>

      <SettingsForm />

      <UpdateSettings />

      <DeveloperSettings />

      <footer className="settings-footer">
        <Versions />
        <div>
          <span className="settings-footer__app">Hangar v{version}</span>
        </div>
        <div>
          {t("developedBy")} <a href="https://github.com/yavabit">yavabit</a> ·{" "}
          {t("license")}{" "}
          <a href="https://github.com/yavabit/hangar/blob/master/LICENSE">
            GNU GPL v3
          </a>{" "}
          · <a href="https://github.com/yavabit/hangar">{t("repository")}</a>
        </div>
      </footer>
    </div>
  );
};
