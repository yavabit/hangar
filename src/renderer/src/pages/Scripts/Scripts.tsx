import { FC, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Select,
  Segmented,
  Space,
  Switch,
  Typography,
} from "antd";
import {
  FileCode2,
  FolderOpen,
  Pencil,
  Play,
  Plus,
  Trash2,
  Store,
  Copy,
} from "lucide-react";
import type { Script } from "@schemas/store.schema";
import { PageHeader } from "@renderer/shared/components/PageHeader/PageHeader";
import { EmptyState } from "@renderer/shared/components/EmptyState/EmptyState";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";
import { useAppStore } from "@renderer/store/app.store";
import { useUndoStore } from "@renderer/store/undo.store";
import { CardShell } from "@renderer/shared/components/UI/CardShell/CardShell";
import { CardAction } from "@renderer/shared/components/UI/CardAction/CardAction";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { useAppNotification } from "@renderer/shared/hooks/useAppNotification";
import { ScriptEditor } from "./ScriptEditor";
import { ScriptParameters } from "./ScriptParameters";
import { ScriptCatalog } from "./ScriptCatalog";
import { ScriptChains } from "./ScriptChains";
import { PrepareCatalogModal } from "./PrepareCatalogModal";
import type { CatalogEntry } from "@common/schemas/scriptCatalog.schema";
import { getScriptPlatforms } from "./scriptPlatforms";
import "./Scripts.scss";

type ScriptForm = Omit<Script, "id">;
type EditorState = {
  script: Script;
  content: string;
  original: string;
  revision: string;
  bom: boolean;
  isNew: boolean;
  crlf: boolean;
  scriptType: string;
  defaultDirectory: string;
};

const parentPath = (path: string): string => {
  const parent = path.replace(/[\\/][^\\/]+$/, "");
  if (/^[a-z]:$/i.test(parent)) return `${parent}\\`;
  return parent || "/";
};

const platformOptions = [
  { value: "win32", label: "Windows" },
  { value: "linux", label: "Linux" },
  { value: "darwin", label: "macOS" },
] as const;

const catalogStatusText = {
  match: "Совпадает с добавленной версией из каталога",
  modified: "Изменён относительно версии из каталога",
  unavailable: "Не удалось проверить файл скрипта",
  unknown: "Исходный отпечаток не сохранился",
  checking: "Проверяем содержимое",
} as const;

