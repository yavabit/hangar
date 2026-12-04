import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import { FC, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, Input, Modal, Select, Spin, Typography } from "antd";
import type {
  CatalogEntry,
  CatalogEntryWithContent,
} from "@common/schemas/scriptCatalog.schema";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";

type Props = {
  open: boolean;
  platform: string;
  onClose: () => void;
  onSelect: (entry: CatalogEntryWithContent) => void;
};

export const ScriptCatalog: FC<Props> = ({
  open,
  platform,
  onClose,
  onSelect,
}) => {
  const t = useTranslation();
  const language = useLanguage();
  const [entries, setEntries] = useState<CatalogEntry[]>([]);
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const [contentError, setContentError] = useState<string | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const requestRef = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [system, setSystem] = useState(platform);
  const [category, setCategory] = useState("all");
  const [attempt, setAttempt] = useState(0);

  const openEntry = (entry: CatalogEntry): void => {
    const request = ++requestRef.current;
    setSelected(entry);
    setContent(null);
    setContentError(null);
    setContentLoading(true);
    void window.api.scripts
      .catalogContent(entry.id)
      .then((value) => {
        if (requestRef.current === request) setContent(value);
      })
      .catch((e: unknown) => {
        if (requestRef.current === request)
          setContentError(getIpcErrorMessage(e));
      })
      .finally(() => {
        if (requestRef.current === request) setContentLoading(false);
      });
  };

  const back = (): void => {
    requestRef.current++;
    setSelected(null);
    setContent(null);
  };

  useEffect(() => {
    if (!open) return;
    let active = true;
    void window.api.scripts
      .catalog()
      .then((items) => {
        if (active) setEntries(items);
      })
      .catch((e: unknown) => {
        if (active) setError(getIpcErrorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, attempt]);

  const categories = useMemo(
    () => [...new Set(entries.map((item) => item.category))].sort(),
    [entries],
  );
  const filtered = useMemo(
    () =>
      entries.filter(
        (item) =>
          (system === "all" ||
            item.platforms.includes(system as "win32" | "linux" | "darwin")) &&
          (category === "all" || item.category === category) &&
          `${item.name} ${item.description} ${item.localizations?.[language]?.name ?? ""} ${item.localizations?.[language]?.description ?? ""}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase()),
      ),
    [entries, system, category, query, language],
  );

  const localized = (item: CatalogEntry): CatalogEntry => ({
    ...item,
    ...item.localizations?.[language],
  });

  return (
    <Modal
      title={t("catTitle")}
      open={open}
      onCancel={() => {
        back();
        onClose();
      }}
      footer={
        selected ? (
          <>
            <Button onClick={back}>{t("back")}</Button>
            <Button
              type="primary"
              disabled={content === null || contentLoading}
              onClick={() => {
                if (content === null) return;
                onSelect({ ...localized(selected), content });
                back();
              }}
            >
              {t("catAdd")}
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>{t("close")}</Button>
        )
      }
      width={800}
      styles={{ body: { maxHeight: "65vh", overflowY: "auto" } }}
    >
      {loading ? (
        <Spin />
      ) : error ? (
        <Alert
          type="error"
          showIcon
          title={t("catLoadError")}
          description={
            <>
              {error}{" "}
              <Button
                type="link"
                onClick={() => {
                  setLoading(true);
                  setError(null);
                  setAttempt((value) => value + 1);
                }}
              >
                {t("retry")}
              </Button>
            </>
          }
        />
      ) : selected ? (
        <>
          <Typography.Title level={4}>
            {localized(selected).name}
          </Typography.Title>
          <Typography.Paragraph
            style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
          >
            {localized(selected).description}
          </Typography.Paragraph>
          <Alert
            type="info"
            showIcon
            title={t("catReview")}
            description={t("catReviewHint")}
          />
          {contentLoading ? (
            <Spin />
          ) : contentError ? (
            <Alert
              type="error"
              showIcon
              title={t("catScriptError")}
              description={
                <>
                  {contentError}{" "}
                  <Button type="link" onClick={() => openEntry(selected)}>
                    {t("retry")}
                  </Button>
                </>
              }
            />
          ) : (
            <pre className="script-catalog__code">
              <code>{content}</code>
            </pre>
          )}
        </>
      ) : (
        <>
          <div className="script-catalog__filters">
            <Input
              placeholder={t("catSearch")}
              aria-label={t("catSearch")}
              allowClear
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              aria-label={t("os")}
              value={system}
              onChange={setSystem}
              options={[
                { value: "all", label: t("allSystems") },
                { value: "win32", label: "Windows" },
                { value: "linux", label: "Linux" },
                { value: "darwin", label: "macOS" },
              ]}
            />
            <Select
              aria-label={t("category")}
              value={category}
              onChange={setCategory}
              options={[
                { value: "all", label: t("allCategories") },
                ...categories.map((item) => ({
                  value: item,
                  label:
                    entries.find((entry) => entry.category === item)
                      ?.localizations?.[language]?.category ?? item,
                })),
              ]}
            />
          </div>
          <div className="script-catalog__list">
            {filtered.map((item) => (
              <button
                type="button"
                className="script-catalog__item"
                key={item.id}
                onClick={() => openEntry(item)}
              >
                <strong>{localized(item).name}</strong>
                <span>{localized(item).description}</span>
                <small>
                  {localized(item).category} · {item.type.toUpperCase()} ·{" "}
                  {item.platforms
                    .map(
                      (p) =>
                        ({ win32: "Windows", linux: "Linux", darwin: "macOS" })[
                          p
                        ],
                    )
                    .join(", ")}
                </small>
              </button>
            ))}
          </div>
          {filtered.length === 0 && (
            <Typography.Paragraph type="secondary">
              {t("nothingFoundPeriod")}
            </Typography.Paragraph>
          )}
        </>
      )}
    </Modal>
  );
};
