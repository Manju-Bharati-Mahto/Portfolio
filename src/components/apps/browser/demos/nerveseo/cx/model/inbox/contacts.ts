import { isDone } from "@/lib/demos/nerveseo-cx";
import { sentimentOf } from "../../data/mood";
import type { CxData } from "../../store";
import { threads } from "./store";

export type ContactListRow = { id: string; name: string; email: string | null; phone: string | null; handles: Record<string, string>; tags: string[]; first_seen: string; last_seen: string; tickets: number; open: number; channels: string[]; sentiment: string | null };

export function listContacts(d: CxData, f: { q?: string; tag?: string; channel?: string }): ContactListRow[] {
  const of = new Map<string, typeof d.tickets>();
  for (const t of d.tickets) of.set(t.contact_id, [...(of.get(t.contact_id) ?? []), t]);
  const q = f.q?.trim().toLowerCase();
  return d.contacts
    .filter((c) => (!q || [c.name, c.email, c.phone, ...Object.values(c.handles)].some((v) => v?.toLowerCase().includes(q))) && (!f.tag || c.tags.includes(f.tag)))
    .map((c) => {
      const mine = of.get(c.id) ?? [], last = [...mine].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
      return { id: c.id, name: c.name, email: c.email, phone: c.phone, handles: c.handles, tags: c.tags, first_seen: c.first_seen, last_seen: c.last_seen, tickets: mine.length, open: mine.filter((t) => !isDone(t)).length, channels: [...new Set(mine.map((t) => t.channel_kind))], sentiment: last?.sentiment ?? null };
    })
    .filter((c) => !f.channel || c.channels.includes(f.channel))
    .sort((a, b) => b.last_seen.localeCompare(a.last_seen));
}
export const contactTags = (d: CxData) => [...new Set(d.contacts.flatMap((c) => c.tags))].sort();

/** One customer with everything they ever wrote, on every channel. */
export function getContact(d: CxData, id: string) {
  const contact = d.contacts.find((c) => c.id === id);
  if (!contact) return null;
  const tickets = d.tickets.filter((t) => t.contact_id === id).sort((a, b) => b.updated_at.localeCompare(a.updated_at)), by = threads(d.messages);
  const messages = tickets.flatMap((t) => (by.get(t.id) ?? []).filter((m) => m.direction !== "note").map((m) => ({ id: m.id, ticket_id: t.id, number: t.number, channel_kind: t.channel_kind, direction: m.direction, author_name: m.author_name, body: m.body.slice(0, 600), created_at: m.created_at }))).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const handles = Object.values(contact.handles), ids = new Set(tickets.map((t) => t.id));
  const mentions = d.mentions.filter((m) => (m.ticket_id && ids.has(m.ticket_id)) || (handles.includes(m.author_handle))).slice(0, 100).map((m) => ({ id: m.id, source: m.source, url: m.url as string | null, author: m.author, title: m.title, body: m.body.slice(0, 400), sentiment: m.sentiment as string | null, published_at: m.published_at as string | null }));
  const notes = [...contact.notes].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((n) => ({ id: n.id, author_name: n.author, body: n.body, created_at: n.created_at }));
  return { contact, tickets: tickets.map((t) => ({ id: t.id, number: t.number, subject: t.subject, status: t.status as string, priority: t.priority, channel_kind: t.channel_kind, sentiment: t.sentiment as string | null, csat: t.csat, created_at: t.created_at, updated_at: t.updated_at })), messages, mentions, notes, trend: sentimentTrend(messages.filter((m) => m.direction === "in")) };
}
export type ContactDetail = NonNullable<ReturnType<typeof getContact>>;

/** Weekly average mood (-1 to 1) of the customer's own messages, read from their words. */
export function sentimentTrend(messages: { body: string; created_at: string }[]) {
  const weeks = new Map<string, { sum: number; n: number; pos: number; neg: number }>();
  for (const m of messages) {
    const at = new Date(m.created_at), monday = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate() - ((at.getUTCDay() + 6) % 7))).toISOString().slice(0, 10);
    const s = sentimentOf(m.body), w = weeks.get(monday) ?? { sum: 0, n: 0, pos: 0, neg: 0 };
    weeks.set(monday, { sum: w.sum + s.score, n: w.n + 1, pos: w.pos + Number(s.label === "positive"), neg: w.neg + Number(s.label === "negative") });
  }
  return [...weeks].sort(([a], [b]) => a.localeCompare(b)).map(([week, w]) => ({ week, score: Math.round((w.sum / w.n) * 100) / 100, messages: w.n, positive: w.pos, negative: w.neg }));
}

const digits = (v: string | null) => (v ?? "").replace(/\D/g, "").slice(-9);
export function duplicateCandidates(d: CxData, id: string) {
  const c = d.contacts.find((x) => x.id === id);
  if (!c) return [];
  const same = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase(), local = c.email?.split("@")[0] ?? "";
  return d.contacts.filter((x) => x.id !== id).flatMap((x) => {
    const reason = digits(c.phone) && digits(x.phone) === digits(c.phone) ? "Same phone" : same(x.name, c.name) ? "Same name" : local.length > 3 && same(x.email?.split("@")[0] ?? null, local) ? "Similar email" : null;
    return reason ? [{ id: x.id, name: x.name, email: x.email, phone: x.phone, reason }] : [];
  }).slice(0, 10);
}
