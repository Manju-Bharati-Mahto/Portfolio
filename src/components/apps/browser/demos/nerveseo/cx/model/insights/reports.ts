import { tzOffset } from "./metrics";
import { agentBreaches, bucketKey, groupSummaries, replyTats, summarize, tat, type Basis, type HoursCfg, type Interval } from "./reports-math";
import type { CxData } from "../../store";
import type { Priority } from "@/lib/demos/nerveseo-cx";

export interface RTicket {
  id: string; number: number; subject: string; status: string; priority: Priority; channel_kind: string; assignee_id: string | null; agent: string | null;
  created_at: string; first_response_at: string | null; resolved_at: string | null; first_response_due: string | null; resolution_due: string | null; csat: number | null;
}
export interface RMessage { ticket_id: string; direction: "in" | "out" | "note"; created_at: string; author_user_id: string | null; author: string | null }

const between = (iso: string | null, from: Date, to: Date) => !!iso && Date.parse(iso) >= from.getTime() && Date.parse(iso) <= to.getTime();
const names = (d: CxData) => new Map(d.agents.map((a) => [a.id, a.name]));
const OPEN = new Set(["new", "open", "pending", "on_hold"]);
const AUTOMATIC = /^(queue|system|workflow|automation.*|.*\(survey\).*)$/i;

/** Tickets created or finished in the window, and every message sent in it. */
export function loadReportData(d: CxData, from: Date, to: Date) {
  const who = names(d);
  const tickets = d.tickets.filter((t) => between(t.created_at, from, to) || between(t.resolved_at, from, to)).map((t): RTicket => ({
    id: t.id, number: t.number, subject: t.subject, status: t.status, priority: t.priority, channel_kind: t.channel_kind, assignee_id: t.assignee_id, agent: t.assignee_id ? (who.get(t.assignee_id) ?? null) : null,
    created_at: t.created_at, first_response_at: t.first_response_at, resolved_at: t.resolved_at, first_response_due: t.first_response_due, resolution_due: t.resolution_due, csat: t.csat,
  }));
  const messages = d.messages.filter((m) => between(m.created_at, from, to)).sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((m): RMessage => ({ ticket_id: m.ticket_id, direction: m.direction, created_at: m.created_at, author_user_id: m.author_user_id, author: (m.author_user_id && who.get(m.author_user_id)) || m.author_name || null }));
  return { tickets, messages, policies: 4 };
}

export function breachReport(tickets: RTicket[], from: Date, now = new Date()) {
  return agentBreaches(tickets.filter((t) => new Date(t.created_at) >= from).map((t) => ({ ...t, assignee: t.agent })), now);
}

export function tatReport(data: { tickets: RTicket[]; messages: RMessage[] }, from: Date, basis: Basis, cfg: HoursCfg, interval: Interval) {
  const tickets = data.tickets.filter((t) => new Date(t.created_at) >= from);
  const withTat = tickets.map((t) => ({ ...t, frt: tat(t.created_at, t.first_response_at, basis, cfg), rt: tat(t.created_at, t.resolved_at, basis, cfg) }));
  const replies = replyTats(data.messages, basis, cfg).filter((r) => new Date(r.at) >= from);
  const ticketById = new Map(tickets.map((t) => [t.id, t]));
  const summary = {
    frt: summarize(withTat.flatMap((t) => (t.frt == null ? [] : [t.frt]))),
    reply: summarize(replies.map((r) => r.seconds)),
    resolution: summarize(withTat.flatMap((t) => (t.rt == null ? [] : [t.rt]))),
  };
  const fr = groupSummaries(withTat, (t) => bucketKey(t.created_at, interval), (t) => t.frt, true);
  const rs = new Map(groupSummaries(withTat, (t) => bucketKey(t.created_at, interval), (t) => t.rt, true).map((r) => [r.key, r]));
  const rp = new Map(groupSummaries(replies, (r) => bucketKey(r.at, interval), (r) => r.seconds, true).map((r) => [r.key, r]));
  const byInterval = fr.map((r) => ({ key: r.key, tickets: r.count, frt: r.avg, frtMedian: r.median, reply: rp.get(r.key)?.avg ?? null, replies: rp.get(r.key)?.n ?? 0, resolution: rs.get(r.key)?.avg ?? null, resolved: rs.get(r.key)?.n ?? 0 }));
  const replyByAgent = groupSummaries(replies, (r) => r.agent ?? "Unknown", (r) => r.seconds);
  const daywiseFrt = groupSummaries(withTat, (t) => bucketKey(t.created_at, "day"), (t) => t.frt, true);
  const analysis = {
    agent: groupSummaries(withTat, (t) => t.agent ?? "Unassigned", (t) => t.rt),
    channel: groupSummaries(withTat, (t) => t.channel_kind, (t) => t.rt),
    day: groupSummaries(withTat, (t) => bucketKey(t.created_at, "day"), (t) => t.rt, true),
    replyAgent: replyByAgent,
    replyChannel: groupSummaries(replies, (r) => ticketById.get(r.ticket_id)?.channel_kind ?? "unknown", (r) => r.seconds),
  };
  return { summary, byInterval, replyByAgent, daywiseFrt, analysis, tickets: withTat };
}

