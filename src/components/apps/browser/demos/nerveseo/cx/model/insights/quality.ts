import type { QaSection } from "./metrics";
import { autoScore, earlyWarnings, scaleFraction, type QaAnswers } from "./metrics";
import type { ReviewRow, Scorecard } from "../../slices/settings";
import type { CxData } from "../../store";
import { weekOf } from "./weeks";

export type { Scorecard, ReviewRow };

const DAY = 86_400_000;
const DONE = ["submitted", "disputed", "resolved"];
export const STARTER_SCORECARD: Pick<Scorecard, "name" | "description" | "pass_score" | "sections"> = {
  name: "Support conversation quality",
  description: "Greeting, understanding, resolution, tone and compliance.",
  pass_score: 80,
  sections: [
    { id: "s1", name: "Opening", criteria: [{ id: "c1", label: "Greets the customer and uses their name", weight: 5 }, { id: "c2", label: "Acknowledges the issue", weight: 10 }] },
    { id: "s2", name: "Resolution", criteria: [{ id: "c3", label: "Asks the right questions to understand the problem", weight: 15 }, { id: "c4", label: "Provides a correct and complete solution", weight: 30 }, { id: "c5", label: "Sets clear next steps / expectations", weight: 10 }] },
    { id: "s3", name: "Communication", criteria: [{ id: "c6", label: "Empathetic, professional tone", weight: 15 }, { id: "c7", label: "Clear grammar and formatting", weight: 10 }, { id: "c8", label: "Closes the conversation properly", weight: 5 }] },
    { id: "s4", name: "Compliance", criteria: [{ id: "c9", label: "No sharing of personal data or credentials", weight: 0, fatal: true }, { id: "c10", label: "No false promises about policy, refunds or pricing", weight: 0, fatal: true }] },
  ],
};

const person = (d: CxData, id: string | null) => d.agents.find((a) => a.id === id)?.name ?? null;

export const listScorecards = (d: CxData) => d.settings.scorecards.map((c) => ({ ...c, reviews: d.settings.reviews.filter((r) => r.scorecard_id === c.id).length }));
export const getScorecard = (d: CxData, id: string) => d.settings.scorecards.find((c) => c.id === id) ?? null;

const withNames = (d: CxData, r: ReviewRow) => {
  const t = d.tickets.find((x) => x.id === r.ticket_id), card = getScorecard(d, r.scorecard_id);
  return { ...r, ticket_number: t?.number ?? 0, subject: t?.subject ?? "", channel_kind: t?.channel_kind ?? "", scorecard: card?.name ?? null, form_type: card?.form_type ?? null, agent: person(d, r.agent_id), reviewer: person(d, r.reviewer_id), supervisor: person(d, r.supervisor_id) };
};
export const listReviews = (d: CxData) => d.settings.reviews.map((r) => withNames(d, r)).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
export function getReview(d: CxData, id: string) {
  const r = d.settings.reviews.find((x) => x.id === id);
  return r ? withNames(d, r) : null;
}

/** Solved tickets a reviewer can pick, newest first. */
export const reviewableTickets = (d: CxData) =>
  d.tickets.filter((t) => t.resolved_at).sort((a, b) => b.resolved_at!.localeCompare(a.resolved_at!)).slice(0, 200)
    .map((t) => ({ id: t.id, number: t.number, subject: t.subject, channel_kind: t.channel_kind, agent: person(d, t.assignee_id), resolved_at: t.resolved_at, csat: t.csat, reviews: d.settings.reviews.filter((r) => r.ticket_id === t.id && r.status !== "queued").length }));

