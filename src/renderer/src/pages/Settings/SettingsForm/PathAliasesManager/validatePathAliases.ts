import type { PathAliasSchemaType } from "@schemas/store.schema";
import type { MessageKey } from "@renderer/shared/i18n/messages";

/** Проверка списка алиасов для Form.Item */
export const validatePathAliases = async (
  t: (key: MessageKey) => string,
  _: unknown,
  aliases?: PathAliasSchemaType[],
): Promise<void> => {
  const names = new Set<string>();

  for (const item of aliases ?? []) {
    if (item.alias.length < 2) {
      throw new Error(t("aliasNeedName"));
    }
    if (!item.path.trim()) {
      throw new Error(`${t("aliasChooseFolder")} ${item.alias}`);
    }
    if (names.has(item.alias)) {
      throw new Error(`${t("aliasDuplicate")}: ${item.alias}`);
    }
    names.add(item.alias);
  }
};
