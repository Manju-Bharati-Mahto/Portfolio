import type { CxData } from "../../store";
import { threads } from "../inbox/store";

export type SignalInput = {
  sentiment: string | null;
  intent: string | null;
  priority?: string | null;
  reopens: number;
  frBreached: boolean;
  resBreached: boolean;

  waitingHours: number;

  recentTickets: number;

  csat: number | null;

  inbound: number;
};
export type Level = "low" | "medium" | "high";
export type Signals = { csat: { value: number; known: boolean; reasons: string[] }; churn: { score: number; level: Level; reasons: string[] }; escalation: { score: number; level: Level; reasons: string[] } };

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const level = (score: number): Level => (score >= 60 ? "high" : score >= 30 ? "medium" : "low");

export function predictCsat(s: SignalInput) {
  if (s.csat != null) return { value: s.csat, known: true, reasons: ["Customer rating"] };
  let v = 4.2;
  const reasons: string[] = [];
  if (s.sentiment === "negative") { v -= 1.0; reasons.push("Negative sentiment"); }
  else if (s.sentiment === "positive") { v += 0.4; reasons.push("Positive sentiment"); }
  if (s.frBreached) { v -= 0.5; reasons.push("First response SLA breached"); }
  if (s.resBreached) { v -= 0.5; reasons.push("Resolution SLA breached"); }
  if (s.reopens) { v -= 0.4 * Math.min(2, s.reopens); reasons.push(`Reopened ${s.reopens}×`); }
  if (s.intent === "complaint") { v -= 0.3; reasons.push("Complaint"); }
  if (s.intent === "cancellation") { v -= 0.5; reasons.push("Cancellation intent"); }
  if (s.waitingHours >= 24) { v -= 0.4; reasons.push("Waiting over a day"); }
  else if (s.waitingHours >= 4) { v -= 0.2; reasons.push("Waiting over 4 hours"); }
  if (s.inbound >= 6) { v -= 0.2; reasons.push("Long back-and-forth"); }
  return { value: Math.round(clamp(v, 1, 5) * 10) / 10, known: false, reasons };
}

export function churnRisk(s: SignalInput) {
  let x = 0;
  const reasons: string[] = [];
  if (s.intent === "cancellation") { x += 40; reasons.push("Cancellation / refund language"); }
  if (s.sentiment === "negative") { x += 20; reasons.push("Negative sentiment"); }
  if (s.csat != null && s.csat <= 2) { x += 25; reasons.push(`Low CSAT (${s.csat})`); }
  if (s.frBreached || s.resBreached) { x += 10 * (Number(s.frBreached) + Number(s.resBreached)); reasons.push("SLA breached"); }
  if (s.reopens) { x += Math.min(20, 10 * s.reopens); reasons.push(`Reopened ${s.reopens}×`); }
  if (s.recentTickets >= 3) { x += 10; reasons.push(`${s.recentTickets} other tickets in 30 days`); }
  if (s.intent === "complaint") { x += 5; reasons.push("Complaint"); }
  const score = clamp(x, 0, 100);
  return { score, level: level(score), reasons };
}

export function escalationLikelihood(s: SignalInput) {
  let x = 0;
  const reasons: string[] = [];
  if (s.priority === "urgent") { x += 25; reasons.push("Urgent priority"); }
  else if (s.priority === "high") { x += 15; reasons.push("High priority"); }
  if (s.sentiment === "negative") { x += 20; reasons.push("Negative sentiment"); }
  if (s.intent === "complaint") { x += 15; reasons.push("Complaint"); }
  if (s.frBreached) { x += 15; reasons.push("First response late"); }
  if (s.resBreached) { x += 10; reasons.push("Resolution late"); }
  if (s.waitingHours >= 8) { x += 10; reasons.push("Waiting over 8 hours"); }
  if (s.reopens) { x += 10; reasons.push("Reopened"); }
  if (s.inbound >= 5) { x += 5; reasons.push("Many customer follow-ups"); }
  const score = clamp(x, 0, 100);
  return { score, level: level(score), reasons };
}

export function computeSignals(s: SignalInput): Signals {
  return { csat: predictCsat(s), churn: churnRisk(s), escalation: escalationLikelihood(s) };
}

type Facts = { sentiment: string | null; intent: string | null; priority: string; reopens: number; csat: number | null; inbound: number; recent: number; created_at: string; first_response_at: string | null; resolved_at: string | null; first_response_due: string | null; resolution_due: string | null; last_in: string | null; last_out: string | null };

export function inputOf(r: Facts, now = Date.now()): SignalInput {
  const ms = (v: string | null) => (v ? new Date(v).getTime() : null);
  const late = (due: string | null, done: string | null) => {
    const d = ms(due);
    if (d == null) return false;
    const x = ms(done);
    return x != null ? x > d : now > d;
  };
  const lastIn = ms(r.last_in), lastOut = ms(r.last_out);
  const waiting = r.resolved_at == null && lastIn != null && (lastOut == null || lastIn > lastOut) ? (now - lastIn) / 3600000 : 0;
  return {
    sentiment: r.sentiment, intent: r.intent, priority: r.priority, reopens: r.reopens ?? 0, csat: r.csat, inbound: r.inbound ?? 0, recentTickets: r.recent ?? 0,
    frBreached: late(r.first_response_due, r.first_response_at), resBreached: late(r.resolution_due, r.resolved_at), waitingHours: Math.max(0, waiting),
  };
}

/** Signals for one ticket, read from what the store knows about it. */
export function ticketSignals(d: CxData, ticketId: string, now = Date.now()): Signals | null {
  const t = d.tickets.find((x) => x.id === ticketId);
  if (!t) return null;
  const thread = threads(d.messages).get(ticketId) ?? [], last = (direction: string) => thread.filter((m) => m.direction === direction).pop()?.created_at ?? null;
  const recent = d.tickets.filter((x) => x.contact_id === t.contact_id && x.id !== t.id && now - Date.parse(x.created_at) < 30 * 86_400_000).length;
  return computeSignals(inputOf({ ...t, inbound: thread.filter((m) => m.direction === "in").length, recent, last_in: last("in"), last_out: last("out") }, now));
}
