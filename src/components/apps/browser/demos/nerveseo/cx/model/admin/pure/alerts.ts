
export type AlertFilters = { keywords: string[]; exclude: string[]; channels: string[]; sentiments: string[]; priorities: string[]; minItems: number };
export type AlertDelivery = { inapp: boolean; emails: string[]; bcc: string[]; slack: boolean; telegram: boolean };
export type ActiveHours = { start: string; end: string; timezone: string; days: number[] } | null;
export type AlertItem = { id: string; kind: "ticket" | "mention"; title: string; body: string; channel: string; sentiment: string | null; priority: string | null; author: string; url: string; at: string };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (text: string, p: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(p)}`, "iu").test(text);

export function matchAlert(f: AlertFilters, item: AlertItem) {
  const text = `${item.title}\n${item.body}`;
  if (f.keywords.length && !f.keywords.some((k) => has(text, k))) return false;
  if (f.exclude.some((k) => has(text, k))) return false;
  if (f.channels.length && !f.channels.includes(item.channel)) return false;
  if (f.sentiments.length && !f.sentiments.includes(item.sentiment ?? "")) return false;
  if (f.priorities.length && item.kind === "ticket" && !f.priorities.includes(item.priority ?? "")) return false;
  return true;
}

export const TELEGRAM_MIN_INTERVAL_MIN = 10;
export const validSlackWebhook = (u: string) => /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]+$/.test(u.trim());
export const validTelegramToken = (t: string) => /^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(t.trim());
