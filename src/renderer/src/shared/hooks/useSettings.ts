import { useTranslation } from "./useTranslation";
import { useAppStore } from "@renderer/store/app.store";
import { useAppNotification } from "./useAppNotification";
import { settingsApi } from "../api/settings.api";
import { getIpcErrorMessage } from "../utils/ipcError";
import type { AppSettings } from "@schemas/store.schema";

type UpdateOptions = {
  /** Без уведомления об успехе — для быстрых переключателей вроде темы */
  silent?: boolean;
};

type SettingsType = {
  settings: AppSettings;
  /** Возвращает true, если настройки сохранены */
  updateSettings: (
    input: AppSettings,
    options?: UpdateOptions,
  ) => Promise<boolean>;
};

export const useSettings = (): SettingsType => {
  const t = useTranslation();
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);

  const { showSuccess, showError, showInfo } = useAppNotification();

  const updateSettings = async (
    input: AppSettings,
    options: UpdateOptions = {},
  ): Promise<boolean> => {
    try {
      const result = await settingsApi.set(input);
      setSettings(result.settings);

      if (!options.silent) {
        showSuccess("settings_save", {
          message: t("notifySettingsSaved"),
        });
      }

      if (result.warnings.length) {
        showInfo("settings_warnings", {
          message: t("notifyAttention"),
          description: result.warnings.join("\n"),
          duration: 8,
        });
      }

      return true;
    } catch (e) {
      showError("settings_save", {
        message: t("notifySaveError"),
        description: getIpcErrorMessage(e),
      });

      return false;
    }
  };

  return {
    settings,
    updateSettings,
  };
};
