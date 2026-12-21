import { AppError, get, me, newId, nowIso, run, say } from "../../../data/common";
import { found, need, put, settle, withSettings } from "../../../data/settings";
import { tell } from "../../../data/tickets";
import { sample, scoreReview, type QaAnswers } from "../../../model/insights/metrics";
import { STARTER_SCORECARD, getScorecard, normalizeAnswers, ticketFacts } from "../../../model/insights/quality";
import type { CoachingRow, ReviewRow, Scorecard } from "../../../slices/settings";
import type { CxData } from "../../../store";

const DAY = 86_400_000;
const inDays = (days: number | null | undefined) => (days ? new Date(Date.now() + days * DAY).toISOString() : null);
const review = (d: CxData, id: string) => found(d.settings.reviews.find((r) => r.id === id), "Review not found.");
const cardOf = (d: CxData, r: ReviewRow) => found(getScorecard(d, r.scorecard_id), "The scorecard of this review was deleted.");
const named = (d: CxData, r: ReviewRow) => `#${d.tickets.find((t) => t.id === r.ticket_id)?.number ?? "?"}`;
const patch = (d: CxData, id: string, change: Partial<ReviewRow>) => withSettings(d, { reviews: d.settings.reviews.map((r) => (r.id === id ? { ...r, ...change, updated_at: nowIso() } : r)) });

const queued = (ticket_id: string, scorecard_id: string, agent_id: string | null): ReviewRow => ({
  id: newId(), ticket_id, scorecard_id, agent_id, reviewer_id: null, status: "queued", answers: {}, score: null, fatal: false, ai_suggestion: null, comment: "", coaching: "", dispute_reason: null, dispute_response: null,
  submitted_at: null, updated_at: nowIso(), tags: [], supervisor_id: null, text_answers: {}, due_at: null, accepted_at: null, auto_accepted: false,
});

/** Opens the review of a ticket with this form, or starts one. */
export const openReviewAction = (_brand: string, ticketId: string, cardId: string) =>
  run(() => {
    const d = get(), old = d.settings.reviews.find((r) => r.ticket_id === ticketId && r.scorecard_id === cardId);
    if (old) return { id: old.id };
    const t = found(d.tickets.find((x) => x.id === ticketId), "Ticket not found."), row = queued(t.id, found(getScorecard(d, cardId), "Scorecard not found.").id, t.assignee_id);
    settle("qa.review.create", `#${t.number}`, (x) => withSettings(x, { reviews: [row, ...x.settings.reviews] }));
    return { id: row.id };
  });
export const sampleAction = (_brand: string, o: { scorecardId: string; count: number; days: number; agentId: string; channel: string }) =>
  run(() => {
    const d = get(), card = found(getScorecard(d, o.scorecardId), "Scorecard not found."), since = Date.now() - o.days * DAY;
    const eligible = d.tickets.filter((t) => t.resolved_at && Date.parse(t.resolved_at) > since && t.assignee_id && (!o.agentId || t.assignee_id === o.agentId) && (!o.channel || t.channel_kind === o.channel) && !d.settings.reviews.some((r) => r.ticket_id === t.id && r.scorecard_id === card.id));
    const picked = sample(eligible, Math.max(1, Math.min(100, o.count || 1)));
    if (picked.length) settle("qa.sample", card.name, (x) => withSettings(x, { reviews: [...picked.map((t) => queued(t.id, card.id, t.assignee_id)), ...x.settings.reviews] }), `${picked.length} tickets`);
    return { eligible: eligible.length, queued: picked.length };
  });

type Payload = { answers: QaAnswers; texts: Record<string, string>; comment: string; coaching: string; tags: string[]; supervisorId: string | null; submit: boolean };
export const saveReviewAction = (_brand: string, id: string, p: Payload) =>
  run(() => {
    const d = get(), r = review(d, id), card = cardOf(d, r);
    if (r.status === "disputed") throw new AppError("Resolve the dispute first.");
    const answers = normalizeAnswers(card.sections, p.answers, ticketFacts(d, r.ticket_id)), all = card.sections.flatMap((s) => s.criteria);
    if (p.submit) {
      const left = all.filter((c) => c.type !== "input" && c.type !== "auto" && !(c.id in answers)).length;
      if (left) throw new AppError(`Answer every criterion before submitting (${left} left; choose N/A where it does not apply).`);
      const silent = all.find((c) => c.type === "scale_text" && answers[c.id] != null && !p.texts[c.id]?.trim());
      if (silent) throw new AppError(`Add a comment to “${silent.label}”.`);
    }
    const result = scoreReview(card.sections, answers), status = p.submit ? (r.status === "resolved" ? "resolved" : "submitted") : r.status === "queued" ? "draft" : r.status;
    settle(p.submit ? "qa.review.submit" : "qa.review.save", named(d, r), (x) => {
      const next = patch(x, id, { answers, text_answers: p.texts, comment: p.comment.trim(), coaching: p.coaching.trim(), tags: p.tags, supervisor_id: p.supervisorId, score: result.score, fatal: result.fatal, status, reviewer_id: x.me, submitted_at: p.submit ? nowIso() : r.submitted_at, due_at: p.submit ? inDays(card.due_days) : r.due_at });
      return p.submit ? tell(next, r.agent_id, { title: "Your conversation was reviewed", body: `${named(d, r)}: ${result.score == null ? "no score" : `${result.score.toFixed(0)}%`}`, link: `/cx/settings/quality/review/${id}`, kind: "qa" }) : next;
    }, result.score == null ? "" : `${result.score.toFixed(0)}%`);
    return null;
  });
