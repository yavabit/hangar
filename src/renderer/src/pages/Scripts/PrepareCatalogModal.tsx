import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import { FC, useEffect, useState } from "react";
import { Alert, Button, Input, Modal, Select } from "antd";
import type { Script } from "@schemas/store.schema";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";

type Platform = "win32" | "linux" | "darwin";
export const PrepareCatalogModal: FC<{
  script: Script;
  onClose: () => void;
}> = ({ script, onClose }) => {
  const t = useTranslation();
  const language = useLanguage();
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
      title={t("proposalTitle")}
      open
      onCancel={onClose}
      width={760}
      styles={{ body: { maxHeight: "65vh", overflowY: "auto" } }}
      footer={
        <>
          <Button onClick={onClose}>{t("close")}</Button>
          {!result && (
            <Button
              type="primary"
              disabled={!valid}
              loading={busy}
              onClick={() => void save()}
            >
              {t("proposalFiles")}
            </Button>
          )}
        </>
      }
    >
      {result ? (
        <Alert
          type="success"
          showIcon
          title={t("proposalDone")}
          description={
            <div>
              {t("proposalResult")}: {result}
              <p>
                {t("proposalResultHelp")}{" "}
                <a
                  href={`https://github.com/yavabit/hangar/blob/master/script-catalog/${language === "en" ? "README.en.md" : "README.md"}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("proposalInstructions")}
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
            title={t("proposalReview")}
            description={t("proposalReviewHint")}
          />
          {error && <Alert type="error" showIcon title={error} />}
          <label>
            {t("proposalId")}
            <Input
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder={t("proposalIdHint")}
              maxLength={80}
            />
          </label>
          <label>
            {t("name")}
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
            />
          </label>
          <label>
            {t("description")}
            <Input.TextArea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              autoSize={{ minRows: 2, maxRows: 4 }}
            />
          </label>
          <label>
            {t("category")}
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder={t("proposalCategoryHint")}
              maxLength={80}
            />
          </label>
          <label>
            {t("proposalSystems")}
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
          <strong>{t("proposalCode")}</strong>
          <pre className="catalog-proposal__code">
            {content || (revision ? t("proposalEmpty") : t("loading"))}
          </pre>
        </div>
      )}
    </Modal>
  );
};
