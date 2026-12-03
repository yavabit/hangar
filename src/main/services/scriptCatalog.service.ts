import { get } from "https";
import { app } from "electron";
import { readFile } from "fs/promises";
import { join } from "path";
import {
  CatalogSchema,
  type CatalogEntry,
} from "../../shared/schemas/scriptCatalog.schema";

const CATALOG_URL =
  "https://raw.githubusercontent.com/yavabit/hangar/master/script-catalog/catalog.json";
const MAX_BYTES = 512 * 1024;

export const loadScriptCatalog = async (): Promise<CatalogEntry[]> => {
  if (!app.isPackaged) {
    const local = await readFile(
      join(app.getAppPath(), "script-catalog", "catalog.json"),
      "utf8",
    );
    return CatalogSchema.parse(JSON.parse(local)).scripts;
  }
  const data = await new Promise<string>((resolve, reject) => {
    const request = get(
      CATALOG_URL,
      { headers: { "User-Agent": "Hangar" }, timeout: 10000 },
      (response) => {
        if (response.statusCode !== 200) {
          response.resume();
          reject(new Error(`GitHub вернул ответ ${response.statusCode}`));
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES)
            response.destroy(new Error("Каталог слишком большой"));
          else chunks.push(chunk);
        });
        response.on("error", reject);
        response.on("end", () =>
          resolve(Buffer.concat(chunks).toString("utf8")),
        );
      },
    );
    request.on("timeout", () =>
      request.destroy(new Error("Время загрузки каталога истекло")),
    );
    request.on("error", reject);
  });
  try {
    return CatalogSchema.parse(JSON.parse(data)).scripts;
  } catch {
    throw new Error("Каталог содержит некорректные данные");
  }
};
