import { z } from "zod";

export const CatalogEntrySchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  category: z.string().trim().min(1).max(80),
  platforms: z.array(z.enum(["win32", "linux", "darwin"])).min(1),
  type: z.enum(["ps1", "bat", "cmd", "sh"]),
  content: z.string().min(1).max(65536),
});
export const CatalogSchema = z.object({
  version: z.literal(1),
  scripts: z.array(CatalogEntrySchema).max(200),
});
export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;