export function userPerformance(d: CxData, from: Date, to: Date) {
  const owner = new Map(d.tickets.map((t) => [t.id, t.assignee_id]));
  const events = d.events.filter((e) => between(e.created_at, from, to));
  return d.agents.filter((a) => a.role !== "viewer").map((a) => {
    const mine = d.tickets.filter((t) => t.assignee_id === a.id);
    const solved = mine.filter((t) => between(t.resolved_at, from, to));
    const scores = solved.flatMap((t) => (t.csat === null ? [] : [t.csat]));
    const sent = d.messages.filter((m) => m.author_user_id === a.id && between(m.created_at, from, to));
    return {
      agent_id: a.id, agent: a.name, replies: sent.filter((m) => m.direction === "out").length, notes: sent.filter((m) => m.direction === "note").length,
      manual: events.filter((e) => e.actor === a.name).length, auto: events.filter((e) => owner.get(e.ticket_id) === a.id && AUTOMATIC.test(e.actor)).length,
      assigned: mine.filter((t) => between(t.created_at, from, to)).length, solved: solved.length, open: mine.filter((t) => OPEN.has(t.status)).length,
      csat: scores.length ? scores.reduce((s, x) => s + x, 0) / scores.length : null,
    };
  }).sort((a, b) => b.replies - a.replies);
}

/** One person's day so far, in the brand's own time. */
export function myDashboard(d: CxData, user: { id: string; name: string }, cfg: HoursCfg, now = new Date()) {
  const off = tzOffset(cfg.timezone, now) * 60_000;
  const local = new Date(now.getTime() + off);
  const start = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - off);
  const today = (iso: string | null) => between(iso, start, now);
  const sent = d.messages.filter((m) => m.author_user_id === user.id && today(m.created_at));
  const acts = d.events.filter((e) => e.actor === user.name && today(e.created_at));
  const times = [...sent, ...acts].map((x) => x.created_at).sort();
  const given = new Set(d.events.filter((e) => today(e.created_at) && /\bassigned\b/i.test(e.detail) && !/unassigned/i.test(e.detail)).map((e) => e.ticket_id));
  const tickets = d.tickets.filter((t) => t.assignee_id === user.id);
  const data = loadReportData(d, new Date(start.getTime() - 30 * 86_400_000), now);
  const mine = data.tickets.filter((t) => t.assignee_id === user.id);
  const ids = new Set(mine.map((t) => t.id));
  const spans = (done: "first_response_at" | "resolved_at") => summarize(mine.filter((t) => today(t[done])).flatMap((t) => tat(t.created_at, t[done], "calendar") ?? []));
  return {
    since: start.toISOString(),
    firstActivity: times[0] ?? null,
    lastActivity: times[times.length - 1] ?? null,
    replies: sent.filter((m) => m.direction === "out").length,
    notes: sent.filter((m) => m.direction === "note").length,
    assigned: tickets.filter((t) => today(t.created_at) || given.has(t.id)).length,
    resolved: tickets.filter((t) => t.status === "solved" && today(t.resolved_at)).length,
    closed: tickets.filter((t) => t.status === "closed" && today(t.resolved_at)).length,
    open: tickets.filter((t) => OPEN.has(t.status)).length,
    replyTat: summarize(replyTats(data.messages.filter((m) => ids.has(m.ticket_id))).filter((r) => r.agent_id === user.id && new Date(r.at) >= start).map((r) => r.seconds)),
    frt: spans("first_response_at"),
    closeTat: spans("resolved_at"),
  };
}
