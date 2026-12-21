/** Messages from the Contact window. Pure functions, checked in tests/mail.test.ts. */
export interface Mail {
  from: string;
  subject: string;
  body: string;
}
export const LIMITS = { from: 254, subject: 150, body: 5000 };
const ADDRESS = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\.]+(\.[^\s@<>,;:"()[\]\\.]+)+$/;

/**
 * Reads whatever was sent to the server.
 * GUARANTEE: the result is null, or three texts within their limits, with one well-formed
 * address and no line breaks outside the body, so nobody can slip in extra recipients or headers.
 */
export function readMail(input: unknown): Mail | null {
  if (typeof input !== "object" || input === null) return null;
  const { from, subject, body } = input as Record<string, unknown>;
  if (typeof from !== "string" || typeof subject !== "string" || typeof body !== "string") return null;
  const mail = { from: from.trim(), subject: subject.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim(), body: body.trim() };
  if (!ADDRESS.test(mail.from) || !mail.subject || !mail.body) return null;
  return (Object.keys(LIMITS) as (keyof Mail)[]).every((k) => mail[k].length <= LIMITS[k]) ? mail : null;
}

/** Gmail's own "new message" window, filled in. It opens signed in as whoever uses this browser. */
export const gmailUrl = (to: string, subject: string, body: string) =>
  `https://mail.google.com/mail/?${new URLSearchParams({ view: "cm", fs: "1", to, su: subject, body })}`;
export const mailtoUrl = (to: string, subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/**
 * Lets `max` things through per `span` milliseconds for each key.
 * It lives in one server's memory, so it slows abuse down rather than ruling it out.
 */
export function limiter(max: number, span: number) {
  const seen = new Map<string, number[]>();
  return (key: string, now = Date.now()) => {
    const recent = (seen.get(key) ?? []).filter((t) => now - t < span);
    if (recent.length >= max) return false;
    seen.delete(key);
    if (seen.size >= 5000) seen.delete(seen.keys().next().value!);
    seen.set(key, [...recent, now]);
    return true;
  };
}
