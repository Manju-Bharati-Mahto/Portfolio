import { cleanContent, MEDIA_PATH } from "@/lib/content";
import { json, owner, sameOrigin } from "@/lib/server/auth";
import { canSave, commitContent, Conflict } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Saves the owner's edits for everyone, as one commit. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden" }, 403);
  if (!(await owner())) return json({ error: "Sign in first." }, 401);
  if (!canSave()) return json({ error: "Saving isn't set up on this site." }, 503);

  const raw = await request.text();
  if (raw.length > 2_000_000) return json({ error: "That's too much to save at once." }, 413);
  let input: { base?: unknown; content?: unknown; uploads?: unknown };
  try {
    input = JSON.parse(raw);
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  if (typeof input.base !== "string" || !/^[0-9a-f]{40}$/.test(input.base)) return json({ error: "Bad request" }, 400);

  const uploads: Record<string, string> = {};
  for (const [path, ref] of Object.entries(typeof input.uploads === "object" && input.uploads ? input.uploads : {})) {
    if (!MEDIA_PATH.test(path) || typeof ref !== "string" || !/^[0-9a-f]{40}$/.test(ref)) return json({ error: "Bad request" }, 400);
    uploads[path] = ref;
  }

  try {
    return json(await commitContent(input.base, cleanContent(input.content), uploads));
  } catch (error) {
    if (error instanceof Conflict) return json({ error: "This content was changed somewhere else since you opened it. Reload to get the latest, then make your edit again." }, 409);
    return json({ error: "Couldn't save. Nothing was changed; try again." }, 502);
  }
}
