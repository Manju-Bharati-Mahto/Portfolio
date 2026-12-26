import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { localSignIn, oauth, signInLocally } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "portfolio_oauth_state";

/** "Switch user": sends the owner to GitHub to sign in. */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  if (localSignIn()) {
    await signInLocally();
    return Response.redirect(`${origin}/?editor=on`, 303);
  }
  const app = oauth();
  if (!app) return Response.redirect(`${origin}/?editor=unavailable`, 303);

  const state = randomBytes(24).toString("base64url");
  (await cookies()).set(STATE_COOKIE, state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/auth", maxAge: 600 });
  const to = new URL("https://github.com/login/oauth/authorize");
  to.searchParams.set("client_id", app.clientId);
  to.searchParams.set("redirect_uri", `${origin}/api/auth/callback`);
  to.searchParams.set("state", state);
  to.searchParams.set("allow_signup", "false");
  // No scope: the site only needs to know who signed in, not to act for them.
  return Response.redirect(to.toString(), 303);
}
