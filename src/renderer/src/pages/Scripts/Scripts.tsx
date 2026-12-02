import { FC, useEffect, useState } from "react";
import { Alert, Button, Form, Input, Modal, Space, Typography } from "antd";
import { FolderOpen, Pencil, Play, Plus, Trash2 } from "lucide-react";
import type { Script } from "@schemas/store.schema";
import { PageHeader } from "@renderer/shared/components/PageHeader/PageHeader";
import { EmptyState } from "@renderer/shared/components/EmptyState/EmptyState";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";
import { useAppStore } from "@renderer/store/app.store";
import "./Scripts.scss";

type ScriptForm = Omit<Script, "id">;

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
  const [form] = Form.useForm<ScriptForm>();
  const [modal, context] = Modal.useModal();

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

  return (
    <div className="scripts-page">
      {context}
      <PageHeader
        title="Скрипты"
        description="Запуск отдельных файлов скриптов"
      />
      <div className="scripts-page__toolbar">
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
          {scripts.map((script) => (
            <article className="scripts-page__card glass" key={script.id}>
              <div className="scripts-page__title">{script.name}</div>
              {script.description && <p>{script.description}</p>}
              <code title={script.path}>{script.path}</code>
              <Typography.Text type="secondary">
                Рабочая папка: {script.workingDirectory}
              </Typography.Text>
              <Space wrap>
                <Button
                  type="primary"
                  icon={<Play size={14} />}
                  onClick={() =>
                    void act(() => window.api.scripts.run(script.id))
                  }
                >
                  Запустить
                </Button>
                <Button
                  aria-label="Открыть папку"
                  icon={<FolderOpen size={14} />}
                  onClick={() =>
                    void act(() => window.api.scripts.openFolder(script.id))
                  }
                />
                <Button
                  aria-label="Редактировать"
                  icon={<Pencil size={14} />}
                  onClick={() => edit(script)}
                />
                <Button
                  aria-label="Удалить"
                  icon={<Trash2 size={14} />}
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
              </Space>
            </article>
          ))}
        </div>
      )}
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
