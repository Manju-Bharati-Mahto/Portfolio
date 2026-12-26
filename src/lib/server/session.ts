/**
 * The owner's sign-in, kept in a cookie the server signs: "<payload>.<signature>",
 * both base64url. Nothing secret is inside it, and changing a byte breaks the
 * signature. Kept free of path aliases so the tests can load it directly.
 */

export interface Session {
  /** The GitHub login that signed in */
  login: string;
  /** When it stops working, in milliseconds since 1970 */
  exp: number;
}

export const SESSION_COOKIE = "portfolio_owner";
/** Not secret: only tells the page to ask whether someone is signed in. */
export const HINT_COOKIE = "portfolio_editor";
export const SESSION_DAYS = 7;

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) return null;
  return new Uint8Array(Buffer.from(value, "base64url"));
}

function key(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function seal(session: Session, secret: string): Promise<string> {
  const payload = encoder.encode(JSON.stringify(session));
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret), payload));
  return `${toBase64Url(payload)}.${toBase64Url(signature)}`;
}

/** The session inside a cookie, or null if it is forged, damaged or expired. */
export async function unseal(token: string | undefined, secret: string, now = Date.now()): Promise<Session | null> {
  if (!token || token.length > 1000) return null;
  const [payloadPart, signaturePart, extra] = token.split(".");
  if (extra !== undefined || !payloadPart || !signaturePart) return null;
  const payload = fromBase64Url(payloadPart);
  const signature = fromBase64Url(signaturePart);
  if (!payload || !signature) return null;
  // verify() compares in constant time.
  if (!(await crypto.subtle.verify("HMAC", await key(secret), signature, payload))) return null;
  try {
    const session: unknown = JSON.parse(new TextDecoder().decode(payload));
    if (typeof session !== "object" || session === null) return null;
    const { login, exp } = session as Record<string, unknown>;
    if (typeof login !== "string" || typeof exp !== "number" || exp <= now) return null;
    return { login, exp };
  } catch {
    return null;
  }
}
