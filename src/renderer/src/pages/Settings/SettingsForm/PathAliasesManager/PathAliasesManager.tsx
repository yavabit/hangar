import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  Flex,
  Typography,
  Input,
  Tooltip,
  ColorPicker,
} from "antd";
import { ArrowLeftRight, Plus, Tag, Trash2 } from "lucide-react";
import { type PathAliasSchemaType } from "@schemas/store.schema";
import { AggregationColor } from "antd/es/color-picker/color";
import { SelectFolder } from "@renderer/shared/components/SelectFolder/SelectFolder";
import { useAppStore } from "@renderer/store/app.store";
import { useAppNotification } from "@renderer/shared/hooks/useAppNotification";
import { projectsApi } from "@renderer/shared/api/projects.api";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";
import { formatCount } from "@renderer/shared/i18n/counts";
import { toAliasPath } from "@common/utils/pathAliases";
import { FOLDER_COLORS } from "@renderer/shared/utils/folderColor";
import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";

const { Text } = Typography;
const EMPTY_ALIASES: PathAliasSchemaType[] = [];

interface PathAliasesManagerProps {
  value?: PathAliasSchemaType[];
  onChange?: (value: PathAliasSchemaType[]) => void;
}

/** В имени алиаса — буквы любого алфавита, цифры, «_» и «-». Пробелы и слеши ломают путь «@alias/папка» */
const cleanAliasName = (raw: string): string => {
  let cleaned = raw.replace(/[^\p{L}\p{N}@_-]/gu, "").replace(/(?!^)@/g, "");
  if (cleaned && !cleaned.startsWith("@")) {
    cleaned = "@" + cleaned;
  }
  return cleaned || "@";
};

