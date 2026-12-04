import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import { FC, ReactNode } from "react";
import { Modal, Switch } from "antd";
import {
  Bug,
  Download,
  FolderOpen,
  Image,
  Power,
  RotateCw,
  Sparkles,
  SquareTerminal,
  Trash2,
  Upload,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSettings } from "@renderer/shared/hooks/useSettings";
import { useAppNotification } from "@renderer/shared/hooks/useAppNotification";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";
import { useUiStore } from "@renderer/store/ui.store";
import { useAppStore } from "@renderer/store/app.store";
import { DevInfoCard } from "./DevInfoCard";
import { previewSplash } from "@renderer/app/splash";

type ToolProps = {
  icon: ReactNode;
  title: string;
  text: ReactNode;
  danger?: boolean;
  onClick: () => void;
};

const Tool: FC<ToolProps> = ({
  icon,
  title,
  text,
  danger = false,
  onClick,
}) => (
  <button
    type="button"
    className={`dev-tool ${danger ? "dev-tool--danger" : ""}`}
    onClick={onClick}
  >
    <span className="dev-tool__icon">{icon}</span>
    <span className="dev-tool__body">
      <span className="dev-tool__title">{title}</span>
      <span className="dev-tool__text">{text}</span>
    </span>
  </button>
);

/** Служебные инструменты: первый запуск, перенос данных, DevTools, сведения о сборке и системе */
export const DeveloperSettings: FC = () => {
  const t = useTranslation();
  const language = useLanguage();
  const navigate = useNavigate();
  const { settings, updateSettings } = useSettings();
  const { showSuccess, showError } = useAppNotification();
  const setOnboardingPreview = useUiStore((s) => s.setOnboardingPreview);
  const packaged = useAppStore((s) => s.packaged);
  const previewUpdate = useAppStore((s) => s.previewUpdate);
  const setPreviewUpdate = useAppStore((s) => s.setPreviewUpdate);
  const [modal, modalContextHolder] = Modal.useModal();

  const enabled = settings.developer.enabled;
  const relaunchText = packaged ? t("devRelaunch") : t("devReload");

  const confirmReset = (): void => {
    modal.confirm({
      title: t("devResetTitle"),
      icon: (
        <Trash2 size={22} color="var(--danger)" style={{ marginRight: 10 }} />
      ),
      content: `${t("devResetDescription")} ${relaunchText}.`,
      okText: packaged ? t("devResetRestart") : t("devErase"),
      okButtonProps: { danger: true },
      cancelText: t("cancel"),
      onOk: async () => {
        useUiStore.persist.clearStorage();
        await window.api.dev.resetData();
      },
    });
  };

  const exportData = async (): Promise<void> => {
    try {
      const path = await window.api.dev.exportData();
      if (path) {
        showSuccess("dev_export", {
          message: t("devSaved"),
          description: path,
          duration: 5,
        });
      }
    } catch (e) {
      showError("dev_export", {
        message: t("devSaveError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  const importData = async (): Promise<void> => {
    try {
      const preview = await window.api.dev.pickImport();
      if (!preview) {
        return;
      }

      const from = [
        preview.appVersion && `Hangar ${preview.appVersion}`,
        preview.exportedAt &&
          new Date(preview.exportedAt).toLocaleString(
            language === "ru" ? "ru-RU" : "en-US",
          ),
      ]
        .filter(Boolean)
        .join(", ");

      modal.confirm({
        title: t("devReplaceTitle"),
        icon: (
          <Upload size={22} color="var(--accent)" style={{ marginRight: 10 }} />
        ),
        content: (
          <div className="dev-import">
            <div>
              <b>{preview.file}</b>
              {from && <span className="dev-import__meta"> · {from}</span>}
            </div>
            <div>
              {t("devCountsProjects")}: {preview.projects},{" "}
              {t("devCountsFolders")}: {preview.folders},{" "}
              {t("devCountsAliases")}: {preview.aliases}
            </div>
            <div className="dev-import__meta">
              {t("devImportWarning")} {relaunchText}.
            </div>
          </div>
        ),
        okText: t("devReplace"),
        cancelText: t("cancel"),
        onOk: async () => {
          try {
            useUiStore.persist.clearStorage();
            await window.api.dev.applyImport();
          } catch (e) {
            showError("dev_import", {
              message: t("devLoadError"),
              description: getIpcErrorMessage(e),
            });
          }
        },
      });
    } catch (e) {
      showError("dev_import", {
        message: t("devInvalidFile"),
        description: getIpcErrorMessage(e),
        duration: 8,
      });
    }
  };

  return (
    <>
      <section className="settings-card settings-card--column glass">
        {modalContextHolder}
        <div className="settings-card__row">
          <div className="settings-card__head">
            <SquareTerminal size={18} strokeWidth={1.8} />
            <div>
              <div className="settings-card__title">{t("devMode")}</div>
              <div className="settings-card__text">{t("devModeHint")}</div>
            </div>
          </div>
          <Switch
            checked={enabled}
            onChange={(value) => {
              if (!value) setPreviewUpdate(false);
              void updateSettings(
                { ...settings, developer: { enabled: value } },
                { silent: true },
              );
            }}
          />
        </div>

        {enabled && (
          <div className="dev-tools">
            <Tool
              icon={<Download size={16} />}
              title={t("devExport")}
              text={t("devExportHint")}
              onClick={() => void exportData()}
            />
            <Tool
              icon={<Upload size={16} />}
              title={t("devImport")}
              text={t("devImportHint")}
              onClick={() => void importData()}
            />
            <Tool
              icon={<Sparkles size={16} />}
              title={t("devWelcome")}
              text={t("devWelcomeHint")}
              onClick={() => {
                setOnboardingPreview(true);
                navigate("/");
              }}
            />
            <Tool
              icon={<Image size={16} />}
              title={t("devSplash")}
              text={t("devSplashHint")}
              onClick={previewSplash}
            />
            <Tool
              icon={<Download size={16} />}
              title={previewUpdate ? t("devHideUpdate") : t("devShowUpdate")}
              text={t("devUpdateHint")}
              onClick={() => setPreviewUpdate(!previewUpdate)}
            />
            <Tool
              icon={<RotateCw size={16} />}
              title={t("devReloadUi")}
              text={t("devReloadHint")}
              onClick={() => window.location.reload()}
            />
            <Tool
              icon={<Bug size={16} />}
              title={t("devTools")}
              text={t("devToolsHint")}
              onClick={() => void window.api.dev.openDevTools()}
            />
            <Tool
              icon={<FolderOpen size={16} />}
              title={t("devDataFolder")}
              text={t("devDataFolderHint")}
              onClick={() => void window.api.dev.openDataFolder()}
            />
            <Tool
              icon={<Power size={16} />}
              title={t("devRestartApp")}
              text={packaged ? t("devRestartHint") : t("devRestartDevHint")}
              onClick={() => void window.api.dev.relaunch()}
            />
            <Tool
              icon={<Trash2 size={16} />}
              title={t("devEraseAll")}
              text={t("devEraseHint")}
              danger
              onClick={confirmReset}
            />
          </div>
        )}
      </section>

      {enabled && <DevInfoCard />}
    </>
  );
};
