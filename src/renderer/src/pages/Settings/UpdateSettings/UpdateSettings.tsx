import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import type { MessageKey } from "@renderer/shared/i18n/messages";
import { FC } from "react";
import { Button, Progress, Switch } from "antd";
import {
  ArrowDownToLine,
  ExternalLink,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import type { AppSettings } from "@schemas/store.schema";
import type { UpdateStatus } from "@common/api/api.types";
import { useSettings } from "@renderer/shared/hooks/useSettings";
import { useAppStore } from "@renderer/store/app.store";
import { formatRelativeTime } from "@renderer/shared/utils/relativeTime";

const describe = (
  update: UpdateStatus,
  autoCheck: boolean,
  t: (key: MessageKey) => string,
  language: "ru" | "en",
): string => {
  switch (update.state) {
    case "disabled":
      return t("upDisabled");
    case "idle":
      return autoCheck ? t("upSoon") : t("upAutoOff");
    case "checking":
      return t("upChecking");
    case "latest":
      return `${t("upLatest")} ${formatRelativeTime(update.checkedAt ?? undefined, language)}`;
    case "available":
      return update.canInstall
        ? `${t("upAvailable")} ${update.version}`
        : `${t("upAvailable")} ${update.version}. ${t("upMacManual")}`;
    case "downloading":
      return `${t("upDownloadingVersion")} ${update.version}`;
    case "ready":
      return `${t("upVersion")} ${update.version} ${t("upReady")}`;
    case "error":
      return `${t("upError")}: ${update.message}`;
  }
};

const UpdateAction: FC<{ update: UpdateStatus }> = ({ update }) => {
  const t = useTranslation();
  switch (update.state) {
    case "disabled":
      return null;
    case "available":
      return update.canInstall ? (
        <Button
          type="primary"
          icon={<ArrowDownToLine size={14} />}
          onClick={() => void window.api.updates.download()}
        >
          {t("upDownload")}
        </Button>
      ) : (
        <Button
          type="primary"
          icon={<ExternalLink size={14} />}
          href={update.releaseUrl}
          target="_blank"
        >
          {t("upDownloadPage")}
        </Button>
      );
    case "downloading":
      return <Button loading>{t("upDownloading")}</Button>;
    case "ready":
      return (
        <Button
          type="primary"
          icon={<RotateCcw size={14} />}
          onClick={() => void window.api.updates.install()}
        >
          {t("upRestart")}
        </Button>
      );
    default:
      return (
        <Button
          icon={<RefreshCw size={14} />}
          loading={update.state === "checking"}
          onClick={() => void window.api.updates.check()}
        >
          {t("upCheck")}
        </Button>
      );
  }
};

/** Статус обновлений и их настройки. Переключатели сохраняются сразу, как тема и режим разработчика */
export const UpdateSettings: FC = () => {
  const t = useTranslation();
  const language = useLanguage();
  const { settings, updateSettings } = useSettings();
  const actualUpdate = useAppStore((s) => s.update);
  const preview = useAppStore((s) => s.previewUpdate);
  const update: UpdateStatus = preview
    ? {
        state: "available",
        version: "99.0.0",
        checkedAt: null,
        canInstall: false,
        releaseUrl: "",
      }
    : actualUpdate;
  const version = useAppStore((s) => s.version);
  const nextVersion = "version" in update ? update.version : null;
  const onPrerelease = version.includes("-");
  const disabled = actualUpdate.state === "disabled";

  const setUpdates = (patch: Partial<AppSettings["updates"]>): void => {
    void updateSettings(
      { ...settings, updates: { ...settings.updates, ...patch } },
      { silent: true },
    );
  };

  return (
    <section id="updates" className="settings-card settings-card--column glass">
      <div className="settings-card__row">
        <div className="settings-card__head">
          <RefreshCw size={18} strokeWidth={1.8} />
          <div>
            <div className="settings-card__title">
              {t("upTitle")}
              <span className="settings-card__version mono">
                v{version}
                {nextVersion && <> → v{nextVersion}</>}
              </span>
            </div>
            <div className="settings-card__text">
              {preview
                ? t("upPreview")
                : describe(update, settings.updates.autoCheck, t, language)}
              {!preview &&
                (update.state === "available" || update.state === "ready") && (
                  <>
                    {" · "}
                    <a
                      href={update.releaseUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("upWhatsNew")}
                    </a>
                  </>
                )}
            </div>
          </div>
        </div>
        {preview ? (
          <Button disabled>{t("upPreviewMode")}</Button>
        ) : (
          <UpdateAction update={update} />
        )}
      </div>

      {update.state === "downloading" && (
        <Progress
          percent={update.percent}
          size="small"
          strokeColor="var(--accent)"
        />
      )}

      <div className="update-options">
        <label className="update-option">
          <Switch
            size="small"
            checked={settings.updates.autoCheck}
            disabled={disabled}
            onChange={(autoCheck) => setUpdates({ autoCheck })}
          />
          <span>
            {t("upAutoCheck")}
            <span className="update-option__hint">{t("upAutoHint")}</span>
          </span>
        </label>
        {update.canInstall && (
          <label className="update-option">
            <Switch
              size="small"
              checked={settings.updates.autoDownload}
              disabled={disabled}
              onChange={(autoDownload) => setUpdates({ autoDownload })}
            />
            <span>
              {t("upAutoDownload")}
              <span className="update-option__hint">
                {t("upAutoDownloadHint")}
              </span>
            </span>
          </label>
        )}
        <label className="update-option">
          <Switch
            size="small"
            checked={onPrerelease || settings.updates.prerelease}
            disabled={disabled || onPrerelease}
            onChange={(prerelease) => setUpdates({ prerelease })}
          />
          <span>
            {t("upEarly")}
            <span className="update-option__hint">
              {onPrerelease ? t("upPreCurrent") : t("upPreHint")}
            </span>
          </span>
        </label>
      </div>
    </section>
  );
};
