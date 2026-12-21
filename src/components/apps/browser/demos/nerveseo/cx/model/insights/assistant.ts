import { isDone } from "@/lib/demos/nerveseo-cx";
import type { ChatSource } from "../../slices/listening";
import type { CxData } from "../../store";
import { sourceLabel } from "../listening/sources";
import { inboxStats } from "../inbox/store";
import { searchKb } from "./kb";
import { searchVault } from "./vault";

const DAY = 86_400_000;
const pct = (n: number, all: number) => (all ? Math.round((n / all) * 100) : 0);

/**
 * Answers a question from the demo's own records. The real app lets an AI model choose the look-ups;
 * here fixed rules choose them, so every figure can be checked on the other pages.
 */
export function answer(d: CxData, question: string, now = Date.now()): { text: string; sources: ChatSource[] } {
  const q = question.toLowerCase(), days = /week/.test(q) ? 7 : /90|quarter/.test(q) ? 90 : 30, parts: string[] = [], sources: ChatSource[] = [];
  const since = new Date(now - days * DAY).toISOString(), before = new Date(now - 2 * days * DAY).toISOString(), span = `last ${days} days`;
  const recent = d.mentions.filter((m) => m.published_at >= since), prior = d.mentions.filter((m) => m.published_at >= before && m.published_at < since);
  const bySource = [...new Set(recent.map((m) => m.source))].map((s) => {
    const rows = recent.filter((m) => m.source === s), bad = rows.filter((m) => m.sentiment === "negative").length, good = rows.filter((m) => m.sentiment === "positive").length;
    return { s, n: rows.length, bad: pct(bad, rows.length), good: pct(good, rows.length), rows };
  }).sort((a, b) => b.n - a.n);
  const named = bySource.filter((x) => q.includes(x.s) || q.includes(sourceLabel(x.s).toLowerCase()));
  const data = (label: string, url: string) => sources.push({ kind: "data", label, url: `${url}${url.includes("?") ? "&" : "?"}brand=${d.brand.id}` });

  if (/complain|issue|problem|intent|ticket|support|open|sla|csat/.test(q)) {
    const tickets = d.tickets.filter((t) => t.created_at >= since), moans = tickets.filter((t) => t.intent === "complaint" || t.sentiment === "negative");
    const tags = [...new Set(moans.flatMap((t) => t.tags))].map((g) => ({ g, n: moans.filter((t) => t.tags.includes(g)).length })).sort((a, b) => b.n - a.n).slice(0, 5), st = inboxStats(d);
    parts.push(`**Support, ${span}:** ${tickets.length} new tickets, ${moans.length} of them complaints or negative. ${st.open} are open now, ${st.breached} past their SLA${st.csat == null ? "" : `, and CSAT is ${st.csat.toFixed(1)} of 5`}.`);
    if (tags.length) parts.push(`Most common labels on the complaints:\n${tags.map((x) => `- ${x.g}: ${x.n}`).join("\n")}`);
    const oldest = d.tickets.filter((t) => !isDone(t)).sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    if (oldest) parts.push(`The oldest open ticket is #${oldest.number}, "${oldest.subject}".`);
    data("Tickets", "/cx/inbox?view=all");
  }
  if (named.length) {
    parts.push(`**${named.map((x) => sourceLabel(x.s)).join(" and ")}, ${span}:**\n${named.map((x) => `- ${sourceLabel(x.s)}: ${x.n} mentions, ${x.good}% positive, ${x.bad}% negative`).join("\n")}`);
    const latest = named.flatMap((x) => x.rows).sort((a, b) => b.published_at.localeCompare(a.published_at)).slice(0, 3);
    parts.push(`Latest:\n${latest.map((m) => `- ${m.author}: ${(m.title || m.body).slice(0, 110)}`).join("\n")}`);
    named.forEach((x) => data(`${sourceLabel(x.s)} mentions`, `/cx/listening/platforms?source=${x.s}`));
  } else if (/negative|worst/.test(q) && bySource.length) {
    const worst = [...bySource].filter((x) => x.n >= 5).sort((a, b) => b.bad - a.bad).slice(0, 3);
    parts.push(`**${sourceLabel(worst[0].s)}** is the most negative platform, with ${worst[0].bad}% of ${worst[0].n} mentions in the ${span}.${worst.length > 1 ? ` Next: ${worst.slice(1).map((x) => `${sourceLabel(x.s)} (${x.bad}%)`).join(", ")}.` : ""}`);
    data("Platform sentiment", "/cx/listening/platforms");
  } else if (/mention|platform|sentiment|talk|people|social/.test(q)) {
    const share = (rows: typeof recent) => pct(rows.filter((m) => m.sentiment === "negative").length, rows.length);
    parts.push(`**${recent.length} mentions** in the ${span}, against ${prior.length} in the period before. ${share(recent)}% are negative, it was ${share(prior)}%.`);
    parts.push(bySource.slice(0, 6).map((x) => `- ${sourceLabel(x.s)}: ${x.n} (${x.bad}% negative)`).join("\n"));
    data("Social listening", "/cx/listening");
  }
  const docs = searchVault(d, question), articles = searchKb(d, question, 2);
  if (!parts.length || /fee|hostel|policy|rule|admission|refund|scholarship|document|when|how do/.test(q)) {
    for (const v of docs) {
      parts.push(`From **${v.title}**: ${v.snippet}`);
      sources.push({ kind: "vault", label: v.title });
    }
    for (const a of articles) {
      parts.push(`From the article **${a.title}**: ${a.snippet}`);
      sources.push({ kind: "kb", label: a.title, url: a.url });
    }
  }
  if (!parts.length) return { text: "I found nothing about that in the mentions, the tickets or your documents. Try a platform, a period, a complaint type, or a word from one of your policies.", sources: [] };
  return { text: parts.join("\n\n"), sources };
}

/** A leadership summary of one period against the one before. */
export function brief(d: CxData, period: "weekly" | "monthly", now = Date.now()) {
  const days = period === "weekly" ? 7 : 30, since = new Date(now - days * DAY).toISOString(), before = new Date(now - 2 * days * DAY).toISOString();
  const t1 = d.tickets.filter((t) => t.created_at >= since).length, t0 = d.tickets.filter((t) => t.created_at >= before && t.created_at < since).length;
  const m1 = d.mentions.filter((m) => m.published_at >= since), m0 = d.mentions.filter((m) => m.published_at >= before && m.published_at < since).length, st = inboxStats(d);
  const moved = (a: number, b: number) => (b ? `${a >= b ? "up" : "down"} ${Math.abs(Math.round(((a - b) / b) * 100))}%` : "no earlier figure");
  return [
    `Volume: ${t1} new tickets in the last ${days} days (${moved(t1, t0)}).`,
    `Speed: ${st.frt_min == null ? "no first replies yet" : `median first response ${Math.round(st.frt_min)} minutes`}. ${st.breached} open tickets are past their SLA.`,
    `Satisfaction: ${st.csat == null ? "no ratings in this period" : `${st.csat.toFixed(1)} of 5 from ${st.csat_n} ratings`}.`,
    `Listening: ${m1.length} mentions (${moved(m1.length, m0)}), ${pct(m1.filter((m) => m.sentiment === "negative").length, m1.length)}% negative.`,
    `Next step: clear the ${st.breached} late tickets first, then the ${st.unassigned} nobody has picked up.`,
  ].join("\n");
}
