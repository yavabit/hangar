import { promises as fs } from "fs";
import { basename, isAbsolute, join } from "path";
import { SettingsStorage } from "../storage/settings.storage";
import { ProjectsStorage } from "../storage/projects.storage";
import { resolveAliasPath, toAliasPath } from "../../shared/utils/pathAliases";

type Candidate = { name: string; path: string; absolute: string };
const markers = new Set([
  ".git",
  "package.json",
  "Cargo.toml",
  "go.mod",
  "pyproject.toml",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "composer.json",
  "*.sln",
]);
const ignored = new Set([
  "node_modules",
  "dist",
  "build",
  "out",
  "vendor",
  "target",
  "venv",
  "__pycache__",
]);
let cached: { key: string; expires: number; items: Candidate[] } | undefined;
let pending: { key: string; promise: Promise<Candidate[]> } | undefined;

async function scan(
  aliases: ReturnType<typeof SettingsStorage.getAliases>,
): Promise<Candidate[]> {
  const queue = aliases
    .filter((a) => isAbsolute(a.path))
    .map((a) => ({ path: a.path, depth: 0 }));
  const seen = new Set<string>();
  const found: Candidate[] = [];
  while (queue.length && seen.size < 500 && found.length < 250) {
    const current = queue.shift()!;
    const key =
      process.platform === "win32" ? current.path.toLowerCase() : current.path;
    if (seen.has(key)) continue;
    seen.add(key);
    const entries = await fs
      .readdir(current.path, { withFileTypes: true })
      .catch(() => []);
    const isProject = entries.some(
      (entry) =>
        markers.has(entry.name) || entry.name.toLowerCase().endsWith(".sln"),
    );
    if (isProject)
      found.push({
        name: basename(current.path),
        path: toAliasPath(current.path, aliases) ?? current.path,
        absolute: current.path,
      });
    if (current.depth >= 2 || isProject) continue;
    for (const entry of entries) {
      if (queue.length >= 1000) break;
      if (
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        !ignored.has(entry.name.toLowerCase())
      )
        queue.push({
          path: join(current.path, entry.name),
          depth: current.depth + 1,
        });
    }
  }
  return found;
}

export async function findProjectSuggestions(
  query: unknown,
): Promise<{ name: string; path: string }[]> {
  if (
    typeof query !== "string" ||
    query.trim().length < 3 ||
    query.length > 200
  )
    return [];
  const aliases = SettingsStorage.getAliases();
  const key = JSON.stringify(aliases.map(({ alias, path }) => [alias, path]));
  if (!cached || cached.key !== key || cached.expires <= Date.now()) {
    if (!pending || pending.key !== key) {
      const promise = scan(aliases);
      pending = { key, promise };
      void promise
        .then((items) => {
          cached = { key, items, expires: Date.now() + 30000 };
        })
        .finally(() => {
          if (pending?.promise === promise) pending = undefined;
        });
    }
    await pending.promise;
  }
  const existing = new Set(
    ProjectsStorage.getAll().map((p) =>
      resolveAliasPath(p.path, aliases)
        .replace(/[\\/]+/g, "/")
        .replace(/\/$/, "")
        .toLowerCase(),
    ),
  );
  const q = query.trim().toLocaleLowerCase();
  return (cached?.key === key ? cached.items : [])
    .filter(
      (item) =>
        item.name.toLocaleLowerCase().includes(q) &&
        !existing.has(
          item.absolute
            .replace(/[\\/]+/g, "/")
            .replace(/\/$/, "")
            .toLowerCase(),
        ),
    )
    .slice(0, 8)
    .map(({ name, path }) => ({ name, path }));
}
