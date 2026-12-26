import { MEDIA_PATH } from "@/lib/content";
import { mode, readMedia } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", pdf: "application/pdf" };

/**
 * An uploaded photo or PDF. Each upload gets a new name and is never changed in
 * place, so browsers and the CDN may keep it for a year.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const file = (await params).path.join("/");
  if (!MEDIA_PATH.test(file)) return new Response("Not found", { status: 404 });
  let bytes: Uint8Array<ArrayBuffer> | null;
  try {
    bytes = (await readMedia(file)) as Uint8Array<ArrayBuffer> | null;
  } catch {
    return new Response("Couldn't fetch the file", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
  if (!bytes) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(bytes, {
    headers: {
      "Content-Type": types[file.split(".").pop()!],
      "Cache-Control": mode() === "github" ? "public, max-age=31536000, immutable" : "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
