import { json, owner } from "@/lib/server/auth";
import { mode, readContent } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/**
 * The live content. Visitors share a copy cached for ten seconds, so a save shows
 * for everyone within about that long. The signed-in owner always gets it fresh.
 */
export async function GET(request: Request) {
  const fresh = new URL(request.url).searchParams.has("fresh") && !!(await owner());
  try {
    const stored = await readContent(fresh);
    const cache = fresh || mode() === "disk" ? "no-store" : "public, max-age=0, s-maxage=10, stale-while-revalidate=50";
    return json(stored, 200, { "Cache-Control": cache });
  } catch {
    return json({ error: "Couldn't read the content." }, 502);
  }
}
