import { FC } from "react";
import { Button, Input, Space, Typography } from "antd";
import { Plus, Trash2 } from "lucide-react";
import type { Script } from "@schemas/store.schema";

type Parameter = NonNullable<Script["parameters"]>[number];

export const ScriptParameters: FC<{
  value?: Parameter[];
  onChange?: (value: Parameter[]) => void;
}> = ({ value = [], onChange }) => (
  <div className="script-parameters">
    <Typography.Paragraph type="secondary">
      Для PS1 имена передаются как параметры. В BAT, CMD и SH значения доступны
      по порядку. Не добавляйте сюда пароли: значения хранятся в настройках
      Hangar открыто.
    </Typography.Paragraph>
    {value.map((parameter, index) => (
      <Space.Compact block key={parameter.id}>
        <Input
          aria-label="Имя параметра"
          placeholder="Имя"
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
          aria-label="Значение параметра"
          placeholder="Значение"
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
          aria-label="Удалить параметр"
          icon={<Trash2 size={15} />}
          onClick={() => onChange?.(value.filter((_, i) => i !== index))}
        />
      </Space.Compact>
    ))}
    <Button
      icon={<Plus size={15} />}
      onClick={() => onChange?.([...value, { id: crypto.randomUUID(), name: "", value: "" }])}
    >
      Добавить параметр
    </Button>
  </div>
);
