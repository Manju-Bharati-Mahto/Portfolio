import { createHash } from "node:crypto";

/** The id git gives a file with these bytes, the same one GitHub reports. */
export function blobSha(bytes: Uint8Array): string {
  return createHash("sha1").update(`blob ${bytes.byteLength}\0`).update(bytes).digest("hex");
}
