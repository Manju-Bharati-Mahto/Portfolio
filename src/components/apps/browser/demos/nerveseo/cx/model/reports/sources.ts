import { isDone, type CxTicket } from "@/lib/demos/nerveseo-cx";
import type { CxData } from "../../store";
import type { SettingsSlice } from "../../slices/settings";
import { DEFAULT_HOURS } from "../insights/metrics";
import type { HoursCfg } from "../insights/reports-math";
import { pathTo } from "./classifications-model";

/** Records the real app keeps in tables of their own, put together here from what the demo stores. */

const settings = (d: CxData): Partial<SettingsSlice> => d.settings;
const MIN = 60_000;

/** Working hours from Settings > Team & SLAs. */
export function hoursCfg(d: CxData): HoursCfg {
  const h = settings(d).hours;
  return h?.hours?.length ? { hours: h.hours, holidays: h.holidays ?? [], timezone: h.timezone || d.brand.timezone } : { hours: DEFAULT_HOURS, holidays: [], timezone: d.brand.timezone };
}

/* ── Surveys ───────────────────────────────────────────────────────────── */

export interface SurveyInfo { id: string; name: string; kind: "csat" | "nps" | "custom"; status: string }
export interface Answer {
  id: string; survey: SurveyInfo; score: number | null; comment: string; sentiment: string | null; created_at: string; ticket: CxTicket | null; contact: string | null; agentId: string | null;
}
const TICKET_SURVEY: SurveyInfo = { id: "sv-ticket", name: "After a reply", kind: "csat", status: "active" };
const NPS_SURVEY: SurveyInfo = { id: "sv-nps", name: "Would you recommend us?", kind: "nps", status: "active" };
const SAID: Record<number, string[]> = {
  5: ["Quick and kind answer. Thank you.", "Solved in one message.", ""], 4: ["Good help, a little slow.", ""], 3: ["It was fine.", "I had to ask twice."], 2: ["Too slow for a simple question.", ""], 1: ["Nobody told me what happens next.", "Still not fixed."],
};

export function surveysOf(d: CxData): SurveyInfo[] {
  const own = (settings(d).surveys ?? []).map((s): SurveyInfo => ({ id: s.id, name: s.name, kind: s.kind, status: s.status }));
  return [...own, ...(own.some((s) => s.kind === "csat") ? [] : [TICKET_SURVEY]), ...(own.some((s) => s.kind === "nps") ? [] : [NPS_SURVEY])];
}
/** Survey answers, newest first. A score kept on a ticket counts as an answer to the first satisfaction survey. */
export function answersOf(d: CxData): Answer[] {
  const surveys = surveysOf(d);
  const byId = new Map(surveys.map((s) => [s.id, s]));
  const tickets = new Map(d.tickets.map((t) => [t.id, t]));
  const names = new Map(d.contacts.map((c) => [c.id, c.name]));
  const stored = (settings(d).responses ?? []).flatMap((r): Answer[] => {
    const survey = byId.get(r.survey_id);
    const ticket = r.ticket_id ? (tickets.get(r.ticket_id) ?? null) : null;
    return survey ? [{ id: r.id, survey, score: r.score, comment: r.comment, sentiment: r.sentiment, created_at: r.created_at, ticket, contact: ticket ? (names.get(ticket.contact_id) ?? null) : null, agentId: ticket?.assignee_id ?? null }] : [];
  });
  const told = new Set(stored.filter((a) => a.survey.kind === "csat" && a.ticket).map((a) => a.ticket!.id));
  const csat = surveys.find((s) => s.kind === "csat")!;
  const scored = d.tickets.filter((t) => t.csat !== null && !told.has(t.id)).map((t): Answer => {
    const lines = SAID[t.csat!] ?? [""];
    return { id: `sr-${t.id}`, survey: csat, score: t.csat, comment: lines[t.number % lines.length], sentiment: t.csat! >= 4 ? "positive" : t.csat === 3 ? "neutral" : "negative", created_at: t.resolved_at ?? t.updated_at, ticket: t, contact: names.get(t.contact_id) ?? null, agentId: t.assignee_id };
  });
  const npsSurvey = surveys.find((s) => s.kind === "nps")!;
  const nps = stored.some((a) => a.survey.kind === "nps") ? [] : d.reports.nps.map((n): Answer => ({
    id: n.id, survey: npsSurvey, score: n.score, comment: n.comment, sentiment: n.comment ? (n.score >= 9 ? "positive" : n.score >= 7 ? "neutral" : "negative") : null, created_at: n.created_at, ticket: null, contact: n.contact, agentId: n.agent_id,
  }));
  return [...stored, ...scored, ...nps].sort((a, b) => b.created_at.localeCompare(a.created_at));
}
/** Who was asked. Every ticket that was answered and finished gets the satisfaction survey. */
export function invitesOf(d: CxData, answers: Answer[]): { survey: string; created_at: string; responded: boolean }[] {
  const csat = surveysOf(d).find((s) => s.kind === "csat")!;
  const stored = settings(d).surveyInvites ?? [];
  const asked = new Set(stored.map((i) => i.ticket_id));
  const replied = new Set(answers.filter((a) => a.ticket).map((a) => a.ticket!.id));
  return [
    ...stored.map((i) => ({ survey: i.survey_id, created_at: i.created_at, responded: !!i.responded_at })),
    ...d.tickets.filter((t) => t.resolved_at && t.first_response_at && !asked.has(t.id)).map((t) => ({ survey: csat.id, created_at: t.resolved_at!, responded: replied.has(t.id) })),
  ];
}

