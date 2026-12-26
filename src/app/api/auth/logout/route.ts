import { endSession, json, sameOrigin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden" }, 403);
  await endSession();
  return json({ ok: true });
}
