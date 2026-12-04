export const SUPPORTED_LANGUAGES = ["ru", "en"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export type LanguagePreference = Language | "system";
export const LANGUAGE_NAMES: Record<Language, string> = {
  ru: "Русский",
  en: "English",
};

export function resolveLanguage(
  preference: LanguagePreference,
  systemLocale: string | readonly string[],
): Language {
  if (SUPPORTED_LANGUAGES.some((language) => language === preference))
    return preference as Language;
  const locales =
    typeof systemLocale === "string" ? [systemLocale] : systemLocale;
  for (const locale of locales) {
    const base = locale.toLowerCase().split(/[-_]/)[0];
    const found = SUPPORTED_LANGUAGES.find((language) => language === base);
    if (found) return found;
  }
  return "en";
}
