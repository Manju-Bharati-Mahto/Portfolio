import { AppError, get, newId, nowIso, run } from "../../../data/common";
import { found, need, put, settle, withSettings } from "../../../data/settings";
import { DEFAULT_SETTINGS, cleanSettings, type SurveySettings } from "../../../model/insights/survey-defs";
import { KIND_META } from "../../../model/insights/surveys";
import type { Survey, SurveyInvite } from "../../../slices/settings";

const survey = (id: string) => found(get().settings.surveys.find((s) => s.id === id), "Survey not found.");
const change = (action: string, id: string, patch: Partial<Survey>, detail = "") => settle(action, survey(id).name, (d) => withSettings(d, { surveys: d.settings.surveys.map((s) => (s.id === id ? { ...s, ...patch } : s)) }), detail);

export const saveSurveyAction = (_brand: string, s: Pick<Survey, "name" | "kind" | "question" | "questions" | "thank_you" | "status" | "auto_send">, id?: string) =>
  run(() => {
    const name = need(s.name, "Name is required", 120), old = id ? survey(id) : null;
    if (s.kind === "custom" && !s.questions.length) throw new AppError("Add at least one question.");
    for (const q of s.questions) {
      if (!q.label.trim()) throw new AppError("Every question needs a label");
      if (q.type === "choice" && !q.options?.length) throw new AppError(`Add options to “${q.label}”.`);
    }
    const row: Survey = { id: old?.id ?? newId(), project_id: get().brand.id, created_at: old?.created_at ?? nowIso(), settings: old?.settings ?? DEFAULT_SETTINGS, name, kind: old?.kind ?? s.kind, question: s.question.trim() || KIND_META[s.kind].defaultQuestion, questions: s.questions, thank_you: s.thank_you.trim(), status: s.status, auto_send: s.auto_send };
    settle(old ? "survey.update" : "survey.create", name, (d) => withSettings(d, { surveys: put(d.settings.surveys, row) }));
    return { id: row.id };
  });
export const deleteSurveyAction = (_brand: string, id: string) =>
  run(() => {
    settle("survey.delete", survey(id).name, (d) => withSettings(d, { surveys: d.settings.surveys.filter((s) => s.id !== id), responses: d.settings.responses.filter((r) => r.survey_id !== id), surveyInvites: d.settings.surveyInvites.filter((i) => i.survey_id !== id) }));
    return null;
  });
/** One personal link for each survey and ticket. Asking again gives the same one. */
export const ticketLinkAction = (_brand: string, id: string, number: number) =>
  run(() => {
    const d = get(), s = survey(id), t = found(d.tickets.find((x) => x.number === number), `Ticket #${number || ""} not found.`);
    const old = d.settings.surveyInvites.find((i) => i.survey_id === id && i.ticket_id === t.id);
    const row: SurveyInvite = old ?? { id: newId(), survey_id: id, ticket_id: t.id, source: "manual", delivered: false, created_at: nowIso(), responded_at: null };
    if (!old) settle("survey.link", s.name, (x) => withSettings(x, { surveyInvites: [row, ...x.settings.surveyInvites] }), `#${t.number}`);
    return { path: `/s/${id}?t=${row.id}` };
  });
export const updateSurveyFlagsAction = (_brand: string, id: string, patch: Partial<Pick<Survey, "status" | "auto_send">>) =>
  run(() => {
    change("survey.update", id, patch, patch.status ?? (patch.auto_send ? "auto-send on" : "auto-send off"));
    return null;
  });
export const saveSurveySettingsAction = (_brand: string, id: string, settings: SurveySettings) =>
  run(() => {
    change("survey.settings", id, { settings: cleanSettings(settings) });
    return null;
  });
