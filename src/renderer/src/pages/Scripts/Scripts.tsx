import { FC, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Typography,
} from "antd";
import {
  FileCode2,
  FolderOpen,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import type { Script } from "@schemas/store.schema";
import { PageHeader } from "@renderer/shared/components/PageHeader/PageHeader";
import { EmptyState } from "@renderer/shared/components/EmptyState/EmptyState";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";
import { useAppStore } from "@renderer/store/app.store";
import { CardShell } from "@renderer/shared/components/UI/CardShell/CardShell";
import { CardAction } from "@renderer/shared/components/UI/CardAction/CardAction";
import { ScriptEditor } from "./ScriptEditor";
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
};

const parentPath = (path: string): string => {
  const parent = path.replace(/[\\/][^\\/]+$/, "");
  if (/^[a-z]:$/i.test(parent)) return `${parent}\\`;
  return parent || "/";
};

export const Scripts: FC = () => {
  const platform = useAppStore((state) => state.window.platform);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [editing, setEditing] = useState<Script | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [extension, setExtension] = useState("all");
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [form] = Form.useForm<ScriptForm>();
  const [modal, context] = Modal.useModal();

  const filteredScripts = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return scripts.filter((script) => {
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
    });
  }, [scripts, query, extension]);

  useEffect(() => {
    let active = true;
    const unsubscribe = window.api.scripts.onChanged((items) =>
      setScripts(items),
    );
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
    };
  }, []);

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

  const save = async (): Promise<void> => {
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

  const edit = (script: Script | "new"): void => {
    setError(null);
    form.resetFields();
    if (script !== "new") form.setFieldsValue(script);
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
      });
      setEditorError(null);
    } catch (e) {
      setError(getIpcErrorMessage(e));
    }
  };

  const createScript = async (): Promise<void> => {
    setError(null);
    try {
      const path = await window.api.scripts.selectNewFile();
      if (!path) return;
      const name =
        path
          .split(/[\\/]/)
          .pop()
          ?.replace(/\.[^.]+$/, "") || "Скрипт";
      setEditor({
        script: {
          id: crypto.randomUUID(),
          name,
          path,
          workingDirectory: parentPath(path),
        },
        content: "",
        original: "",
        revision: "",
        bom: false,
        crlf: platform === "win32",
        isNew: true,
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

  const saveEditor = async (): Promise<void> => {
    if (!editor) return;
    setBusy(true);
    setEditorError(null);
    try {
      const content = editor.crlf
        ? editor.content.replace(/\n/g, "\r\n")
        : editor.content;
      if (editor.isNew)
        setScripts(await window.api.scripts.createFile(editor.script, content));
      else
        await window.api.scripts.writeContent(
          editor.script.id,
          content,
          editor.revision,
          editor.bom,
        );
      setEditor(null);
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
        <Button
          icon={<FileCode2 size={15} />}
          onClick={() => void createScript()}
        >
          Создать скрипт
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
                    title="Открыть папку"
                    icon={<FolderOpen size={15} />}
                    onClick={() =>
                      void act(() => window.api.scripts.openFolder(script.id))
                    }
                  />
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
                    onClick={() =>
                      modal.confirm({
                        title: `Удалить «${script.name}»?`,
                        content:
                          "Запись удалится из Hangar, файл останется на диске.",
                        okText: "Удалить",
                        cancelText: "Отмена",
                        okButtonProps: { danger: true },
                        onOk: () =>
                          act(async () =>
                            setScripts(
                              await window.api.scripts.remove(script.id),
                            ),
                          ),
                      })
                    }
                  />
                </>
              }
            >
              <div className="scripts-page__title">{script.name}</div>
              {script.description && <p>{script.description}</p>}
              <code title={script.path}>{script.path}</code>
              <Typography.Text type="secondary">
                Рабочая папка: {script.workingDirectory}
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
      <Modal
        title={editor?.isNew ? "Создать скрипт" : "Редактировать содержимое"}
        open={editor !== null}
        onCancel={closeEditor}
        onOk={() => void saveEditor()}
        okText="Сохранить"
        cancelText="Отмена"
        confirmLoading={busy}
        width={800}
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
            <Typography.Paragraph
              type="secondary"
              ellipsis={{ tooltip: editor.script.path }}
            >
              {editor.script.path}
            </Typography.Paragraph>
            <ScriptEditor
              path={editor.script.path}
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
              ? "В Windows поддерживаются BAT, CMD и PS1."
              : "В macOS и Linux поддерживаются SH."}
          </Typography.Text>
        </Form>
      </Modal>
    </div>
  );
};