export const acceptReviewAction = (_brand: string, id: string) =>
  run(() => {
    const r = review(get(), id);
    settle("qa.review.accept", named(get(), r), (d) => patch(d, id, { accepted_at: nowIso(), auto_accepted: false }));
    return null;
  });
export const disputeAction = (_brand: string, id: string, reason: string) =>
  run(() => {
    const text = need(reason, "Say why you disagree with the score.", 2000), r = review(get(), id);
    settle("qa.review.dispute", named(get(), r), (d) => patch(d, id, { status: "disputed", dispute_reason: text, dispute_response: null, accepted_at: null }));
    return null;
  });
export const resolveDisputeAction = (_brand: string, id: string, response: string) =>
  run(() => {
    const text = need(response, "Write a reply to the dispute.", 2000), r = review(get(), id);
    settle("qa.review.resolve", named(get(), r), (d) => patch(d, id, { status: "resolved", dispute_response: text }));
    return null;
  });
export const deleteReviewAction = (_brand: string, id: string) =>
  run(() => {
    const r = review(get(), id);
    settle("qa.review.delete", named(get(), r), (d) => withSettings(d, { reviews: d.settings.reviews.filter((x) => x.id !== id) }));
    return null;
  });

/** The demo calls no model. The suggestion comes from simple signs in the agent's own messages. */
function suggest(d: CxData, r: ReviewRow) {
  const card = cardOf(d, r), t = d.tickets.find((x) => x.id === r.ticket_id), said = d.messages.filter((m) => m.ticket_id === r.ticket_id && m.direction === "out").map((m) => m.body).join("\n");
  const first = (d.contacts.find((c) => c.id === t?.contact_id)?.name ?? "").split(" ")[0];
  const signs: [RegExp, boolean, string, string][] = [
    [/greet|name/i, !!first && said.includes(first), "The customer is greeted by name.", "The reply does not use the customer's name."],
    [/acknowledg|worry|empath|tone/i, /sorry|thank|understand|apolog/i.test(said), "The reply names the problem kindly.", "The reply goes straight to the answer."],
    [/question/i, said.includes("?"), "A question is asked to understand the problem.", "No question is asked."],
    [/next step|date or a person|expectation/i, /today|tomorrow|within|by |hour|day/i.test(said), "A time is given for the next step.", "No time is given."],
    [/clos/i, !!t?.resolved_at, "The conversation ends with the ticket solved.", "The ticket is still open."],
  ];
  const answers: QaAnswers = {}, notes: Record<string, string> = {};
  for (const c of card.sections.flatMap((s) => s.criteria)) {
    if (c.type === "input" || c.type === "auto") continue;
    const sign = signs.find(([about]) => about.test(c.label)), good = c.fatal || !sign || sign[1];
    answers[c.id] = c.type === "scale" || c.type === "scale_text" ? (good ? 0.75 : 0.5) : good ? 1 : 0.5;
    notes[c.id] = c.fatal ? "Nothing of this kind was found." : sign ? (good ? sign[2] : sign[3]) : "Looks fine in this conversation.";
  }
  const weak = Object.values(answers).filter((v) => v === 0.5).length;
  return { answers, notes, summary: weak ? `A good conversation with ${weak} point${weak > 1 ? "s" : ""} to improve. Sample suggestion: the demo calls no AI service.` : "A strong conversation. Sample suggestion: the demo calls no AI service." };
}
export const aiPrescoreAction = (_brand: string, id: string) =>
  run(() => {
    const d = get(), r = review(d, id), s = suggest(d, r);
    settle("qa.review.prescore", named(d, r), (x) => patch(x, id, { ai_suggestion: s }));
    return s;
  });
