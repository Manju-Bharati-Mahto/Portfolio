import type { CxCore } from "@/lib/demos/nerveseo-cx";
import { scoreReview, type QaAnswers } from "../model/insights/metrics";
import { DEFAULT_SETTINGS } from "../model/insights/survey-defs";
import type { ReviewRow, Scorecard, SettingsSlice, SurveyInvite, SurveyResponse } from "../slices/settings";

const DAY = 24 * 3_600_000;

/** Scorecards, reviews, coaching and surveys. Reviews and survey answers are made from the demo's own solved tickets. */
export function seedQuality(core: CxCore, now: number): Pick<SettingsSlice, "scorecards" | "reviews" | "coaching" | "surveys" | "responses" | "surveyInvites"> {
  const days = (n: number) => new Date(now - n * DAY).toISOString();
  const later = (iso: string, hours: number) => new Date(Math.min(now - 60_000, Date.parse(iso) + hours * 3_600_000)).toISOString();

  const card: Scorecard = {
    id: "sc-1", project_id: core.brand.id, name: "Support conversation quality", description: "Greeting, understanding, resolution, tone and compliance.", pass_score: 80, active: true, created_at: days(150),
    form_type: "evaluation", team_id: null, due_days: 5, auto_accept: true, tags: ["monthly"],
    sections: [
      { id: "s1", name: "Opening", criteria: [{ id: "c1", label: "Greets the customer and uses their name", weight: 5 }, { id: "c2", label: "Acknowledges the issue", weight: 10 }] },
      { id: "s2", name: "Resolution", criteria: [{ id: "c3", label: "Asks the right questions to understand the problem", weight: 15 }, { id: "c4", label: "Provides a correct and complete solution", weight: 30 }, { id: "c5", label: "Sets clear next steps / expectations", weight: 10 }, { id: "c11", label: "First reply within 4 hours", weight: 10, type: "auto", auto: { metric: "frt", target: 4 } }] },
      { id: "s3", name: "Communication", criteria: [{ id: "c6", label: "Empathetic, professional tone", weight: 15, type: "scale", scaleMax: 5 }, { id: "c7", label: "Clear grammar and formatting", weight: 10 }, { id: "c8", label: "Closes the conversation properly", weight: 5 }] },
      { id: "s4", name: "Compliance", criteria: [{ id: "c9", label: "No sharing of personal data or credentials", weight: 0, fatal: true }, { id: "c10", label: "No false promises about policy, refunds or pricing", weight: 0, fatal: true }] },
    ],
  };
  const coachingCard: Scorecard = {
    id: "sc-2", project_id: core.brand.id, name: "Coaching: tone and empathy", description: "Used after a low tone score.", pass_score: 70, active: true, created_at: days(90),
    form_type: "coaching", team_id: null, due_days: 7, auto_accept: false, tags: [],
    sections: [{ id: "k1", name: "What we looked at", criteria: [{ id: "k1a", label: "Names the customer's worry in the first line", weight: 40 }, { id: "k1b", label: "Offers a date or a person", weight: 60 }, { id: "k1c", label: "What will you try next week?", weight: 0, type: "input" }] }],
  };

  const solved = core.tickets.filter((t) => t.resolved_at && t.first_response_at && t.assignee_id).sort((a, b) => b.resolved_at!.localeCompare(a.resolved_at!));
  const all = card.sections.flatMap((s) => s.criteria);
  const answersFor = (i: number, agent: string): QaAnswers => {
    // Omar's scores slide week by week, so the early warning on the coaching page has something to show
    const weak = agent === "u-omar" ? Math.max(0, 6 - Math.floor(i / 5)) : i % 4 === 1 ? 3 : 1;
    return Object.fromEntries(all.map((c, k) => [c.id, c.fatal ? 1 : c.type === "scale" ? (weak > 3 ? 0.25 : 0.75) : c.type === "auto" ? 1 : (k + i) % 9 < weak ? (k % 2 ? 0 : 0.5) : 1]));
  };
  const reviews: ReviewRow[] = solved.slice(0, 30).map((t, i) => {
    const status: ReviewRow["status"] = i < 4 ? "queued" : i === 4 ? "draft" : i === 6 || i === 13 ? "disputed" : i === 17 ? "resolved" : "submitted";
    const answers = status === "queued" ? {} : answersFor(i, t.assignee_id!);
    const result = scoreReview(card.sections, answers);
    const at = later(t.resolved_at!, 20);
    const done = status !== "queued" && status !== "draft";
    return {
      id: `qr-${i + 1}`, ticket_id: t.id, scorecard_id: card.id, agent_id: t.assignee_id, reviewer_id: status === "queued" ? null : i % 3 ? "u-arjun" : "u-sana", status, answers, score: result.score, fatal: result.fatal,
      ai_suggestion: null, comment: done ? ["Clear and kind. Could have offered a date.", "Good answer, sent quickly.", "The link was missing in the first reply."][i % 3] : "", coaching: done && i % 4 === 1 ? "Name the next step and when it happens." : "",
      dispute_reason: status === "disputed" ? "The customer had already been given the date on the phone." : status === "resolved" ? "I was covering for another desk that day." : null,
      dispute_response: status === "resolved" ? "Agreed. The resolution score was raised." : null,
      submitted_at: done ? at : null, updated_at: at, tags: i % 5 === 0 ? ["sample"] : [], supervisor_id: done ? "u-arjun" : null, text_answers: {}, due_at: done ? new Date(Date.parse(at) + 5 * DAY).toISOString() : null,
      accepted_at: done && status === "submitted" && i > 9 ? later(at, 20) : null, auto_accepted: done && i > 20,
    };
  });

  const asked = solved.filter((t) => t.csat != null || t.number % 3 === 0);
  const surveyInvites: SurveyInvite[] = asked.map((t, i) => ({ id: `inv-${i + 1}`, survey_id: "sv-csat", ticket_id: t.id, source: "auto", delivered: true, created_at: t.resolved_at!, responded_at: t.csat != null ? later(t.resolved_at!, 5 + (i % 20)) : null }));
  const said: Record<number, string[]> = { 5: ["Quick and friendly.", "Sorted in one message."], 4: ["Good help, thank you."], 3: ["It took a while."], 2: ["Had to ask twice."], 1: ["Still not fixed."] };
  const responses: SurveyResponse[] = asked.filter((t) => t.csat != null).map((t, i) => ({
    id: `rs-${i + 1}`, survey_id: "sv-csat", score: t.csat, answers: {}, comment: i % 2 ? "" : said[t.csat!][i % said[t.csat!].length], sentiment: i % 2 ? null : t.csat! > 3 ? "positive" : t.csat === 3 ? "neutral" : "negative",
    created_at: later(t.resolved_at!, 5 + (i % 20)), ticket_id: t.id,
  }));
  const npsScores = [10, 9, 9, 7, 10, 8, 6, 9, 10, 3, 8, 9, 10, 7, 9, 5, 10, 9, 8, 10, 6, 9, 10, 7];
  responses.push(...npsScores.map((score, i) => ({ id: `rn-${i + 1}`, survey_id: "sv-nps", score, answers: {}, comment: i % 3 ? "" : score > 8 ? "Would send my sister here." : score > 6 ? "Good campus, slow office." : "Fees are hard to understand.", sentiment: i % 3 ? null : score > 8 ? "positive" : score > 6 ? "neutral" : "negative", created_at: days(2 + i * 3.4), ticket_id: null })));
  responses.push(...["Friends", "Instagram", "Open house", "Instagram", "Search", "Friends", "Open house"].map((found, i) => ({ id: `rc-${i + 1}`, survey_id: "sv-visit", score: 3 + (i % 3), answers: { q1: 3 + (i % 3), q2: found, q3: i % 2 ? "More time in the labs." : "" }, comment: "", sentiment: null, created_at: days(4 + i * 2), ticket_id: null })));

  return {
    scorecards: [card, coachingCard],
    reviews,
    coaching: [
      { id: "co-1", agent_id: "u-omar", scorecard_id: "sc-2", supervisor_id: "u-arjun", assigned_by: "u-sana", notes: "Read the three low tone reviews together and rewrite one reply.", outcome: "", status: "assigned", due_at: new Date(now + 3 * DAY).toISOString(), completed_at: null, created_at: days(4) },
      { id: "co-2", agent_id: "u-dev", scorecard_id: null, supervisor_id: "u-arjun", assigned_by: "u-arjun", notes: "How to close a hostel ticket with a clear date.", outcome: "Dev now sends the repair slot in the first reply.", status: "completed", due_at: days(10), completed_at: days(11), created_at: days(18) },
    ],
    surveys: [
      { id: "sv-csat", project_id: core.brand.id, name: "After a ticket is solved", kind: "csat", question: "How satisfied were you with the support you received?", questions: [], thank_you: "Thank you. We read every answer.", status: "active", auto_send: true, created_at: days(140), settings: DEFAULT_SETTINGS },
      { id: "sv-nps", project_id: core.brand.id, name: "Student recommendation", kind: "nps", question: "How likely are you to recommend us to a friend or colleague?", questions: [], thank_you: "Thank you for your time.", status: "active", auto_send: false, created_at: days(100), settings: DEFAULT_SETTINGS },
      { id: "sv-visit", project_id: core.brand.id, name: "Campus visit feedback", kind: "custom", question: "", questions: [{ id: "q1", label: "How was your visit?", type: "rating5", required: true }, { id: "q2", label: "How did you hear about us?", type: "choice", options: ["Friends", "Instagram", "Search", "Open house"], required: true }, { id: "q3", label: "What should we change?", type: "text" }], thank_you: "See you on campus.", status: "paused", auto_send: false, created_at: days(40), settings: DEFAULT_SETTINGS },
    ],
    responses,
    surveyInvites,
  };
}
