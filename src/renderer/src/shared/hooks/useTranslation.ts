import { useAppStore } from "@renderer/store/app.store";
import { resolveLanguage, type Language } from "@common/utils/language";
import { messages, type MessageKey } from "@renderer/shared/i18n/messages";
import { useCallback } from "react";

export const useLanguage = (): Language => {
  const preference = useAppStore((state) => state.settings.appearance.language);
  const systemLocale = useAppStore((state) => state.systemLocale);
  return resolveLanguage(preference, systemLocale);
};

export const useTranslation = (): ((key: MessageKey) => string) => {
  const language = useLanguage();
  return useCallback((key: MessageKey) => messages[language][key], [language]);
};
