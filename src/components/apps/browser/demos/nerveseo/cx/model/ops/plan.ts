import type { CxData } from "../../store";
import { monthSeries } from "./model";

/** The five months before this one. The demo only holds recent tickets, so older totals are made up. */
const PAST = [{ tickets: 31, messagesIn: 74, messagesOut: 69, mentions: 88 }, { tickets: 36, messagesIn: 81, messagesOut: 77, mentions: 97 }, { tickets: 33, messagesIn: 79, messagesOut: 72, mentions: 91 }, { tickets: 41, messagesIn: 98, messagesOut: 90, mentions: 112 }, { tickets: 38, messagesIn: 93, messagesOut: 88, mentions: 104 }];
const MB = 1_048_576;

export function planUsage(d: CxData) {
  const roles: Record<string, number> = { admin: 0, supervisor: 0, agent: 0, viewer: 0 };
  for (const a of d.agents) if (a.role !== "owner") roles[a.role] = (roles[a.role] ?? 0) + 1;
  const kinds = [...new Set(d.channels.map((c) => c.kind))].sort();
  const channels = kinds.map((kind) => {
    const list = d.channels.filter((c) => c.kind === kind), count = (s: string) => list.filter((c) => c.status === s).length;
    return { kind, active: count("active"), paused: count("paused"), error: count("error"), lastSynced: list.map((c) => d.settings.profiles[c.id]?.last_synced_at ?? "").sort().pop() || null };
  });
  const now = { tickets: d.tickets.length, messagesIn: d.messages.filter((m) => m.direction === "in").length, messagesOut: d.messages.filter((m) => m.direction === "out").length, mentions: d.mentions.length };
  const volume = monthSeries([]).map((m, i) => ({ month: m.month, ...(PAST[i] ?? now) }));
  const files = d.publish.assets;
  return {
    seats: { total: d.agents.length, owner: d.agents.find((a) => a.role === "owner") ?? null, roles },
    channels, volume, contacts: d.contacts.length,
    storage: { inboxBytes: 46 * MB, inboxFiles: 23, pubBytes: files.reduce((n, f) => n + f.size, 0), pubFiles: files.length, pubQuotaMb: d.publish.settings.quotaMb },
    spend: { spent: 6.4, budget: 25, cap: 50, globalCap: 200, ownerName: d.agents.find((a) => a.role === "owner")?.name ?? "Brand owner", endpoints: [{ endpoint: "business_data/google/reviews", calls: 64, reserved: 3.2 }, { endpoint: "serp/google/news", calls: 210, reserved: 2.1 }, { endpoint: "content_analysis/search", calls: 22, reserved: 1.1 }] },
  };
}
