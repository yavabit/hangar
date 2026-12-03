import { get } from "https";
import { createHash } from "crypto";
import { app } from "electron";
import { readFile, realpath, stat } from "fs/promises";
import { isAbsolute, join, relative } from "path";
import {
  CatalogSchema,
  type CatalogEntry,
} from "../../shared/schemas/scriptCatalog.schema";
import { scriptContentFingerprint } from "./scriptFingerprint";

const BASE_URL =
  "https://raw.githubusercontent.com/yavabit/hangar/master/script-catalog/";
const MANIFEST = "catalog.v2.json";
const MAX_MANIFEST_BYTES = 512 * 1024;
const MAX_SCRIPT_BYTES = 1024 * 1024;
let entriesById = new Map<string, CatalogEntry>();
const inspectedEntries = new Map<
  string,
  { sourceSha256: string; contentSha256: string }
>();

export const getInspectedCatalogEntry = (
  id: string,
  sourceSha256: string,
): { sourceSha256: string; contentSha256: string } | undefined =>
  inspectedEntries.get(`${id}:${sourceSha256}`);

async function readCatalogFile(
  path: string,
  maxBytes: number,
  expectedSha256?: string,
): Promise<string> {
  let data: Buffer;
  if (!app.isPackaged) {
    const root = await realpath(join(app.getAppPath(), "script-catalog"));
    const file = await realpath(join(root, path));
    const withinRoot = relative(root, file);
    if (!withinRoot || withinRoot.startsWith("..") || isAbsolute(withinRoot))
      throw new Error("Недопустимый путь в каталоге");
    const info = await stat(file);
    if (!info.isFile() || info.size > maxBytes)
      throw new Error("Файл каталога слишком большой или недоступен");
    data = await readFile(file);
  } else {
    data = await new Promise<Buffer>((resolve, reject) => {
      const url = BASE_URL + path.split("/").map(encodeURIComponent).join("/");
      const request = get(
        url,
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
            if (size > maxBytes)
              response.destroy(new Error("Файл каталога слишком большой"));
            else chunks.push(chunk);
          });
          response.on("error", reject);
          response.on("end", () => resolve(Buffer.concat(chunks)));
        },
      );
      request.on("timeout", () =>
        request.destroy(new Error("Время загрузки каталога истекло")),
      );
      request.on("error", reject);
    });
  }
  if (data.length > maxBytes) throw new Error("Файл каталога слишком большой");
  if (
    expectedSha256 &&
    createHash("sha256").update(data).digest("hex") !== expectedSha256
  )
    throw new Error(
      "Контрольная сумма скрипта не совпадает с каталогом. Обновите каталог и попробуйте снова.",
    );
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(data);
    if (text.includes("\0")) throw new Error();
    return text;
  } catch {
    throw new Error("Файл каталога должен быть текстом UTF-8");
  }
}

export const loadScriptCatalog = async (): Promise<CatalogEntry[]> => {
  const data = await readCatalogFile(MANIFEST, MAX_MANIFEST_BYTES);
  try {
    const entries = CatalogSchema.parse(JSON.parse(data)).scripts;
    entriesById = new Map(entries.map((entry) => [entry.id, entry]));
    return entries;
  } catch {
    entriesById.clear();
    throw new Error("Каталог содержит некорректные данные");
  }
};

export const loadCatalogScript = async (id: string): Promise<string> => {
  if (typeof id !== "string")
    throw new Error("Недопустимый идентификатор скрипта");
  const entry = entriesById.get(id);
  if (!entry) throw new Error("Скрипт не найден в загруженном каталоге");
  const content = await readCatalogFile(
    entry.path,
    MAX_SCRIPT_BYTES,
    entry.sha256,
  );
  if (!content.length) throw new Error("Файл скрипта пуст");
  inspectedEntries.set(`${id}:${entry.sha256}`, {
    sourceSha256: entry.sha256,
    contentSha256: scriptContentFingerprint(content),
  });
  return content;
};
