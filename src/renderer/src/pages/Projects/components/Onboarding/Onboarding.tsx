import { FC } from "react";
import { Button } from "antd";
import { FolderSearch, Keyboard, Plus, Tag, X } from "lucide-react";
import logo from "@renderer/shared/assets/logo/logo.svg";
import { useAppStore } from "@renderer/store/app.store";
import { formatHotkey } from "@renderer/shared/utils/hotkey";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

import "./Onboarding.scss";

type OnboardingProps = {
  onImport: () => void;
  onAdd: () => void;
  onAliases: () => void;
  /** Предпросмотр из режима разработчика: данные есть, экран можно закрыть */
  onClosePreview?: () => void;
};

/** Первый запуск: проектов и папок ещё нет */
export const Onboarding: FC<OnboardingProps> = ({
  onImport,
  onAdd,
  onAliases,
  onClosePreview,
}) => {
  const t = useTranslation();
  const hotkey = useAppStore((s) => s.settings.common.globalHotkey);

  return (
    <section className="onboarding glass">
      {onClosePreview && (
        <Button
          className="onboarding__close"
          type="text"
          icon={<X size={16} />}
          onClick={onClosePreview}
        >
          {t("onboardingClose")}
        </Button>
      )}
      <img src={logo} alt="" className="onboarding__logo" />
      <h2 className="onboarding__title">{t("onboardingWelcome")}</h2>
      <p className="onboarding__text">{t("onboardingDescription")}</p>

      <div className="onboarding__steps">
        <button
          type="button"
          className="onboarding__step onboarding__step--primary"
          onClick={onImport}
        >
          <FolderSearch size={20} strokeWidth={1.8} />
          <span className="onboarding__step-title">
            {t("onboardingImport")}
          </span>
          <span className="onboarding__step-text">
            {t("onboardingImportHint")}
          </span>
        </button>
        <button type="button" className="onboarding__step" onClick={onAdd}>
          <Plus size={20} strokeWidth={1.8} />
          <span className="onboarding__step-title">{t("onboardingAdd")}</span>
          <span className="onboarding__step-text">
            {t("onboardingAddHint")}
          </span>
        </button>
        <button type="button" className="onboarding__step" onClick={onAliases}>
          <Tag size={20} strokeWidth={1.8} />
          <span className="onboarding__step-title">
            {t("onboardingAliases")}
          </span>
          <span className="onboarding__step-text">
            {t("onboardingAliasesHint")}
          </span>
        </button>
      </div>

      {hotkey && (
        <div className="onboarding__hint">
          <Keyboard size={14} />
          {t("onboardingSearch")} — <kbd>{formatHotkey(hotkey)}</kbd>
        </div>
      )}
    </section>
  );
};
