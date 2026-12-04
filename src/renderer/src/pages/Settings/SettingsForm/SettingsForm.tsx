import { FC, useEffect, useState } from "react";
import {
  Form,
  Input,
  InputNumber,
  Select,
  Switch,
  Button,
  Card,
  Space,
  Divider,
  Modal,
} from "antd";
import { Code, TriangleAlert } from "lucide-react";
import { useBlocker } from "react-router-dom";
import type { AppSettings } from "@schemas/store.schema";
import { PathAliasesManager } from "./PathAliasesManager/PathAliasesManager";
import { validatePathAliases } from "./PathAliasesManager/validatePathAliases";
import { HotkeyInput } from "./HotkeyInput/HotkeyInput";
import { useSettings } from "@renderer/shared/hooks/useSettings";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

export const SettingsForm: FC = () => {
  const { settings, updateSettings } = useSettings();
  const t = useTranslation();

  const [form] = Form.useForm<AppSettings>();
  const openAtLogin = Form.useWatch(["startup", "openAtLogin"], form);
  const [modal, modalContextHolder] = Modal.useModal();

  const [formEdited, setFormEdited] = useState(false);
  /** До первой попытки сохранения не ругаемся на незаполненные поля: пользователь их ещё заполняет */
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      formEdited && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!formEdited) form.setFieldsValue(settings);
  }, [form, settings, formEdited]);

  const resetForm = (): void => {
    form.setFieldsValue(settings);
    form.setFields([{ name: ["common", "pathAliases"], errors: [] }]);
    setFormEdited(false);
    setSubmitAttempted(false);
  };

  const save = async (): Promise<boolean> => {
    setSubmitAttempted(true);
    try {
      await form.validateFields();
    } catch {
      return false;
    }

    setSaving(true);
    const values = form.getFieldsValue(true) as AppSettings;
    const saved = await updateSettings({
      ...settings,
      common: values.common,
      appearance: {
        ...values.appearance,
        language: settings.appearance.language,
      },
      statusRefresh: values.statusRefresh,
      startup: values.startup,
    });
    setSaving(false);

    if (saved) {
      setFormEdited(false);
      setSubmitAttempted(false);
    }
    return saved;
  };

  useEffect(() => {
    if (blocker.state !== "blocked") {
      return;
    }

    const instance = modal.confirm({
      title: t("sfConfirm"),
      icon: (
        <TriangleAlert size={22} color="#f5a524" style={{ marginRight: 10 }} />
      ),
      content: t("sfUnsaved"),
      closable: true,
      onCancel: () => blocker.reset(),
      footer: () => (
        <Space
          style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}
        >
          <Button
            onClick={() => {
              instance.destroy();
              blocker.reset();
            }}
          >
            {t("sfStay")}
          </Button>
          <Button
            danger
            onClick={() => {
              instance.destroy();
              blocker.proceed();
            }}
          >
            {t("sfDiscard")}
          </Button>
          <Button
            type="primary"
            onClick={async () => {
              instance.destroy();
              if (await save()) {
                blocker.proceed();
              } else {
                blocker.reset();
              }
            }}
          >
            {t("save")}
          </Button>
        </Space>
      ),
    });

    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps, @eslint-react/exhaustive-deps
  }, [blocker, modal]);

  return (
    <Card variant="borderless" className="settings-form">
      {modalContextHolder}
      <Form
        form={form}
        layout="vertical"
        onFinish={() => void save()}
        onValuesChange={() => setFormEdited(true)}
      >
        <Divider titlePlacement="start">{t("sfGeneral")}</Divider>

        <Form.Item
          name={["common", "pathAliases"]}
          label={t("sfAliases")}
          tooltip={t("sfAliasesHelp")}
          rules={[
            {
              validator: (rule, aliases) =>
                validatePathAliases(t, rule, aliases),
            },
          ]}
          validateTrigger={submitAttempted ? "onChange" : []}
        >
          <PathAliasesManager />
        </Form.Item>

        <Form.Item
          name={["common", "defaultIDE"]}
          label={t("sfIde")}
          tooltip={t("sfIdeHelp")}
          rules={[{ required: true, message: t("sfChooseIde") }]}
        >
          <Select
            options={[
              {
                value: "vscode",
                label: (
                  <Space>
                    <Code size={14} />
                    VS Code
                  </Space>
                ),
              },
              {
                value: "webstorm",
                label: (
                  <Space>
                    <Code size={14} />
                    WebStorm
                  </Space>
                ),
              },
              {
                value: "intellij",
                label: (
                  <Space>
                    <Code size={14} />
                    IntelliJ IDEA
                  </Space>
                ),
              },
            ]}
          />
        </Form.Item>

        <Form.Item
          name={["common", "defaultConsole"]}
          label={t("sfConsole")}
          tooltip={t("sfConsoleHelp")}
          rules={[{ required: true, message: t("sfChooseConsole") }]}
        >
          <Select
            options={[
              {
                value: "cmd",
                label: "CMD (Windows)",
              },
              {
                value: "powershell",
                label: "PowerShell",
              },
              {
                value: "bash",
                label: "Bash",
              },
              {
                value: "zsh",
                label: "Zsh",
              },
            ]}
          />
        </Form.Item>

        <Form.Item
          name={["common", "taskTrackerUrl"]}
          label={t("sfTracker")}
          tooltip={t("sfTrackerHelp")}
          extra={t("sfExample")}
          rules={[
            {
              type: "url",
              message: t("sfValidUrl"),
            },
          ]}
        >
          <Input placeholder="https://redmine.example.com/issues" />
        </Form.Item>

        <Divider titlePlacement="start">{t("sfQuick")}</Divider>

        <Form.Item
          name={["appearance", "alwaysOnTop"]}
          label={t("sfTop")}
          valuePropName="checked"
        >
          <Switch checkedChildren={t("sfOn")} unCheckedChildren={t("sfOff")} />
        </Form.Item>

        <Form.Item
          name={["common", "globalHotkey"]}
          label={t("sfHotkey")}
          tooltip={t("sfHotkeyHelp")}
          extra={t("sfHotkeyHint")}
        >
          <HotkeyInput />
        </Form.Item>

        <Form.Item
          name={["common", "minimizeToTray"]}
          label={t("sfTray")}
          tooltip={t("sfTrayHelp")}
          valuePropName="checked"
        >
          <Switch checkedChildren={t("sfOn")} unCheckedChildren={t("sfOff")} />
        </Form.Item>

        <Divider titlePlacement="start">{t("sfStartup")}</Divider>

        <Form.Item
          name={["startup", "openAtLogin"]}
          label={t("sfAutostart")}
          tooltip={t("sfAutostartHelp")}
          valuePropName="checked"
        >
          <Switch checkedChildren={t("sfOn")} unCheckedChildren={t("sfOff")} />
        </Form.Item>

        <Form.Item
          name={["startup", "startHidden"]}
          label={t("sfHidden")}
          tooltip={t("sfHiddenHelp")}
          valuePropName="checked"
        >
          <Switch
            checkedChildren={t("sfOn")}
            unCheckedChildren={t("sfOff")}
            disabled={!openAtLogin}
          />
        </Form.Item>

        <Divider titlePlacement="start">{t("sfStatus")}</Divider>

        <Form.Item
          name={["statusRefresh", "onFocus"]}
          label={t("sfFocus")}
          tooltip={t("sfFocusHelp")}
          valuePropName="checked"
        >
          <Switch checkedChildren={t("sfOn")} unCheckedChildren={t("sfOff")} />
        </Form.Item>

        <Form.Item
          name={["statusRefresh", "background"]}
          label={t("sfTimer")}
          tooltip={t("sfTimerHelp")}
          valuePropName="checked"
        >
          <Switch checkedChildren={t("sfOn")} unCheckedChildren={t("sfOff")} />
        </Form.Item>

        <Form.Item
          name={["statusRefresh", "intervalMinutes"]}
          label={t("sfInterval")}
          tooltip={t("sfIntervalHelp")}
          rules={[{ required: true, message: t("sfIntervalRequired") }]}
        >
          <InputNumber
            min={1}
            max={240}
            suffix={t("sfMinutes")}
            style={{ width: 160 }}
          />
        </Form.Item>

        <Form.Item
          className={`settings-form__actions ${formEdited ? "settings-form__actions--sticky" : ""}`}
        >
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              disabled={!formEdited}
              loading={saving}
            >
              {t("sfSaveSettings")}
            </Button>
            <Button
              htmlType="button"
              onClick={resetForm}
              disabled={!formEdited}
            >
              {t("sfReset")}
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
};
