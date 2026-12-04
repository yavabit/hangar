import { FC } from "react";
import { Button, Input, Space, Typography } from "antd";
import { Plus, Trash2 } from "lucide-react";
import type { Script } from "@schemas/store.schema";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

type Parameter = NonNullable<Script["parameters"]>[number];

export const ScriptParameters: FC<{
  value?: Parameter[];
  onChange?: (value: Parameter[]) => void;
}> = ({ value = [], onChange }) => {
  const t = useTranslation();
  return (
    <div className="script-parameters">
      <Typography.Paragraph type="secondary">
        {t("paramHelp")}
      </Typography.Paragraph>
      {value.map((parameter, index) => (
        <Space.Compact block key={parameter.id}>
          <Input
            aria-label={t("paramName")}
            placeholder={t("paramNameHint")}
            value={parameter.name}
            onChange={(event) =>
              onChange?.(
                value.map((item, i) =>
                  i === index ? { ...item, name: event.target.value } : item,
                ),
              )
            }
          />
          <Input
            aria-label={t("paramValue")}
            placeholder={t("paramValueHint")}
            value={parameter.value}
            onChange={(event) =>
              onChange?.(
                value.map((item, i) =>
                  i === index ? { ...item, value: event.target.value } : item,
                ),
              )
            }
          />
          <Button
            aria-label={t("paramRemove")}
            icon={<Trash2 size={15} />}
            onClick={() => onChange?.(value.filter((_, i) => i !== index))}
          />
        </Space.Compact>
      ))}
      <Button
        icon={<Plus size={15} />}
        onClick={() =>
          onChange?.([
            ...value,
            { id: crypto.randomUUID(), name: "", value: "" },
          ])
        }
      >
        {t("paramAdd")}
      </Button>
    </div>
  );
};