/* ── Quality reviews ───────────────────────────────────────────────────── */

export interface QaRow { id: string; agentId: string | null; scorecard: string; ticket: CxTicket | null; score: number | null; fatal: boolean; at: string }
export function qaOf(d: CxData): QaRow[] {
  const tickets = new Map(d.tickets.map((t) => [t.id, t]));
  const cards = new Map((settings(d).scorecards ?? []).map((c) => [c.id, c.name]));
  const stored = (settings(d).reviews ?? []).filter((r) => r.submitted_at && ["submitted", "disputed", "resolved"].includes(r.status))
    .map((r): QaRow => ({ id: r.id, agentId: r.agent_id, scorecard: cards.get(r.scorecard_id) ?? "Deleted scorecard", ticket: tickets.get(r.ticket_id) ?? null, score: r.score, fatal: r.fatal, at: r.submitted_at! }));
  const seen = new Set(stored.map((r) => r.ticket?.id));
  // A quick review left on the ticket page is a score out of five
  return [...stored, ...d.tickets.filter((t) => t.review && !seen.has(t.id)).map((t): QaRow => ({ id: `qr-${t.id}`, agentId: t.assignee_id, scorecard: "Ticket review", ticket: t, score: t.review!.score * 20, fatal: false, at: t.review!.at }))];
}

/* ── Queue ─────────────────────────────────────────────────────────────── */

export interface QueueRow { ticket: CxTicket; queuedAt: string; assignedAt: string | null; inQueue: boolean }
/** Every ticket that went through the queue, with when it was given to someone. */
export function queueRows(d: CxData): QueueRow[] {
  const given = new Map<string, string>();
  for (const e of d.events) if (e.actor === "Queue" && e.kind === "assigned") given.set(e.ticket_id, e.created_at);
  return d.tickets.flatMap((t): QueueRow[] => {
    const at = given.get(t.id);
    if (!at && !t.queued_at) return [];
    const queuedAt = t.queued_at ?? t.created_at;
    const raw = at ?? (t.assignee_id ? t.updated_at : null);
    // The first hand-over is logged at the moment the ticket arrived, so give it the short wait a queue has
    const assignedAt = raw && raw <= queuedAt ? new Date(Math.min(Date.now(), Date.parse(queuedAt) + ((t.number % 9) + 1) * 2 * MIN)).toISOString() : raw;
    return [{ ticket: t, queuedAt, assignedAt, inQueue: !isDone(t) }];
  });
}
export const waitingTickets = (d: CxData) => d.tickets.filter((t) => t.queued_at && !t.assignee_id && !isDone(t)).sort((a, b) => a.queued_at!.localeCompare(b.queued_at!));

export interface StatusSpell { id: string; name: string; status: string; started_at: string; ended_at: string | null }
/** Who was available, on a break or away. Settings > Queue keeps the log; the older days come from the reports. */
export function statusSpells(d: CxData): StatusSpell[] {
  const names = new Map(d.agents.map((a) => [a.id, a.name]));
  const live = (settings(d).statusLog ?? []).map((l) => ({ id: l.id, name: names.get(l.user) ?? l.user, status: l.status, started_at: l.started_at, ended_at: l.ended_at }));
  const first = live.reduce<string | null>((m, l) => (!m || l.started_at < m ? l.started_at : m), null);
  const old = d.reports.agentLog.filter((l) => !first || l.started_at < first).map((l) => ({ id: l.id, name: names.get(l.user_id) ?? "Unknown user", status: l.status, started_at: l.started_at, ended_at: l.ended_at ?? first }));
  return [...live, ...old].sort((a, b) => b.started_at.localeCompare(a.started_at));
}

/* ── Tasks ─────────────────────────────────────────────────────────────── */

/** The label a task is filed under: its own when it has one, otherwise that of the ticket it belongs to. */
export function taskClasses(d: CxData) {
  const path = new Map(d.settings.classes.map((n) => [n.id, pathTo(d.settings.classes, n.id).map((x) => x.label).join(" > ")]));
  const byPath = new Map([...path].map(([id, p]) => [p, id]));
  const tickets = new Map(d.tickets.map((t) => [t.id, t]));
  return (k: { classification_path: string; ticket_id: string | null }) => {
    const id = k.classification_path ? (byPath.get(k.classification_path) ?? k.classification_path) : ((k.ticket_id && tickets.get(k.ticket_id)?.classification) || null);
    return { id, label: id ? (path.get(id) ?? k.classification_path) : "" };
  };
}