export const PathAliasesManager: React.FC<PathAliasesManagerProps> = ({
  value = EMPTY_ALIASES,
  onChange,
}) => {
  const t = useTranslation();
  const language = useLanguage();
  const savedAliases = useAppStore((s) => s.settings.common.pathAliases);
  const projects = useAppStore((s) => s.projects);
  const { showSuccess, showError } = useAppNotification();
  const [addedId, setAddedId] = useState<string | null>(null);
  const [missingPaths, setMissingPaths] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    const check = (): void => {
      void Promise.all(
        value
          .filter((item) => item.path.trim())
          .map(async (item) => {
            try {
              const result = await projectsApi.inspectPath(item.path);
              return [item.id, !result.exists] as const;
            } catch {
              return [item.id, true] as const;
            }
          }),
      ).then((results) => {
        if (active) setMissingPaths(Object.fromEntries(results));
      });
    };
    const timer = window.setTimeout(check, 300);
    window.addEventListener("focus", check);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("focus", check);
    };
  }, [value]);

  const updateItem = (
    id: string,
    patch: Partial<PathAliasSchemaType>,
  ): void => {
    onChange?.(
      value.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleAdd = (): void => {
    const id = crypto.randomUUID();
    const used = new Set(value.map((item) => item.color.toLowerCase()));
    const available = FOLDER_COLORS.map((item) => item.value).filter(
      (color) => !used.has(color),
    );
    let color: string;
    if (available.length) {
      color = available[Math.floor(Math.random() * available.length)];
    } else {
      do {
        color = `#${Math.floor(Math.random() * 0x1000000)
          .toString(16)
          .padStart(6, "0")}`;
      } while (used.has(color));
    }
    setAddedId(id);
    onChange?.([...value, { alias: "@", path: "", color, id }]);
  };

  const handleRemove = (id: string): void => {
    onChange?.(value.filter((item) => item.id !== id));
  };

  const handleColorChange = (id: string, color: AggregationColor): void => {
    updateItem(id, { color: color.toHexString() });
  };

  /** Сколько проектов указаны полным путём внутри папки алиаса */
  const absoluteCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of value) {
      counts.set(
        item.id,
        projects.filter((p) => toAliasPath(p.path, [item])).length,
      );
    }
    return counts;
  }, [value, projects]);

  const isSaved = (item: PathAliasSchemaType): boolean =>
    !!savedAliases?.some(
      (saved) =>
        saved.id === item.id &&
        saved.alias === item.alias &&
        saved.path === item.path,
    );

  const handleApply = async (item: PathAliasSchemaType): Promise<void> => {
    try {
      const count = await projectsApi.applyAlias(item.id);
      showSuccess("alias_apply", {
        message: `${formatCount("aliasConverted", count, language)} ${t("aliasTo")} ${item.alias}`,
      });
    } catch (e) {
      showError("alias_apply", {
        message: t("aliasApplyError"),
        description: getIpcErrorMessage(e),
      });
    }
  };

  return (
    <Flex vertical gap={12}>
      {value.length === 0 && (
        <Card
          size="small"
          style={{ textAlign: "center", background: "var(--chip-bg)" }}
        >
          <Text type="secondary">{t("aliasEmpty")}</Text>
        </Card>
      )}

      {value.map((item) => {
        const absoluteCount = absoluteCounts.get(item.id) ?? 0;

        return (
          <Card
            key={item.id}
            size="small"
            styles={{ body: { padding: 12 } }}
            style={{
              borderLeft: `3px solid ${item.color}`,
            }}
          >
            <Flex vertical gap={12}>
              <Flex gap={12} align="center" wrap="wrap">
                <div style={{ flex: 1, minWidth: 140 }}>
                  <Input
                    placeholder="@myapp"
                    value={item.alias}
                    onChange={(e) =>
                      updateItem(item.id, {
                        alias: cleanAliasName(e.target.value),
                      })
                    }
                    prefix={
                      <Tag size={14} style={{ color: "var(--text-faint)" }} />
                    }
                    size="middle"
                    autoFocus={item.id === addedId}
                  />
                </div>

                <div style={{ flex: 2, minWidth: 250 }}>
                  <SelectFolder
                    onSelect={(path) => updateItem(item.id, { path })}
                    value={item.path}
                  />
                </div>

                <Tooltip title={t("aliasChangeColor")}>
                  <ColorPicker
                    value={item.color}
                    onChangeComplete={(color) =>
                      handleColorChange(item.id, color)
                    }
                  />
                </Tooltip>

                <Tooltip title={t("aliasRemoveHint")}>
                  <Button
                    type="text"
                    danger
                    icon={<Trash2 size={15} />}
                    onClick={() => handleRemove(item.id)}
                  />
                </Tooltip>
              </Flex>

              {item.alias && item.alias !== "@" && item.path && (
                <div style={{ fontSize: 12, color: "var(--text-faint)" }}>
                  <Text code type="secondary">
                    {item.alias}
                  </Text>
                  <Text type="secondary">→</Text>
                  <Text code type="secondary">
                    {item.path}
                  </Text>
                </div>
              )}

              {missingPaths[item.id] && (
                <Text type="warning">{t("aliasFolderMissing")}</Text>
              )}

              {absoluteCount > 0 && (
                <Flex
                  align="center"
                  gap={8}
                  wrap="wrap"
                  style={{ fontSize: 12 }}
                >
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {formatCount("aliasLocated", absoluteCount, language)}{" "}
                    {t("aliasStoredFull")}
                  </Text>
                  {isSaved(item) ? (
                    <Button
                      size="small"
                      icon={<ArrowLeftRight size={14} />}
                      onClick={() => void handleApply(item)}
                    >
                      {t("aliasApply")} {item.alias}
                    </Button>
                  ) : (
                    <Text type="warning" style={{ fontSize: 12 }}>
                      {t("aliasSaveFirst")}
                    </Text>
                  )}
                </Flex>
              )}
            </Flex>
          </Card>
        );
      })}

      <Button type="dashed" onClick={handleAdd} icon={<Plus size={15} />} block>
        {t("aliasAdd")}
      </Button>
    </Flex>
  );
};