export const Scripts: FC = () => {
  const platform = useAppStore((state) => state.window.platform);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<
    Record<string, "match" | "modified" | "unavailable" | "unknown">
  >({});
  const [runningScripts, setRunningScripts] = useState<string[]>([]);
  const [editing, setEditing] = useState<Script | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<"scripts" | "chains">("scripts");
  const [extension, setExtension] = useState("all");
  const [sort, setSort] = useState("recent");
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [proposal, setProposal] = useState<Script | null>(null);
  const [catalogEntries, setCatalogEntries] = useState<CatalogEntry[]>([]);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [form] = Form.useForm<ScriptForm>();
  const [modal, context] = Modal.useModal();
  const { showSuccess } = useAppNotification();

  const needsCatalogPlatforms = scripts.some(
    (script) => script.catalogId && script.platforms === undefined,
  );

  useEffect(() => {
    if (!needsCatalogPlatforms) return;
    let active = true;
    void window.api.scripts
      .catalog()
      .then((entries) => {
        if (active) setCatalogEntries(entries);
      })
      .catch(() => {
        if (active) setCatalogEntries([]);
      });
    return () => {
      active = false;
    };
  }, [needsCatalogPlatforms]);

  const catalogPlatforms = (script: Script): Script["platforms"] => {
    return getScriptPlatforms(script, catalogEntries);
  };

  const filteredScripts = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return scripts
      .filter((script) => {
        const matchesType =
          extension === "all" ||
          script.path.toLowerCase().endsWith(`.${extension}`);
        return (
          matchesType &&
          [
            script.name,
            script.description,
            script.path,
            script.workingDirectory,
          ].some((value) => value?.toLocaleLowerCase().includes(search))
        );
      })
      .sort((a, b) =>
        sort === "recent"
          ? (Date.parse(b.lastRunAt ?? "") || 0) -
              (Date.parse(a.lastRunAt ?? "") || 0) ||
            a.name.localeCompare(b.name, "ru")
          : a.name.localeCompare(b.name, "ru"),
      );
  }, [scripts, query, extension, sort]);

  useEffect(() => {
    let active = true;
    const unsubscribe = window.api.scripts.onChanged((items) =>
      setScripts(items),
    );
    const unsubscribeRunning = window.api.scripts.onRunning(setRunningScripts);
    void window.api.scripts
      .getRunning()
      .then((items) => {
        if (active) setRunningScripts(items);
      })
      .catch((e: unknown) => {
        if (active) setError(getIpcErrorMessage(e));
      });
    void window.api.scripts
      .getAll()
      .then((items) => {
        if (active) setScripts(items);
      })
      .catch((e: unknown) => {
        if (active) setError(getIpcErrorMessage(e));
      });
    return () => {
      active = false;
      unsubscribe();
      unsubscribeRunning();
    };
  }, []);

  useEffect(() => {
    let active = true;
    let request = 0;
    const refresh = (): void => {
      const current = ++request;
      void window.api.scripts
        .catalogStatus()
        .then((statuses) => {
          if (active && current === request) setCatalogStatus(statuses);
        })
        .catch(() => {
          if (active && current === request)
            setCatalogStatus(
              Object.fromEntries(
                scripts
                  .filter((script) => script.catalogId)
                  .map((script) => [script.id, "unavailable"]),
              ),
            );
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [scripts]);

  const chooseFile = async (): Promise<void> => {
    try {
      const path = await window.api.scripts.selectFile();
      if (!path) return;
      form.setFieldValue("path", path);
      if (!form.getFieldValue("workingDirectory"))
        form.setFieldValue("workingDirectory", parentPath(path));
      if (!form.getFieldValue("name"))
        form.setFieldValue(
          "name",
          path
            .split(/[\\/]/)
            .pop()
            ?.replace(/\.[^.]+$/, ""),
        );
    } catch (e) {
      setError(getIpcErrorMessage(e));
    }
  };

  const save = async (runAfter = false): Promise<void> => {
    let values: ScriptForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    setBusy(true);
    try {
      const id =
        editing && editing !== "new" ? editing.id : crypto.randomUUID();
      setScripts(await window.api.scripts.save({ id, ...values }));
      setEditing(null);
      setError(null);
      if (runAfter) await window.api.scripts.run(id);
    } catch (e) {
      setError(getIpcErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const act = async (action: () => Promise<unknown>): Promise<void> => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(getIpcErrorMessage(e));
    }
  };

  const removeScript = async (id: string, trashFile = false): Promise<void> => {
    const result = await window.api.scripts.remove(id, trashFile);
    setScripts(result.scripts);
    useUndoStore.getState().add({
      token: result.undoToken,
      label: trashFile ? "Скрипт будет перемещён в корзину" : "Скрипт удалён",
    });
  };

  const edit = (script: Script | "new"): void => {
    setError(null);
    form.resetFields();
    if (script !== "new")
      form.setFieldsValue({ ...script, platforms: catalogPlatforms(script) });
    setEditing(script);
  };

  const openEditor = async (script: Script): Promise<void> => {
    setError(null);
    try {
      const file = await window.api.scripts.readContent(script.id);
      const content = file.content.replace(/\r\n/g, "\n");
      setEditor({
        script,
        ...file,
        content,
        original: content,
        crlf: file.content.includes("\r\n"),
        isNew: false,
        scriptType: script.path.split(".").pop()?.toLowerCase() || "sh",
        defaultDirectory: "",
      });
      setEditorError(null);
    } catch (e) {
      setError(getIpcErrorMessage(e));
    }
  };

  const createScript = async (): Promise<void> => {
    setError(null);
    try {
      const directory = await window.api.scripts.defaultDirectory();
      setEditor({
        script: {
          id: crypto.randomUUID(),
          name: "",
          path: "",
          workingDirectory: directory,
        },
        content: "",
        original: "",
        revision: "",
        bom: false,
        crlf: platform === "win32",
        isNew: true,
        scriptType: platform === "win32" ? "bat" : "sh",
        defaultDirectory: directory,
      });
      setEditorError(null);
    } catch (e) {
      setError(getIpcErrorMessage(e));
    }
  };

  const closeEditor = (): void => {
    if (editor && editor.content !== editor.original) {
      modal.confirm({
        title: "Закрыть редактор?",
        content: "Несохранённые изменения будут потеряны.",
        okText: "Закрыть",
        cancelText: "Отмена",
        onOk: () => setEditor(null),
      });
    } else setEditor(null);
  };

  const saveEditor = async (runAfter = false): Promise<void> => {
    if (!editor) return;
    setBusy(true);
    setEditorError(null);
    try {
      const content = editor.crlf
        ? editor.content.replace(/\n/g, "\r\n")
        : editor.content;
      if (editor.isNew) {
        const name = editor.script.name.trim();
        if (!name) throw new Error("Введите название скрипта");
        const safeName = name
          .replace(/[\\/:*?"<>|]/g, "_")
          .replace(/[. ]+$/, "");
        if (!safeName) throw new Error("Введите корректное название скрипта");
        const separator = editor.defaultDirectory.includes("\\") ? "\\" : "/";
        const path =
          editor.script.path ||
          `${editor.defaultDirectory}${separator}${safeName}.${editor.scriptType}`;
        const finalPath = /\.(bat|cmd|ps1|sh)$/i.test(path)
          ? path.replace(/\.(bat|cmd|ps1|sh)$/i, `.${editor.scriptType}`)
          : `${path}.${editor.scriptType}`;
        setScripts(
          await window.api.scripts.createFile(
            {
              ...editor.script,
              name,
              path: finalPath,
              workingDirectory:
                editor.script.workingDirectory || parentPath(finalPath),
            },
            content,
          ),
        );
      } else {
        await window.api.scripts.writeContent(
          editor.script.id,
          content,
          editor.revision,
          editor.bom,
        );
        setScripts(await window.api.scripts.getAll());
      }
      setEditor(null);
      if (runAfter && editor.isNew)
        await window.api.scripts
          .run(editor.script.id)
          .catch((e: unknown) => setError(getIpcErrorMessage(e)));
    } catch (e) {
      setEditorError(getIpcErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="scripts-page">
      {context}
      <PageHeader
        title="Скрипты"
        description="Запуск отдельных файлов скриптов"
      />
      <Segmented
        aria-label="Раздел скриптов"
        value={section}
        onChange={(value) => setSection(value as "scripts" | "chains")}
        options={[
          { label: "Скрипты", value: "scripts" },
          { label: "Цепочки", value: "chains" },
        ]}
      />
      <div hidden={section !== "chains"}>
        <ScriptChains
          scripts={scripts}
          onOpenScript={(script) => {
            setQuery(script.name);
            setExtension("all");
            setSection("scripts");
          }}
        />
      </div>
      <div hidden={section !== "scripts"}>
        <div className="scripts-page__toolbar">
          <Input.Search
            allowClear
            placeholder="Поиск скриптов"
            aria-label="Поиск скриптов"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Select
            aria-label="Тип скрипта"
            value={extension}
            onChange={setExtension}
            options={[
              { value: "all", label: "Все типы" },
              ...["bat", "cmd", "ps1", "sh"].map((value) => ({
                value,
                label: value.toUpperCase(),
              })),
            ]}
          />
          <Select
            aria-label="Сортировка"
            value={sort}
            onChange={setSort}
            options={[
              { value: "recent", label: "Недавно запущенные" },
              { value: "name", label: "По названию" },
            ]}
          />
        </div>
        <div className="scripts-page__actions">
          <Button
            icon={<FileCode2 size={15} />}
            onClick={() => void createScript()}
          >
            Создать скрипт
          </Button>
          <Button
            icon={<Store size={15} />}
            onClick={() => setCatalogOpen(true)}
          >
            Каталог скриптов
          </Button>
          <Button
            type="primary"
            icon={<Plus size={15} />}
            onClick={() => edit("new")}
          >
            Добавить скрипт
          </Button>
        </div>
        {error && (
          <Alert
            type="error"
            showIcon
            title={error}
            closable
            onClose={() => setError(null)}
          />
        )}
        {!scripts.length ? (
          <div className="glass scripts-page__empty">
            <EmptyState
              title="Скриптов пока нет"
              description="Добавьте существующий файл BAT, CMD, PowerShell или shell-скрипт."
            />
          </div>
        ) : (
          <div className="scripts-page__grid">
            {filteredScripts.map((script) => (
              <CardShell
                className="scripts-page__card"
                key={script.id}
                actions={
                  <>
                    <CardAction
                      title="Запустить"
                      icon={<Play size={15} />}
                      variant="primary"
                      onClick={() =>
                        void act(() => window.api.scripts.run(script.id))
                      }
                    />
                    <CardAction
                      title="Копировать содержимое"
                      icon={<Copy size={15} />}
                      onClick={() =>
                        void act(async () => {
                          await window.api.scripts.copyContent(script.id);
                          showSuccess("script_copied", {
                            message: "Скрипт скопирован",
                            duration: 2,
                          });
                        })
                      }
                    />
                    {(!script.catalogId ||
                      catalogStatus[script.id] === "modified" ||
                      catalogStatus[script.id] === "unknown") && (
                      <CardAction
                        title="Предложить в каталог"
                        icon={<Store size={15} />}
                        onClick={() => setProposal(script)}
                      />
                    )}
                    <CardAction
                      title="Редактировать содержимое"
                      icon={<FileCode2 size={15} />}
                      onClick={() => void openEditor(script)}
                    />
                    <CardAction
                      title="Редактировать свойства"
                      icon={<Pencil size={15} />}
                      onClick={() => edit(script)}
                    />
                    <CardAction
                      title="Удалить"
                      icon={<Trash2 size={15} />}
                      variant="danger"
                      onClick={() => {
                        const confirmation = modal.confirm({
                          title: `Удалить «${script.name}»?`,
                          width: 520,
                          content:
                            "Удалить только запись или также переместить файл в корзину?",
                          footer: (
                            <div className="scripts-page__delete-actions">
                              <Button onClick={() => confirmation.destroy()}>
                                Отмена
                              </Button>
                              <Button
                                danger
                                onClick={() => {
                                  confirmation.destroy();
                                  void act(() => removeScript(script.id));
                                }}
                              >
                                Только запись
                              </Button>
                              <Button
                                danger
                                type="primary"
                                onClick={() => {
                                  confirmation.destroy();
                                  void act(() => removeScript(script.id, true));
                                }}
                              >
                                Удалить запись и файл
                              </Button>
                            </div>
                          ),
                        });
                      }}
                    />
                  </>
                }
              >
                <div className="scripts-page__title">
                  <span className="scripts-page__name" title={script.name}>
                    {script.name}
                  </span>
                  {script.catalogId && (
                    <Tooltip
                      title={
                        catalogStatusText[
                          catalogStatus[script.id] ?? "checking"
                        ]
                      }
                    >
                      <span
                        className={`scripts-page__catalog-mark scripts-page__catalog-mark--${catalogStatus[script.id] ?? "checking"}`}
                      >
                        <Store size={14} aria-label="Из каталога" />
                      </span>
                    </Tooltip>
                  )}
                  {runningScripts.includes(script.id) && (
                    <span className="scripts-page__running">
                      <span /> Выполняется
                    </span>
                  )}
                </div>
                <div className="scripts-page__badges">
                  <span className="scripts-page__type">
                    {script.path.split(".").pop()?.toUpperCase() || "СКРИПТ"}
                  </span>
                  {catalogPlatforms(script)?.length ? (
                    catalogPlatforms(script)?.map((value) => (
                      <span
                        key={value}
                        className="scripts-page__type scripts-page__type--platform"
                        title={
                          script.platforms === undefined
                            ? "По текущей записи каталога"
                            : undefined
                        }
                      >
                        {
                          platformOptions.find(
                            (option) => option.value === value,
                          )?.label
                        }
                      </span>
                    ))
                  ) : (
                    <span className="scripts-page__type scripts-page__type--platform">
                      Система не указана
                    </span>
                  )}
                </div>
                {script.description && (
                  <p title={script.description}>{script.description}</p>
                )}
                <div className="scripts-page__paths">
                  <button
                    type="button"
                    className="scripts-page__path-row scripts-page__path-row--link"
                    title={`Открыть папку файла: ${script.path}`}
                    onClick={() =>
                      void act(() => window.api.scripts.openFolder(script.id))
                    }
                  >
                    <FileCode2 size={14} />
                    <span>{script.path}</span>
                  </button>
                  <div
                    className="scripts-page__path-row"
                    title={`Рабочая папка: ${script.workingDirectory}`}
                  >
                    <FolderOpen size={14} />
                    <span>{script.workingDirectory}</span>
                  </div>
                </div>
                <Typography.Text
                  type="secondary"
                  className="scripts-page__last-run"
                >
                  {script.lastRunAt
                    ? `Запущен: ${new Date(script.lastRunAt).toLocaleString("ru-RU")}`
                    : "Ещё не запускался"}
                </Typography.Text>
              </CardShell>
            ))}
          </div>
        )}
        {scripts.length > 0 && filteredScripts.length === 0 && (
          <EmptyState
            title="Ничего не найдено"
            description="Попробуйте изменить поиск или фильтр."
          />
        )}
      </div>
      {catalogOpen && (
        <ScriptCatalog
          open={catalogOpen}
          platform={platform}
          onClose={() => setCatalogOpen(false)}
          onSelect={(entry) => {
            setCatalogOpen(false);
            setError(null);
            void window.api.scripts
              .defaultDirectory()
              .then((directory) => {
                setEditor({
                  script: {
                    id: crypto.randomUUID(),
                    name: entry.name,
                    description: entry.description,
                    catalogId: entry.id,
                    catalogSourceSha256: entry.sha256,
                    platforms: entry.platforms,
                    path: "",
                    workingDirectory: directory,
                  },
                  content: entry.content,
                  original: "",
                  revision: "",
                  bom: false,
                  isNew: true,
                  crlf: platform === "win32",
                  scriptType: entry.type,
                  defaultDirectory: directory,
                });
                setEditorError(null);
              })
              .catch((e: unknown) => setError(getIpcErrorMessage(e)));
          }}
        />
      )}
      {proposal && (
        <PrepareCatalogModal
          script={proposal}
          onClose={() => setProposal(null)}
        />
      )}
      <Modal
        title={editor?.isNew ? "Создать скрипт" : "Редактировать содержимое"}
        open={editor !== null}
        onCancel={closeEditor}
        onOk={() => void saveEditor()}
        okText="Сохранить"
        cancelText="Отмена"
        confirmLoading={busy}
        footer={
          editor?.isNew ? (
            <>
              <Button onClick={closeEditor}>Отмена</Button>
              <Button loading={busy} onClick={() => void saveEditor()}>
                Сохранить
              </Button>
              <Button
                type="primary"
                loading={busy}
                onClick={() => void saveEditor(true)}
              >
                Сохранить и запустить
              </Button>
            </>
          ) : undefined
        }
        width={800}
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
        destroyOnHidden
      >
        {editorError && (
          <Alert
            type="error"
            showIcon
            title={editorError}
            style={{ marginBottom: 12 }}
          />
        )}
        {editor && (
          <>
            {editor.isNew && (
              <Form layout="vertical">
                <Form.Item label="Название" required>
                  <Input
                    value={editor.script.name}
                    onChange={(event) =>
                      setEditor({
                        ...editor,
                        script: { ...editor.script, name: event.target.value },
                      })
                    }
                  />
                </Form.Item>
                <Form.Item label="Описание">
                  <Input.TextArea
                    value={editor.script.description || ""}
                    autoSize={{ minRows: 1, maxRows: 3 }}
                    onChange={(event) =>
                      setEditor({
                        ...editor,
                        script: {
                          ...editor.script,
                          description: event.target.value,
                        },
                      })
                    }
                  />
                </Form.Item>
                <Form.Item label="Тип скрипта">
                  <Select
                    value={editor.scriptType}
                    options={(platform === "win32"
                      ? ["bat", "cmd", "ps1", "sh"]
                      : ["sh"]
                    ).map((value) => ({ value, label: value.toUpperCase() }))}
                    onChange={(scriptType) =>
                      setEditor({
                        ...editor,
                        scriptType,
                        script: {
                          ...editor.script,
                          path: !editor.script.path
                            ? ""
                            : /\.(bat|cmd|ps1|sh)$/i.test(editor.script.path)
                              ? editor.script.path.replace(
                                  /\.(bat|cmd|ps1|sh)$/i,
                                  `.${scriptType}`,
                                )
                              : `${editor.script.path}.${scriptType}`,
                        },
                      })
                    }
                  />
                </Form.Item>
                <Form.Item
                  label="Операционные системы"
                  extra="Укажите системы, для которых предназначен скрипт."
                >
                  <Select
                    mode="multiple"
                    placeholder="Не указаны"
                    value={editor.script.platforms ?? []}
                    options={platformOptions.map((item) => ({ ...item }))}
                    onChange={(platforms) =>
                      setEditor({
                        ...editor,
                        script: { ...editor.script, platforms },
                      })
                    }
                  />
                </Form.Item>
                <Form.Item
                  label="Файл"
                  extra={`Необязательно. По умолчанию: ${editor.defaultDirectory}`}
                >
                  <Space.Compact block>
                    <Input
                      value={editor.script.path}
                      placeholder="Путь по умолчанию"
                      onChange={(event) => {
                        const path = event.target.value;
                        const type = path
                          .match(/\.(bat|cmd|ps1|sh)$/i)?.[1]
                          .toLowerCase();
                        setEditor({
                          ...editor,
                          scriptType: type || editor.scriptType,
                          script: {
                            ...editor.script,
                            path,
                          },
                        });
                      }}
                    />
                    <Button
                      onClick={() => {
                        void window.api.scripts
                          .selectNewFile(editor.scriptType)
                          .then((path) => {
                            if (!path) return;
                            const type = path
                              .match(/\.(bat|cmd|ps1|sh)$/i)?.[1]
                              .toLowerCase();
                            setEditor({
                              ...editor,
                              scriptType: type || editor.scriptType,
                              script: {
                                ...editor.script,
                                path,
                                workingDirectory: parentPath(path),
                                name:
                                  editor.script.name ||
                                  path
                                    .split(/[\\/]/)
                                    .pop()
                                    ?.replace(/\.[^.]+$/, "") ||
                                  "",
                              },
                            });
                          })
                          .catch((e: unknown) =>
                            setEditorError(getIpcErrorMessage(e)),
                          );
                      }}
                    >
                      Обзор
                    </Button>
                  </Space.Compact>
                </Form.Item>
                <Form.Item label="Рабочая папка">
                  <Space.Compact block>
                    <Input
                      value={editor.script.workingDirectory}
                      onChange={(event) =>
                        setEditor({
                          ...editor,
                          script: {
                            ...editor.script,
                            workingDirectory: event.target.value,
                          },
                        })
                      }
                    />
                    <Button
                      onClick={() => {
                        void window.api.fileSystem
                          .selectFolder(editor.script.workingDirectory)
                          .then((path) => {
                            if (path)
                              setEditor({
                                ...editor,
                                script: {
                                  ...editor.script,
                                  workingDirectory: path,
                                },
                              });
                          })
                          .catch((e: unknown) =>
                            setEditorError(getIpcErrorMessage(e)),
                          );
                      }}
                    >
                      Обзор
                    </Button>
                  </Space.Compact>
                </Form.Item>
                <Form.Item label="Параметры">
                  <ScriptParameters
                    value={editor.script.parameters}
                    onChange={(parameters) =>
                      setEditor({
                        ...editor,
                        script: { ...editor.script, parameters },
                      })
                    }
                  />
                </Form.Item>
                <Form.Item label="Закрывать после выполнения">
                  <Switch
                    checked={editor.script.closeAfterRun ?? false}
                    onChange={(closeAfterRun) =>
                      setEditor({
                        ...editor,
                        script: { ...editor.script, closeAfterRun },
                      })
                    }
                  />
                </Form.Item>
              </Form>
            )}
            <Typography.Paragraph
              type="secondary"
              ellipsis={{ tooltip: editor.script.path }}
            >
              {editor.isNew
                ? `Содержимое (${editor.scriptType.toUpperCase()})`
                : `${editor.script.path} · ${editor.scriptType.toUpperCase()}`}
            </Typography.Paragraph>
            <ScriptEditor
              path={
                editor.isNew
                  ? `script.${editor.scriptType}`
                  : editor.script.path
              }
              value={editor.content}
              onChange={(content) => setEditor({ ...editor, content })}
            />
          </>
        )}
      </Modal>
      <Modal
        title={editing === "new" ? "Добавить скрипт" : "Редактировать скрипт"}
        open={editing !== null}
        onCancel={() => setEditing(null)}
        onOk={() => void save()}
        okText="Сохранить"
        cancelText="Отмена"
        confirmLoading={busy}
        footer={
          editing === "new" ? (
            <>
              <Button onClick={() => setEditing(null)}>Отмена</Button>
              <Button loading={busy} onClick={() => void save()}>
                Сохранить
              </Button>
              <Button
                type="primary"
                loading={busy}
                onClick={() => void save(true)}
              >
                Сохранить и запустить
              </Button>
            </>
          ) : undefined
        }
        destroyOnHidden
      >
        {error && (
          <Alert
            type="error"
            showIcon
            title={error}
            style={{ marginBottom: 16 }}
          />
        )}
        <Form form={form} layout="vertical" onFinish={() => void save()}>
          {editing && editing !== "new" && editing.catalogId && (
            <Typography.Paragraph type="secondary">
              {editing.catalogSourceSha256 ? (
                <>
                  Каталог: {editing.catalogId}
                  <br />
                  SHA-256 исходной версии:{" "}
                  <Typography.Text
                    className="scripts-page__fingerprint"
                    title={editing.catalogSourceSha256}
                    copyable={{ text: editing.catalogSourceSha256 }}
                  >
                    <code>{editing.catalogSourceSha256}</code>
                  </Typography.Text>
                </>
              ) : (
                "Для этой записи отпечаток исходной версии не сохранился."
              )}
            </Typography.Paragraph>
          )}
          <Form.Item label="Файл" required>
            <Space.Compact block>
              <Form.Item
                name="path"
                noStyle
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: "Укажите путь к файлу",
                  },
                ]}
              >
                <Input placeholder="Путь к файлу" />
              </Form.Item>
              <Button onClick={() => void chooseFile()}>Обзор</Button>
            </Space.Compact>
          </Form.Item>
          <Form.Item
            name="name"
            label="Название"
            rules={[
              { required: true, whitespace: true, message: "Введите название" },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Описание">
            <Input.TextArea autoSize={{ minRows: 1, maxRows: 3 }} />
          </Form.Item>
          <Form.Item
            name="platforms"
            label="Операционные системы"
            extra="Укажите системы, для которых предназначен скрипт."
          >
            <Select
              mode="multiple"
              placeholder="Не указаны"
              options={platformOptions.map((item) => ({ ...item }))}
            />
          </Form.Item>
          <Form.Item name="parameters" label="Параметры">
            <ScriptParameters />
          </Form.Item>
          <Form.Item
            name="closeAfterRun"
            label="Закрывать после выполнения"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
          <Form.Item
            label="Рабочая папка"
            extra="Относительные пути в скрипте отсчитываются от этой папки."
            required
          >
            <Space.Compact block>
              <Form.Item
                name="workingDirectory"
                noStyle
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: "Укажите рабочую папку",
                  },
                ]}
              >
                <Input />
              </Form.Item>
              <Button
                onClick={() => {
                  void window.api.fileSystem
                    .selectFolder(form.getFieldValue("workingDirectory"))
                    .then((path) => {
                      if (path) form.setFieldValue("workingDirectory", path);
                    })
                    .catch((e: unknown) => setError(getIpcErrorMessage(e)));
                }}
              >
                Обзор
              </Button>
            </Space.Compact>
          </Form.Item>
          <Typography.Text type="secondary">
            {platform === "win32"
              ? "BAT и CMD запускаются в CMD, PS1 — в PowerShell, SH — в Bash (он должен быть доступен в PATH)."
              : "В macOS и Linux поддерживаются SH."}
          </Typography.Text>
        </Form>
      </Modal>
    </div>
  );
};
