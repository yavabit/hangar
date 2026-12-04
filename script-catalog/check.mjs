import { createHash } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import { dirname, isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const error = (message) => {
  throw new Error(message);
};

async function check() {
  const rawManifest = await readFile(join(root, "catalog.v2.json"));
  if (rawManifest.length > 512 * 1024) error("Манифест больше 512 КБ");
  const manifest = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(rawManifest),
  );
  if (
    manifest.version !== 2 ||
    !Array.isArray(manifest.scripts) ||
    manifest.scripts.length > 200
  )
    error("Некорректная версия или список скриптов");
  const ids = new Set();
  const paths = new Set();
  const catalogRoot = await realpath(join(root, "scripts"));
  for (const item of manifest.scripts) {
    if (
      typeof item.id !== "string" ||
      !/^[a-z0-9-]{1,80}$/.test(item.id) ||
      ids.has(item.id)
    )
      error(`Недопустимый или повторяющийся id: ${item.id}`);
    ids.add(item.id);
    if (item.localizations !== undefined) {
      if (
        !item.localizations ||
        typeof item.localizations !== "object" ||
        Array.isArray(item.localizations)
      )
        error(`${item.id}: неверные локализации`);
      for (const [locale, translation] of Object.entries(item.localizations)) {
        if (
          !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(locale) ||
          !translation ||
          typeof translation !== "object" ||
          Array.isArray(translation) ||
          ![
            translation.name,
            translation.description,
            translation.category,
          ].every(
            (value, i) =>
              typeof value === "string" &&
              value.trim().length > 0 &&
              value.trim().length <= [100, 500, 80][i],
          )
        )
          error(`${item.id}: неверная локализация ${locale}`);
      }
    }
    if (
      ![item.name, item.description, item.category].every(
        (value, i) =>
          typeof value === "string" &&
          value.trim().length > 0 &&
          value.trim().length <= [100, 500, 80][i],
      )
    )
      error(`${item.id}: неверные метаданные`);
    if (
      !Array.isArray(item.platforms) ||
      !item.platforms.length ||
      !item.platforms.every((platform) =>
        ["win32", "linux", "darwin"].includes(platform),
      )
    )
      error(`${item.id}: неверные платформы`);
    if (
      !["ps1", "bat", "cmd", "sh"].includes(item.type) ||
      typeof item.path !== "string" ||
      item.path.length > 240 ||
      !/^scripts\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\.(?:ps1|bat|cmd|sh)$/.test(
        item.path,
      ) ||
      !item.path.endsWith(`.${item.type}`) ||
      paths.has(item.path)
    )
      error(`${item.id}: неверный или повторяющийся путь`);
    paths.add(item.path);
    if (typeof item.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(item.sha256))
      error(`${item.id}: неверный SHA-256`);
    const file = await realpath(join(root, item.path));
    const withinRoot = relative(catalogRoot, file);
    if (!withinRoot || withinRoot.startsWith("..") || isAbsolute(withinRoot))
      error(`${item.id}: файл за пределами каталога`);
    const info = await stat(file);
    if (!info.isFile() || info.size === 0 || info.size > 1024 * 1024)
      error(`${item.id}: файл пуст или больше 1 МБ`);
    const data = await readFile(file);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(data);
    if (text.includes("\0")) error(`${item.id}: файл не является текстовым`);
    if (data.includes(13)) error(`${item.id}: используйте переносы строк LF`);
    if (createHash("sha256").update(data).digest("hex") !== item.sha256)
      error(`${item.id}: SHA-256 не совпадает с файлом`);
  }
  console.log(`Каталог проверен: ${ids.size} скриптов`);
}

check().catch((err) => {
  console.error(`Ошибка каталога: ${err.message}`);
  process.exitCode = 1;
});
