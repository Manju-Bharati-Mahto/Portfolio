import { MEDIA_PATH } from "@/lib/content";
import { json, owner, sameOrigin } from "@/lib/server/auth";
import { canSave, putMedia } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Hosts cap a request at about 4.5 MB; photos are shrunk in the browser first. */
const MAX = 4 * 1024 * 1024;

/** What the first bytes of each kind of file look like. */
function kind(bytes: Uint8Array): string | null {
  const starts = (...b: number[]) => b.every((v, i) => bytes[i] === v);
  if (starts(0xff, 0xd8, 0xff)) return "jpg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (starts(0x47, 0x49, 0x46, 0x38)) return "gif";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "webp";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "pdf";
  return null;
}

/** Stores one photo or PDF for the next save. The owner only. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden" }, 403);
  if (!(await owner())) return json({ error: "Sign in first." }, 401);
  if (!canSave()) return json({ error: "Saving isn't set up on this site." }, 503);

  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!MEDIA_PATH.test(path)) return json({ error: "Not a name the site can keep." }, 400);
  if (Number(request.headers.get("content-length") ?? 0) > MAX) return json({ error: "That file is over 4 MB." }, 413);

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.byteLength || bytes.byteLength > MAX) return json({ error: "That file is empty or over 4 MB." }, 413);
  if (kind(bytes) !== path.split(".").pop()) return json({ error: "Only JPEG, PNG, WebP, GIF and PDF files can be uploaded." }, 415);

  try {
    return json({ ref: await putMedia(path, bytes) });
  } catch {
    return json({ error: "Couldn't store the file. Try again." }, 502);
  }
}
