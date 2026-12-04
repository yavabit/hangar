import { z } from "zod";

export const CatalogEntrySchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .max(80),
    name: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(500),
    category: z.string().trim().min(1).max(80),
    localizations: z
      .record(
        z.string().regex(/^[a-z]{2}(?:-[A-Z]{2})?$/),
        z.object({
          name: z.string().trim().min(1).max(100),
          description: z.string().trim().min(1).max(500),
          category: z.string().trim().min(1).max(80),
        }),
      )
      .optional(),
    platforms: z.array(z.enum(["win32", "linux", "darwin"])).min(1),
    type: z.enum(["ps1", "bat", "cmd", "sh"]),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    path: z
      .string()
      .max(240)
      .regex(
        /^scripts\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\.(?:ps1|bat|cmd|sh)$/,
      ),
  })
  .refine(
    (entry) => entry.path.endsWith(`.${entry.type}`),
    "Тип скрипта не совпадает с расширением файла",
  );
export const CatalogSchema = z.object({
  version: z.literal(2),
  scripts: z
    .array(CatalogEntrySchema)
    .max(200)
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      "Идентификаторы скриптов должны быть уникальны",
    )
    .refine(
      (items) => new Set(items.map((item) => item.path)).size === items.length,
      "Пути скриптов должны быть уникальны",
    ),
});
export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;
export type CatalogEntryWithContent = CatalogEntry & { content: string };