export function ticketThread(d: CxData, ticketId: string) {
  const t = d.tickets.find((x) => x.id === ticketId);
  if (!t) return null;
  return {
    ticket: { ...t, contact: d.contacts.find((c) => c.id === t.contact_id)?.name ?? null, agent: person(d, t.assignee_id) },
    messages: d.messages.filter((m) => m.ticket_id === ticketId).sort((a, b) => a.created_at.localeCompare(b.created_at)),
  };
}
/** What auto-scaled criteria are scored from. */
export function ticketFacts(d: CxData, ticketId: string) {
  const t = d.tickets.find((x) => x.id === ticketId);
  if (!t) return null;
  const hours = (end: string | null) => (end ? (Date.parse(end) - Date.parse(t.created_at)) / 3_600_000 : null);
  return { frtHours: hours(t.first_response_at), resolutionHours: hours(t.resolved_at), csat: t.csat, sentiment: t.sentiment as string | null };
}
/** Turns the form's answers into the stored 0 to 1 values and fills in the auto-scaled ones. */
export function normalizeAnswers(sections: QaSection[], raw: QaAnswers, facts: Parameters<typeof autoScore>[1] | null) {
  const answers: QaAnswers = {};
  for (const c of sections.flatMap((x) => x.criteria)) {
    const a = raw[c.id];
    if (c.type === "input") continue;
    if (c.type === "auto") {
      if (c.auto && facts) answers[c.id] = autoScore(c.auto, facts);
    } else if (a === null) answers[c.id] = null;
    else if (typeof a === "number" && Number.isFinite(a)) {
      if (c.type === "scale" || c.type === "scale_text") {
        if (Number.isInteger(a) && a >= 1 && a <= (c.scaleMax ?? 5)) answers[c.id] = scaleFraction(a, c.scaleMax ?? 5);
      } else if (a === 0 || a === 0.5 || a === 1) answers[c.id] = a;
    }
  }
  return answers;
}

export function agentQaStats(d: CxData, days = 90) {
  const since = Date.now() - days * DAY, at = (r: ReviewRow) => r.submitted_at ?? r.updated_at;
  const rows = d.settings.reviews.filter((r) => DONE.includes(r.status) && Date.parse(at(r)) > since);
  const groups = new Map<string, ReviewRow[]>();
  for (const r of rows) groups.set(r.agent_id ?? "none", [...(groups.get(r.agent_id ?? "none") ?? []), r]);
  const average = (xs: ReviewRow[]) => {
    const scored = xs.filter((r) => r.score != null);
    return scored.length ? scored.reduce((s, r) => s + r.score!, 0) / scored.length : null;
  };
  const agents = [...groups.values()].map((xs) => ({ id: xs[0].agent_id, name: person(d, xs[0].agent_id) ?? "Unassigned", n: xs.length, avg: average(xs), fatalRate: (xs.filter((r) => r.fatal).length / xs.length) * 100, disputes: xs.filter((r) => r.status === "disputed").length })).sort((a, b) => b.n - a.n);
  const weeks = [...new Set(rows.map((r) => weekOf(at(r))))].sort();
  const table = (list: typeof agents) =>
    weeks.map((week) => {
      const row: Record<string, string | number | null> = { week };
      for (const a of list) row[a.id ?? "none"] = average(rows.filter((r) => weekOf(at(r)) === week && r.agent_id === a.id));
      return row;
    });
  const top = agents.slice(0, 6);
  return { trendAll: table(agents), agents, trend: table(top), trendSeries: top.map((a) => ({ key: a.id ?? "none", label: a.name })) };
}

export const listCoaching = (d: CxData) =>
  d.settings.coaching
    .map((c) => ({ ...c, agent: person(d, c.agent_id), form: d.settings.scorecards.find((s) => s.id === c.scorecard_id)?.name ?? null, supervisor: person(d, c.supervisor_id), assigned_by_name: person(d, c.assigned_by) }))
    .sort((a, b) => a.status.localeCompare(b.status) || b.created_at.localeCompare(a.created_at));

export function coachingView(d: CxData) {
  const stats = agentQaStats(d, 90), cards = d.settings.scorecards;
  const forms = cards.filter((c) => c.form_type === "coaching" && c.active), pass = cards.find((c) => c.form_type === "evaluation" && c.active)?.pass_score ?? 80;
  return stats.agents.map((a) => {
    const warn = earlyWarnings(stats.trendAll.map((w) => w[a.id ?? "none"] as number | null), pass), teams = d.agents.find((x) => x.id === a.id)?.teams ?? [];
    const form = forms.find((c) => c.team_id && teams.includes(c.team_id)) ?? forms.find((c) => !c.team_id) ?? null, own = d.settings.coaching.filter((c) => c.agent_id === a.id);
    return { ...a, warnings: warn.flags as string[], change: warn.change, recommended: form ? { id: form.id, name: form.name } : null, openSessions: own.filter((c) => c.status === "assigned").length, completedSessions: own.filter((c) => c.status === "completed").length };
  });
}
