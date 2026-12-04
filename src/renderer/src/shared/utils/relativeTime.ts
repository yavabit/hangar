import type { Language } from "@common/utils/language";

const relativeFormats = new Map<Language, Intl.RelativeTimeFormat>();
const dateFormats = new Map<Language, Intl.DateTimeFormat>();

export const formatRelativeTime = (
  timestamp?: string,
  language: Language = "ru",
): string => {
  if (!timestamp) return "-";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "-";
  let formatter = relativeFormats.get(language);
  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(language, {
      numeric: "auto",
      style: "short",
    });
    relativeFormats.set(language, formatter);
  }
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return formatter.format(0, "second");
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [Math.floor(days / 365), "year"],
    [Math.floor(days / 30), "month"],
    [Math.floor(days / 7), "week"],
    [days, "day"],
    [hours, "hour"],
    [minutes, "minute"],
  ];
  const [value, unit] = units.find(([count]) => count > 0) ?? [0, "second"];
  return formatter.format(-value, unit);
};

export const formatDateTime = (
  timestamp?: string,
  language: Language = "ru",
): string => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  let formatter = dateFormats.get(language);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeStyle: "short",
    });
    dateFormats.set(language, formatter);
  }
  return formatter.format(date);
};
