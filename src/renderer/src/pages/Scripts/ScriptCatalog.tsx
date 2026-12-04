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
          `${item.name} ${item.description}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase()),
      ),
    [entries, system, category, query],
  );

  return (
    <Modal
      title="Каталог скриптов"
      open={open}
      onCancel={() => {
        back();
        onClose();
      }}
      footer={
        selected ? (
          <>
            <Button onClick={back}>Назад</Button>
            <Button
              type="primary"
              disabled={content === null || contentLoading}
              onClick={() => {
                if (content === null) return;
                onSelect({ ...selected, content });
                back();
              }}
            >
              Добавить в мои скрипты
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>Закрыть</Button>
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
          title="Не удалось загрузить каталог с GitHub"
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
                Повторить
              </Button>
            </>
          }
        />
      ) : selected ? (
        <>
          <Typography.Title level={4}>{selected.name}</Typography.Title>
          <Typography.Paragraph
            style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
          >
            {selected.description}
          </Typography.Paragraph>
          <Alert
            type="info"
            showIcon
            title="Проверьте код перед добавлением"
            description="Hangar создаст локальную копию. Скрипт не будет запущен автоматически."
          />
          {contentLoading ? (
            <Spin />
          ) : contentError ? (
            <Alert
              type="error"
              showIcon
              title="Не удалось загрузить скрипт"
              description={
                <>
                  {contentError}{" "}
                  <Button type="link" onClick={() => openEntry(selected)}>
                    Повторить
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
              placeholder="Поиск в каталоге"
              aria-label="Поиск в каталоге"
              allowClear
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              aria-label="Операционная система"
              value={system}
              onChange={setSystem}
              options={[
                { value: "all", label: "Все системы" },
                { value: "win32", label: "Windows" },
                { value: "linux", label: "Linux" },
                { value: "darwin", label: "macOS" },
              ]}
            />
            <Select
              aria-label="Категория"
              value={category}
              onChange={setCategory}
              options={[
                { value: "all", label: "Все категории" },
                ...categories.map((item) => ({ value: item, label: item })),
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
                <strong>{item.name}</strong>
                <span>{item.description}</span>
                <small>
                  {item.category} · {item.type.toUpperCase()} ·{" "}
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
              Ничего не найдено.
            </Typography.Paragraph>
          )}
        </>
      )}
    </Modal>
  );
};
