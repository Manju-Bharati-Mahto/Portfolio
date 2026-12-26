import { json, owner } from "@/lib/server/auth";
import { canSave, mode } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Whether the person asking is the signed-in owner, and whether saving works here. */
export async function GET() {
  const login = await owner();
  return json({ owner: login, canSave: !!login && canSave(), store: login ? mode() : undefined });
}
