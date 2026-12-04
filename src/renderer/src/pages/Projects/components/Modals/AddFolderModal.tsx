import { useTranslation } from "@renderer/shared/hooks/useTranslation";
import { Folder } from "@schemas/store.schema";
import { Form, Input, Modal } from "antd";
import { FC, useCallback } from "react";
import { getDescendantIds } from "@common/utils/folderTree";
import { FolderSelect } from "@renderer/shared/components/FolderSelect/FolderSelect";
import { FolderColorPicker } from "@renderer/shared/components/FolderColorPicker/FolderColorPicker";
import { submitOnEnter } from "@renderer/shared/utils/submitOnEnter";
import { useAppStore } from "@renderer/store/app.store";
import {
  MAX_FOLDER_DEPTH,
  useFolderTree,
} from "@renderer/shared/hooks/useFolderTree";

export type FolderFormValues = Pick<
  Folder,
  "name" | "description" | "parentId" | "taskTrackerUrl" | "color"
>;

type AddOrEditFolderModalProps = {
  isOpen: boolean;
  editModalData?: Folder;
  /** Родитель новой папки по умолчанию — например, папка, со страницы которой её создают */
  defaultParentId?: Folder["id"];
  defaultName?: string;
  onFinish: (folder: FolderFormValues, id?: Folder["id"]) => void;
  onClose: () => void;
};

export const AddOrEditFolderModal: FC<AddOrEditFolderModalProps> = ({
  isOpen,
  editModalData,
  defaultParentId,
  defaultName,
  onClose,
  onFinish,
}) => {
  const t = useTranslation();
  const [form] = Form.useForm<FolderFormValues>();
  const tree = useFolderTree();
  const defaultTrackerUrl = useAppStore(
    (s) => s.settings.common.taskTrackerUrl,
  );
  const parentId = Form.useWatch("parentId", form);

  const isEdit = !!editModalData;
  const inheritedColor = tree.colorOf(parentId);
  const inheritedColorLabel =
    parentId && inheritedColor ? t("fmParentColor") : t("fmNoColor");
  const trackerSource = tree
    .pathOf(parentId)
    .reverse()
    .find((folder) => folder.taskTrackerUrl?.trim());
  const trackerPlaceholder = trackerSource
    ? `${t("fmInheritedFolder")} «${trackerSource.name}»: ${trackerSource.taskTrackerUrl}`
    : defaultTrackerUrl.trim()
      ? `${t("fmInheritedSettings")}: ${defaultTrackerUrl.trim()}`
      : t("fmNotSet");

  const disabledReason = useCallback(
    (folder: Folder): string | null => {
      if (!editModalData) {
        return tree.canCreateIn(folder.id) ? null : t("fmMaxDepth");
      }
      if (folder.id === editModalData.id) {
        return t("fmThisFolder");
      }
      if (getDescendantIds(tree.folders, editModalData.id).has(folder.id)) {
        return t("fmDescendant");
      }
      return tree.canMove(editModalData.id, folder.id) ? null : t("fmTooDeep");
    },
    [editModalData, tree, t],
  );

  const handleOk = async (): Promise<void> => {
    let values: FolderFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    onFinish(
      {
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
        parentId: values.parentId || undefined,
        taskTrackerUrl: values.taskTrackerUrl?.trim() || undefined,
        color: values.color || undefined,
      },
      editModalData?.id,
    );
    onClose();
  };

  return (
    <Modal
      title={isEdit ? t("fmEdit") : t("newFolder")}
      open={isOpen}
      onOk={handleOk}
      onCancel={onClose}
      okText={isEdit ? t("save") : t("create")}
      cancelText={t("cancel")}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        onKeyDown={submitOnEnter(() => void handleOk())}
        initialValues={
          editModalData
            ? {
                name: editModalData.name,
                description: editModalData.description,
                parentId: editModalData.parentId,
                taskTrackerUrl: editModalData.taskTrackerUrl,
                color: editModalData.color,
              }
            : { parentId: defaultParentId, name: defaultName }
        }
      >
        <Form.Item
          label={t("name")}
          name="name"
          rules={[
            {
              required: true,
              whitespace: true,
              message: t("fmNameRequired"),
            },
          ]}
        >
          <Input placeholder={t("fmNameHint")} autoFocus />
        </Form.Item>
        <Form.Item
          label={t("fmParent")}
          name="parentId"
          tooltip={`${t("fmDepthBefore")} ${MAX_FOLDER_DEPTH} ${t("fmDepthAfter")}`}
        >
          <FolderSelect
            placeholder={t("fmRoot")}
            disabledReason={disabledReason}
          />
        </Form.Item>
        <Form.Item label={t("fmColor")} name="color">
          <FolderColorPicker
            inheritedColor={inheritedColor}
            inheritedLabel={inheritedColorLabel}
          />
        </Form.Item>
        <Form.Item
          label={t("sfTracker")}
          name="taskTrackerUrl"
          tooltip={t("fmTrackerHelp")}
          rules={[
            {
              type: "url",
              message: t("fmTrackerValid"),
            },
          ]}
        >
          <Input placeholder={trackerPlaceholder} allowClear />
        </Form.Item>
        <Form.Item label={t("description")} name="description">
          <Input.TextArea
            maxLength={100}
            showCount
            autoSize={{ minRows: 2, maxRows: 4 }}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
