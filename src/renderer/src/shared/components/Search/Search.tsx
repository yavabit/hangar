import { FC, ReactNode } from "react";
import { Input, Tag } from "antd";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import { Search as SearchIcon } from "lucide-react";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

import "./Search.scss";

export type SearchScopeTag = {
  label: ReactNode;
  icon?: ReactNode;
  /** Тег удалили крестиком или Backspace в пустом поле */
  onRemove: () => void;
};

type SearchProps = {
  value?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  /** Тег области поиска, например текущей папки */
  scopeTag?: SearchScopeTag;
};

export const Search: FC<SearchProps> = ({
  value,
  placeholder,
  onChange,
  scopeTag,
}) => {
  const t = useTranslation();
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (scopeTag && e.key === "Backspace" && !e.currentTarget.value) {
      scopeTag.onRemove();
    }
  };

  return (
    <Input
      placeholder={placeholder ?? t("searchPlaceholder")}
      prefix={
        <span className="search__prefix">
          <SearchIcon size={16} strokeWidth={2} className="search__icon" />
          {scopeTag && (
            <Tooltip title={t("searchScope")}>
              <Tag
                closable
                icon={scopeTag.icon}
                variant="filled"
                className="search__scope-tag"
                onClose={(e) => {
                  e.preventDefault();
                  scopeTag.onRemove();
                }}
              >
                {scopeTag.label}
              </Tag>
            </Tooltip>
          )}
        </span>
      }
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      onKeyDown={handleKeyDown}
      allowClear
      size="large"
      className="search glass"
    />
  );
};
