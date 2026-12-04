import { store } from "../storage/store";
import { translateErrorMessage } from "../i18n/errors";
import { sendToRenderer } from "../window";
import { UNDO_DURATION_MS } from "../../shared/utils/undoDuration";
import type {
  Folder,
  Project,
  Script,
} from "../../shared/schemas/store.schema";

type Entry = Folder | Project | Script;
type Key = "folders" | "projects" | "scripts";
type Change = { key: Key; id: string; before?: Entry; after?: Entry };
const pending = new Map<
  string,
  { timer: NodeJS.Timeout; undo: () => void; commit?: () => Promise<void> }
>();
const list = (key: Key): Entry[] => store.get(key) ?? [];
const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

export const snapshot = (): Record<Key, Entry[]> => ({
  folders: [...list("folders")],
  projects: [...list("projects")],
  scripts: [...list("scripts")],
});

export function registerUndo(
  before: Record<Key, Entry[]>,
  commit?: () => Promise<void>,
): string {
  const changes: Change[] = [];
  for (const key of ["folders", "projects", "scripts"] as const) {
    const after = list(key);
    const ids = new Set([...before[key], ...after].map((item) => item.id));
    for (const id of ids) {
      const oldItem = before[key].find((item) => item.id === id);
      const newItem = after.find((item) => item.id === id);
      if (!same(oldItem, newItem))
        changes.push({ key, id, before: oldItem, after: newItem });
    }
  }
  const token = crypto.randomUUID();
  const finish = async (): Promise<void> => {
    const entry = pending.get(token);
    if (!entry) return;
    pending.delete(token);
    try {
      await entry.commit?.();
    } catch (error) {
      sendToRenderer(
        "app:undo-error",
        translateErrorMessage(
          error instanceof Error ? error.message : String(error),
        ),
      );
    }
  };
  const timer = setTimeout(() => void finish(), UNDO_DURATION_MS);
  const undo = (): void => {
    for (const change of changes) {
      if (
        !same(
          list(change.key).find((item) => item.id === change.id),
          change.after,
        )
      )
        throw new Error(
          "Связанные данные изменились; отмена невозможна без потери изменений",
        );
    }
    const result = snapshot();
    for (const change of changes) {
      result[change.key] = result[change.key].filter(
        (item) => item.id !== change.id,
      );
      if (change.before) result[change.key].push(change.before);
    }
    const folderIds = new Set(
      (result.folders as Folder[]).map((item) => item.id),
    );
    if (
      (result.folders as Folder[]).some(
        (item) => item.parentId && !folderIds.has(item.parentId),
      ) ||
      (result.projects as Project[]).some(
        (item) => item.folderId && !folderIds.has(item.folderId),
      )
    )
      throw new Error("Родительская папка больше не существует");
    for (const key of ["folders", "projects", "scripts"] as const) {
      if (changes.some((change) => change.key === key))
        store.set(key, result[key] as never);
    }
  };
  pending.set(token, { timer, undo, commit });
  return token;
}

export function undoDeletion(token: string): void {
  const entry = pending.get(token);
  if (!entry) throw new Error("Время отмены истекло");
  entry.undo();
  clearTimeout(entry.timer);
  pending.delete(token);
}

export async function finishPendingDeletions(): Promise<void> {
  const entries = [...pending.values()];
  pending.clear();
  for (const entry of entries) {
    clearTimeout(entry.timer);
    await entry.commit?.().catch(() => undefined);
  }
}
