import { app } from "electron";
import { resolveLanguage } from "../../shared/utils/language";
import { SettingsStorage } from "../storage/settings.storage";

const messages = {
  ru: {
    selectFolder: "Выберите папку",
    select: "Выбрать",
    saveData: "Сохранить данные Hangar",
    loadData: "Загрузить данные Hangar",
    proposalFolder: "Выберите папку для подготовки скрипта",
    selectScript: "Выберите файл скрипта",
    scripts: "Скрипты",
    createScript: "Создать скрипт",
    script: "Скрипт",
    invalidData: "Данные приложения не прошли проверку",
    backupSaved: "Копия файла сохранена",
  },
  en: {
    selectFolder: "Choose a folder",
    select: "Select",
    saveData: "Save Hangar data",
    loadData: "Load Hangar data",
    proposalFolder: "Choose a folder to prepare the script",
    selectScript: "Choose a script file",
    scripts: "Scripts",
    createScript: "Create script",
    script: "Script",
    invalidData: "Application data did not pass validation",
    backupSaved: "Backup saved",
  },
} as const;
export function nativeText(key: keyof typeof messages.ru): string {
  return messages[
    resolveLanguage(
      SettingsStorage.get().appearance.language,
      app.getPreferredSystemLanguages(),
    )
  ][key];
}
