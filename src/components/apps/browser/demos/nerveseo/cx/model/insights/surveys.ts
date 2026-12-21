import type { Question, Survey, SurveyInvite, SurveyKind, SurveyResponse } from "../../slices/settings";
import type { CxData } from "../../store";
import { csat, dayKeys, nps } from "./metrics";
import type { SurveySettings } from "./survey-defs";
import { weekOf } from "./weeks";

export type { Question, Survey, SurveyKind, SurveySettings };
export type ResponseRow = SurveyResponse & { ticket_number: number | null; contact: string | null; agent: string | null };

const DAY = 86_400_000;
export const KIND_META: Record<SurveyKind, { label: string; defaultQuestion: string; scale: string }> = {
  csat: { label: "CSAT", defaultQuestion: "How satisfied were you with the support you received?", scale: "1–5" },
  nps: { label: "NPS", defaultQuestion: "How likely are you to recommend us to a friend or colleague?", scale: "0–10" },
  custom: { label: "Custom", defaultQuestion: "", scale: "" },
};
const about = (d: CxData, ticketId: string | null) => {
  const t = ticketId ? d.tickets.find((x) => x.id === ticketId) : undefined;
  return { ticket_number: t?.number ?? null, contact: d.contacts.find((c) => c.id === t?.contact_id)?.name ?? null, agent: d.agents.find((a) => a.id === t?.assignee_id)?.name ?? null, agent_id: t?.assignee_id ?? null };
};

export const listSurveys = (d: CxData) =>
  d.settings.surveys.map((s) => {
    const rows = d.settings.responses.filter((r) => r.survey_id === s.id);
    return { ...s, responses: rows.length, last_response: rows.map((r) => r.created_at).sort().at(-1) ?? null, scores: rows.filter((r) => r.score != null && Date.parse(r.created_at) > Date.now() - 90 * DAY).map((r) => r.score!) };
  }).sort((a, b) => b.created_at.localeCompare(a.created_at));
export const getSurvey = (d: CxData, id: string) => d.settings.surveys.find((s) => s.id === id) ?? null;
export const listResponses = (d: CxData, id: string): ResponseRow[] =>
  d.settings.responses.filter((r) => r.survey_id === id).map((r) => ({ ...r, ...about(d, r.ticket_id) })).sort((a, b) => b.created_at.localeCompare(a.created_at));
export const listInvites = (d: CxData, id: string) =>
  d.settings.surveyInvites.filter((i) => i.survey_id === id).map((i) => ({ ...i, token: i.id, ...about(d, i.ticket_id) })).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 300);

/** Headline scores, weekly trend, distribution and comment mood of one survey. */
export function surveyStats(s: Survey, rows: ResponseRow[], days = 90, now = new Date()) {
  const inRange = rows.filter((r) => Date.parse(r.created_at) >= now.getTime() - days * DAY), scores = inRange.flatMap((r) => (r.score != null ? [r.score] : []));
  const average = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const rate = (xs: number[]) => (!xs.length ? null : s.kind === "nps" ? nps(xs).score : s.kind === "csat" ? csat(xs).score : average(xs));
  const trend = [...new Set(dayKeys(days, now).map((d) => weekOf(`${d}T00:00:00Z`)))].map((day) => {
    const xs = inRange.filter((r) => r.score != null && weekOf(r.created_at) === day).map((r) => r.score!);
    return { day, responses: xs.length, score: rate(xs) };
  });
  const min = s.kind === "nps" ? 0 : 1, max = s.kind === "nps" ? 10 : 5;
  const distribution = Array.from({ length: max - min + 1 }, (_, i) => ({ score: String(min + i), count: scores.filter((x) => x === min + i).length }));
  const mood = (m: string) => inRange.filter((r) => r.comment && r.sentiment === m).length;
  return { n: inRange.length, nps: nps(scores), csat: csat(scores), trend, distribution, sentiment: { positive: mood("positive"), neutral: mood("neutral"), negative: mood("negative") }, avg: average(scores) };
}

/** Survey links, answers and scores for each person the tickets belong to. */
export function agentSurveyReport(d: CxData, id: string, days = 90) {
  const since = Date.now() - days * DAY, kind = getSurvey(d, id)?.kind, good = kind === "nps" ? 9 : 4;
  const invites = listInvites(d, id).filter((i) => Date.parse(i.created_at) > since), rows = listResponses(d, id).filter((r) => r.ticket_id && Date.parse(r.created_at) > since);
  return [...new Set(invites.map((i) => i.agent_id))].map((agent) => {
    const sent = invites.filter((i) => i.agent_id === agent), scores = rows.filter((r) => about(d, r.ticket_id).agent_id === agent && r.score != null).map((r) => r.score!), answered = sent.filter((i) => i.responded_at).length;
    return { agent: sent[0].agent ?? "Unassigned", invites: sent.length, delivered: sent.filter((i: SurveyInvite) => i.delivered).length, responses: answered, responseRate: (answered / sent.length) * 100, avg: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null, satisfiedPct: scores.length ? (scores.filter((x) => x >= good).length / scores.length) * 100 : null };
  }).sort((a, b) => b.invites - a.invites);
}

const scoresOf = (d: CxData, kind: SurveyKind, from: number, to: number) => {
  const ids = new Set(d.settings.surveys.filter((s) => s.kind === kind).map((s) => s.id));
  return d.settings.responses.filter((r) => ids.has(r.survey_id) && r.score != null && Date.parse(r.created_at) >= from && Date.parse(r.created_at) < to).map((r) => r.score!);
};
/** CSAT answers, plus ratings left on tickets that have no survey answer. */
export function csatScores(d: CxData, from: number, to: number) {
  const answered = new Set(d.settings.responses.map((r) => r.ticket_id));
  return [...scoresOf(d, "csat", from, to), ...d.tickets.filter((t) => t.csat != null && !answered.has(t.id) && Date.parse(t.updated_at) >= from && Date.parse(t.updated_at) < to).map((t) => t.csat!)];
}
export const npsScores = (d: CxData, from: number, to: number) => scoresOf(d, "nps", from, to);
