import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import type { MessageKey } from "@renderer/shared/i18n/messages";
import { FC, useEffect, useState } from "react";
import { Button } from "antd";
import { Copy, Info, RefreshCw } from "lucide-react";
import type { DevInfo } from "@common/api/api.types";
import { useAppNotification } from "@renderer/shared/hooks/useAppNotification";
import { useAppStore } from "@renderer/store/app.store";

type Row = [label: string, value: string];
type Group = { title: string; rows: Row[]; mono?: boolean };

const formatBytes = (bytes: number, language: "ru" | "en"): string => {
  if (bytes >= 1024 ** 3) {
    return `${(bytes / 1024 ** 3).toFixed(1)} ${language === "ru" ? "ГБ" : "GB"}`;
  }
  if (bytes >= 1024 ** 2) {
    return `${(bytes / 1024 ** 2).toFixed(1)} ${language === "ru" ? "МБ" : "MB"}`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} ${language === "ru" ? "КБ" : "KB"}`;
};

const formatUptime = (seconds: number, language: "ru" | "en"): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours
    ? `${hours} ${language === "ru" ? "ч" : "h"} ${minutes} ${language === "ru" ? "мин" : "min"}`
    : `${minutes} ${language === "ru" ? "мин" : "min"}`;
};

const formatDate = (iso: string, language: "ru" | "en"): string =>
  new Date(iso).toLocaleString(language === "ru" ? "ru-RU" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const colorGamut = (): string =>
  ["rec2020", "p3", "srgb"].find(
    (gamut) => window.matchMedia(`(color-gamut: ${gamut})`).matches,
  ) ?? "-";

const buildGroups = (
  info: DevInfo,
  theme: string,
  mica: boolean,
  t: (key: MessageKey) => string,
  language: "ru" | "en",
): Group[] => [
  {
    title: t("diApp"),
    rows: [
      [t("diVersion"), info.app.version],
      [t("diBuild"), info.app.packaged ? t("diInstalledApp") : "npm run dev"],
      [t("diBuilt"), formatDate(info.app.builtAt, language)],
      [
        t("diInstalled"),
        info.app.installedAt ? formatDate(info.app.installedAt, language) : "-",
      ],
      [t("diUptime"), formatUptime(info.app.uptime, language)],
      [t("diFile"), info.app.executable],
    ],
  },
  {
    title: t("diSystem"),
    rows: [
      [t("diOs"), info.system.name],
      [t("diPlatform"), `${info.system.platform} ${info.system.arch}`],
      [
        t("diProcessor"),
        `${info.system.cpu}, ${info.system.cores} ${t("diThreads")}`,
      ],
      [t("diMemory"), formatBytes(info.system.memory, language)],
      [t("language"), info.system.locale],
      [
        t("diScreen"),
        `${window.screen.width}×${window.screen.height}, ${t("diScale")} ${window.devicePixelRatio * 100}%`,
      ],
      [t("diGamut"), colorGamut()],
      [t("theme"), `${theme}${mica ? `, ${t("diMica")}` : ""}`],
    ],
  },
  {
    title: t("diData"),
    rows: [
      [t("projects"), String(info.data.projects)],
      [t("folders"), String(info.data.folders)],
      [t("diAliases"), String(info.data.aliases)],
      [t("diFileSize"), formatBytes(info.data.dataSize, language)],
      [t("diDataFile"), info.data.dataFile],
    ],
  },
  { title: t("diEngine"), rows: Object.entries(info.engine), mono: true },
  { title: t("diPackages"), rows: Object.entries(info.packages), mono: true },
];

const toText = (groups: Group[]): string =>
  groups
    .map((group) =>
      [
        `## ${group.title}`,
        ...group.rows.map(([label, value]) => `${label}: ${value}`),
      ].join("\n"),
    )
    .join("\n\n");

/** Сведения о сборке, системе и данных. Копируются одним текстом — для отчёта об ошибке */
export const DevInfoCard: FC = () => {
  const t = useTranslation();
  const language = useLanguage();
  const theme = useAppStore((s) => s.settings.appearance.theme);
  const mica = useAppStore((s) => s.window.mica);
  const { showSuccess } = useAppNotification();
  const [info, setInfo] = useState<DevInfo | null>(null);

  const load = (): void => {
    void window.api.dev.getInfo().then(setInfo);
  };

  useEffect(load, []);

  const groups = info ? buildGroups(info, theme, mica, t, language) : [];

  const copy = async (): Promise<void> => {
    await window.api.dev.copyText(toText(groups));
    showSuccess("dev_copy", { message: t("diCopied") });
  };

  return (
    <section className="settings-card settings-card--column glass">
      <div className="settings-card__row">
        <div className="settings-card__head">
          <Info size={18} strokeWidth={1.8} />
          <div>
            <div className="settings-card__title">{t("diInfo")}</div>
            <div className="settings-card__text">{t("diInfoHint")}</div>
          </div>
        </div>
        <div className="dev-info__actions">
          <Button icon={<RefreshCw size={14} />} onClick={load}>
            {t("diRefresh")}
          </Button>
          <Button
            icon={<Copy size={14} />}
            disabled={!info}
            onClick={() => void copy()}
          >
            {t("diCopy")}
          </Button>
        </div>
      </div>

      <div className="dev-info">
        {groups.map((group) => (
          <div
            key={group.title}
            className={`dev-info__group ${group.mono ? "dev-info__group--mono" : ""}`}
          >
            <div className="dev-info__title">{group.title}</div>
            <dl className="dev-info__list">
              {group.rows.map(([label, value]) => (
                <div key={label} className="dev-info__row">
                  <dt title={label}>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
};