export const bulkAiScoreAction = (_brand: string) =>
  run(() => {
    const d = get(), rows = d.settings.reviews.filter((r) => r.status === "queued" && getScorecard(d, r.scorecard_id)).slice(0, 20);
    if (!rows.length) throw new AppError("No queued reviews to score.");
    const scored = rows.map((r) => {
      const s = suggest(d, r), card = cardOf(d, r), facts = ticketFacts(d, r.ticket_id), auto = normalizeAnswers(card.sections, {}, facts), answers = { ...s.answers, ...auto }, result = scoreReview(card.sections, answers);
      return { ...r, ai_suggestion: s, answers, score: result.score, fatal: result.fatal, status: "draft" as const, updated_at: nowIso() };
    });
    settle("qa.review.bulk_prescore", `${scored.length} reviews`, (x) => withSettings(x, { reviews: x.settings.reviews.map((r) => scored.find((s) => s.id === r.id) ?? r) }));
    say("Sample scores: the demo calls no AI service.");
    const marks = scored.flatMap((r) => (r.score == null ? [] : [r.score]));
    return { scored: scored.length, considered: rows.length, failed: 0, avg: marks.length ? marks.reduce((a, b) => a + b, 0) / marks.length : null, below: marks.filter((m) => m < 80).length };
  });

export const assignCoachingAction = (_brand: string, c: { agentId: string; scorecardId: string | null; supervisorId: string | null; notes: string; dueDays: number | null }) =>
  run(() => {
    const d = get(), agent = found(d.agents.find((a) => a.id === c.agentId), "Agent not found."), notes = need(c.notes, "Write what the session should cover.", 4000);
    if (c.dueDays != null && (c.dueDays < 1 || c.dueDays > 90)) throw new AppError("Choose 1 to 90 days.");
    const row: CoachingRow = { id: newId(), agent_id: agent.id, scorecard_id: c.scorecardId, supervisor_id: c.supervisorId, assigned_by: d.me, notes, outcome: "", status: "assigned", due_at: inDays(c.dueDays), completed_at: null, created_at: nowIso() };
    settle("qa.coaching.assign", agent.name, (x) => tell(withSettings(x, { coaching: [row, ...x.settings.coaching] }), agent.id, { title: "Coaching session assigned", body: notes.slice(0, 120), link: "/cx/settings/quality?tab=coaching", kind: "qa" }));
    return null;
  });
export const coachingFlagAction = (_brand: string, id: string, what: "complete" | "delete", outcome = "") =>
  run(() => {
    const d = get(), row = found(d.settings.coaching.find((c) => c.id === id), "Session not found."), agent = me({ ...d, me: row.agent_id })?.name ?? "";
    settle(`qa.coaching.${what}`, agent, (x) => withSettings(x, { coaching: what === "delete" ? x.settings.coaching.filter((c) => c.id !== id) : x.settings.coaching.map((c) => (c.id === id ? { ...c, status: "completed" as const, outcome: outcome.trim(), completed_at: nowIso() } : c)) }));
    return null;
  });

const blank = { active: true, form_type: "evaluation" as const, team_id: null, due_days: null, auto_accept: false, tags: [] as string[] };
type CardInput = Omit<Scorecard, "id" | "project_id" | "created_at" | "reviews"> & { id?: string };
function keepCard(c: CardInput, id?: string) {
  const d = get(), name = need(c.name, "Name is required", 100);
  if (!c.sections.length) throw new AppError("Add at least one section");
  for (const s of c.sections) {
    if (!s.name.trim()) throw new AppError("Every section needs a name");
    if (!s.criteria.length) throw new AppError("Every section needs at least one criterion");
    if (s.criteria.some((x) => !x.label.trim())) throw new AppError("Every criterion needs a label");
  }
  const all = c.sections.flatMap((s) => s.criteria);
  if (c.form_type === "evaluation" && !all.some((x) => !x.fatal && x.type !== "input" && x.weight > 0)) throw new AppError("Give at least one scored, non-fatal criterion a weight above 0.");
  const loose = all.find((x) => x.type === "auto" && !x.auto);
  if (loose) throw new AppError(`Pick the metric for auto-scaled “${loose.label}”.`);
  const old = id ? found(getScorecard(d, id), "Scorecard not found.") : null;
  const row: Scorecard = { id: old?.id ?? newId(), project_id: d.brand.id, created_at: old?.created_at ?? nowIso(), name, description: c.description.trim(), sections: c.sections, pass_score: Math.max(0, Math.min(100, Math.round(c.pass_score))), active: c.active, form_type: c.form_type, team_id: c.team_id, due_days: c.due_days, auto_accept: c.auto_accept, tags: c.tags.map((t) => t.toLowerCase()) };
  settle(old ? "qa.scorecard.update" : "qa.scorecard.create", name, (x) => withSettings(x, { scorecards: put(x.settings.scorecards, row) }));
  return row.id;
}
export const createStarterScorecardAction = (_brand: string) => run(() => keepCard({ ...STARTER_SCORECARD, ...blank }));
export const saveScorecardAction = (_brand: string, c: CardInput, id?: string) => run(() => keepCard(c, id));
/** Reviews stay, with the score they had. */
export const deleteScorecardAction = (_brand: string, id: string) =>
  run(() => {
    const card = found(getScorecard(get(), id), "Scorecard not found.");
    settle("qa.scorecard.delete", card.name, (d) => withSettings(d, { scorecards: d.settings.scorecards.filter((c) => c.id !== id) }));
    return null;
  });
