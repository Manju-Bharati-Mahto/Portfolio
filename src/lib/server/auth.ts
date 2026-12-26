import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { mode } from "./store";
import { HINT_COOKIE, seal, SESSION_COOKIE, SESSION_DAYS, unseal } from "./session";

/**
 * Who may edit: only the GitHub account named in OWNER_GITHUB_LOGIN, after signing
 * in through the GitHub app set up for this site. While developing without those
 * settings, "Switch user" signs you straight in as the local owner.
 */
const LOCAL_OWNER = "local-owner";

export function oauth() {
  const clientId = process.env.GITHUB_CLIENT_ID ?? "";
  const clientSecret = process.env.GITHUB_CLIENT_SECRET ?? "";
  const owner = (process.env.OWNER_GITHUB_LOGIN ?? "").trim().toLowerCase();
  return clientId && clientSecret && owner && secret() ? { clientId, clientSecret, owner } : null;
}

/** Signing in without GitHub: only while developing with content on this computer. */
export const localSignIn = () => process.env.NODE_ENV === "development" && mode() === "disk" && !oauth();

/**
 * SESSION_SECRET signs the cookie. While developing without one, a random key is made
 * once per server run, kept on globalThis because saving reloads this module.
 */
function secret(): string {
  const set = process.env.SESSION_SECRET ?? "";
  if (set.length >= 32) return set;
  if (process.env.NODE_ENV !== "development") return "";
  const shared = globalThis as { __devSessionSecret?: string };
  return (shared.__devSessionSecret ??= randomBytes(32).toString("hex"));
}

/** The signed-in owner's login, or null for everyone else. */
export async function owner(): Promise<string | null> {
  const key = secret();
  if (!key) return null;
  const session = await unseal((await cookies()).get(SESSION_COOKIE)?.value, key);
  if (!session) return null;
  const allowed = oauth()?.owner ?? (localSignIn() ? LOCAL_OWNER : null);
  return allowed && session.login.toLowerCase() === allowed ? session.login : null;
}

const secure = () => process.env.NODE_ENV !== "development";

export async function startSession(login: string) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await seal({ login, exp: Date.now() + maxAge * 1000 }, secret()), { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge });
  jar.set(HINT_COOKIE, "1", { httpOnly: false, secure: secure(), sameSite: "lax", path: "/", maxAge });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(HINT_COOKIE);
}

export const signInLocally = () => startSession(LOCAL_OWNER);

/** Requests that change something must come from a page on this site. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !!origin && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}

export const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
