import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { oauth, startSession } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "portfolio_oauth_state";

/** GitHub sends the owner back here. Only the owner's account gets a session. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (result: "on" | "denied" | "failed") => Response.redirect(`${url.origin}/?editor=${result}`, 303);
  const app = oauth();
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value ?? "";
  jar.set(STATE_COOKIE, "", { path: "/api/auth", maxAge: 0 });
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code") ?? "";
  if (!app || !code || !expected || state.length !== expected.length || !timingSafeEqual(Buffer.from(state), Buffer.from(expected))) return back("failed");

  try {
    const exchange = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: app.clientId, client_secret: app.clientSecret, code, redirect_uri: `${url.origin}/api/auth/callback` }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const { access_token: token } = (await exchange.json()) as { access_token?: string };
    if (!token) return back("failed");

    const who = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "portfolio-editor" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const { login } = (await who.json()) as { login?: string };

    // The token was only needed to learn who signed in, so it is thrown away.
    void fetch(`https://api.github.com/applications/${app.clientId}/token`, {
      method: "DELETE",
      headers: { Authorization: `Basic ${Buffer.from(`${app.clientId}:${app.clientSecret}`).toString("base64")}`, Accept: "application/vnd.github+json", "User-Agent": "portfolio-editor", "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token }),
    }).catch(() => {});

    if (!login || login.toLowerCase() !== app.owner) return back("denied");
    await startSession(login);
    return back("on");
  } catch {
    return back("failed");
  }
}
