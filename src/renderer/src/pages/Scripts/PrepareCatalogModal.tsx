import { FC, useEffect, useState } from "react";
import { Alert, Button, Input, Modal, Select } from "antd";
import type { Script } from "@schemas/store.schema";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";

type Platform = "win32" | "linux" | "darwin";
export const PrepareCatalogModal: FC<{
  script: Script;
  onClose: () => void;
}> = ({ script, onClose }) => {
  const [content, setContent] = useState("");
  const [revision, setRevision] = useState("");
  const [id, setId] = useState("");
  const [name, setName] = useState(script.name);
  const [description, setDescription] = useState(script.description ?? "");
  const [category, setCategory] = useState("");
  const [platforms, setPlatforms] = useState<Platform[]>(
    script.platforms ?? [],
  );
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void window.api.scripts
      .readContent(script.id)
      .then((file) => {
        if (active) {
          setContent(file.content);
          setRevision(file.revision);
        }
      })
      .catch((e: unknown) => {
        if (active) setError(getIpcErrorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [script.id]);
  const save = async (): Promise<void> => {
    setBusy(true);
    setError("");
    try {
      const path = await window.api.scripts.prepareCatalog(
        script.id,
        revision,
        { id, name, description, category, platforms },
      );
      if (path) setResult(path);
    } catch (e) {
      setError(getIpcErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const valid =
    /^[a-z0-9][a-z0-9-]{0,79}$/.test(id) &&
    name.trim().length > 0 &&
    name.trim().length <= 100 &&
    description.trim().length > 0 &&
    description.trim().length <= 500 &&
    category.trim().length > 0 &&
    category.trim().length <= 80 &&
    platforms.length > 0 &&
    !!revision;
  return (
    <Modal
      title="Подготовить скрипт для каталога"
      open
      onCancel={onClose}
      width={760}
      styles={{ body: { maxHeight: "65vh", overflowY: "auto" } }}
      footer={
        <>
          <Button onClick={onClose}>Закрыть</Button>
          {!result && (
            <Button
              type="primary"
              disabled={!valid}
              loading={busy}
              onClick={() => void save()}
            >
              Подготовить файлы
            </Button>
          )}
        </>
      }
    >
      {result ? (
        <Alert
          type="success"
          showIcon
          title="Файлы подготовлены"
          description={
            <div>
              Папка: {result}
              <p>
                Скопируйте файл скрипта и запись из entry.json в свой клон
                репозитория, проверьте изменения и создайте pull request.{" "}
                <a
                  href="https://github.com/yavabit/hangar/blob/master/script-catalog/README.md"
                  target="_blank"
                  rel="noreferrer"
                >
                  Инструкция по добавлению
                </a>
              </p>
            </div>
          }
        />
      ) : (
        <div className="catalog-proposal">
          <Alert
            type="info"
            showIcon
            title="Проверьте код перед отправкой"
            description="Удалите личные пути, токены и другие секреты. Hangar подготовит копию и запись каталога, но не отправит их автоматически."
          />
          {error && <Alert type="error" showIcon title={error} />}
          <label>
            Идентификатор (латинские буквы, цифры и дефис)
            <Input
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="например, clean-cache"
              maxLength={80}
            />
          </label>
          <label>
            Название
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
            />
          </label>
          <label>
            Описание
            <Input.TextArea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              autoSize={{ minRows: 2, maxRows: 4 }}
            />
          </label>
          <label>
            Категория
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Например, Система"
              maxLength={80}
            />
          </label>
          <label>
            Поддерживаемые системы
            <Select
              mode="multiple"
              value={platforms}
              onChange={setPlatforms}
              options={[
                { value: "win32", label: "Windows" },
                { value: "linux", label: "Linux" },
                { value: "darwin", label: "macOS" },
              ]}
            />
          </label>
          <strong>Содержимое скрипта</strong>
          <pre className="catalog-proposal__code">
            {content || (revision ? "Файл пуст" : "Загружаем…")}
          </pre>
        </div>
      )}
    </Modal>
  );
};
