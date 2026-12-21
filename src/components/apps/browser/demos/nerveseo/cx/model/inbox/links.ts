import { demos } from "@/config/demos";
/** The address copied links start with. The demo browser shows the app under it. */
export const ORIGIN = `https://${demos.nerveseo.host}`;

export function linkInBody(body: string | null | undefined): string | null {
  const m = /:\s(https?:\/\/\S+)\s*$/.exec((body ?? "").trim());
  return m ? m[1] : null;
}

const commentPart = (id: string) => (id.includes("_") ? id.slice(id.lastIndexOf("_") + 1) : id);

export function publicLink(t: { threadKey?: string | null; mentionUrl?: string | null; postUrl?: string | null; firstBody?: string | null; commentId?: string | null }): string | null {
  if (t.mentionUrl) return t.mentionUrl;
  const key = t.threadKey ?? "";
  const posted = linkInBody(t.firstBody) ?? t.postUrl ?? null;
  const meta = /^(fbc|fbp|fbr|igc|igm|igt):([^:]+)/.exec(key);
  if (meta) {
    const [, kind, id] = meta;
    if (kind === "fbc") {
      const base = posted ?? `https://facebook.example/${id.split("_")[0]}`;
      const comment = commentPart(t.commentId || id);
      return `${base}${base.includes("?") ? "&" : "?"}comment_id=${encodeURIComponent(comment)}`;
    }
    if (kind === "fbp" || kind === "fbr") return posted ?? `https://facebook.example/${id}`;
    return posted;
  }
  const li = key.split("|");
  if ((li[0] === "lic" || li[0] === "lip") && li[1]) return `https://linkedin.example/feed/update/${li[1]}/`;
  return posted;
}

export function appTicketLink(ticketId: string, brand: string, origin = ORIGIN) {
  return `${origin.replace(/\/$/, "")}/cx/ticket/${ticketId}?brand=${encodeURIComponent(brand)}`;
}

export function ticketLink(t: Parameters<typeof publicLink>[0] & { ticketId: string; brand: string }) {
  return publicLink(t) ?? appTicketLink(t.ticketId, t.brand);
}
