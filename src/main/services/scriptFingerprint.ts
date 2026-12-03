import { createHash } from "crypto";

export const scriptContentFingerprint = (content: string): string =>
  createHash("sha256")
    .update(content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"), "utf8")
    .digest("hex");
