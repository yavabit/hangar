import type { CatalogEntry } from "@common/schemas/scriptCatalog.schema";
import type { Script } from "@schemas/store.schema";

export const getScriptPlatforms = (
  script: Script,
  entries: CatalogEntry[],
): Script["platforms"] => {
  if (script.platforms !== undefined) return script.platforms;
  if (!script.catalogId) return undefined;
  const entry = entries.find((item) => item.id === script.catalogId);
  if (
    !entry ||
    (script.catalogSourceSha256 && script.catalogSourceSha256 !== entry.sha256)
  )
    return undefined;
  return entry.platforms;
};
