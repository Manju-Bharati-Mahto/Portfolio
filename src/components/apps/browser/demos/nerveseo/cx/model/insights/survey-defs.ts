import { AppError } from "../../base/domain";

export type SurveyConditions = { channels?: string[]; priorities?: string[]; tags?: string[]; classificationIds?: string[]; fields?: { key: string; value: string }[] };
export type SurveySettings = {
  emailSubject: string;
  emailTemplate: string;
  trigger: "solved" | "closed";
  inline: boolean;
  socialEmail: boolean;
  redirectUrl: string;
  background: string;
  conditions: SurveyConditions;
};

export const DEFAULT_TEMPLATE = "Hi {{name}},\n\n{{question}}\n\n{{rating_links}}\nShare your feedback: {{link}}\n\nThank you,\n{{brand}}";
export const DEFAULT_SETTINGS: SurveySettings = {
  emailSubject: "How did we do? (ticket #{{ticket}})",
  emailTemplate: DEFAULT_TEMPLATE,
  trigger: "solved",
  inline: true,
  socialEmail: false,
  redirectUrl: "",
  background: "",
  conditions: {},
};

const PRIORITIES = ["low", "normal", "high", "urgent"];
const link = (v: string) => {
  const url = v.trim();
  if (!url) return "";
  let u: URL;
  try { u = new URL(url); } catch { throw new AppError("Enter a full https:// URL"); }
  if (!/^https?:$/.test(u.protocol)) throw new AppError("Use an http(s) URL");
  return url.slice(0, 500);
};
/** Checks survey settings before they are saved and returns them tidied up. */
export function cleanSettings(s: SurveySettings): SurveySettings {
  const subject = s.emailSubject.trim();
  if (!subject) throw new AppError("Subject is required");
  const template = s.emailTemplate.trim();
  if (!template.includes("{{link}}") && !template.includes("{{rating_links}}")) throw new AppError("The template must include {{link}} or {{rating_links}}");
  const c = s.conditions;
  return {
    emailSubject: subject.slice(0, 200), emailTemplate: template.slice(0, 4000), trigger: s.trigger, inline: s.inline, socialEmail: s.socialEmail, redirectUrl: link(s.redirectUrl), background: link(s.background),
    conditions: {
      channels: c.channels?.slice(0, 30), priorities: c.priorities?.filter((p) => PRIORITIES.includes(p)), tags: c.tags?.map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 30),
      classificationIds: c.classificationIds?.slice(0, 50), fields: c.fields?.filter((f) => f.key).slice(0, 10),
    },
  };
}

export function inlineRatingLinks(kind: "csat" | "nps", url: string) {
  const sep = url.includes("?") ? "&" : "?";
  const scores = kind === "nps" ? Array.from({ length: 11 }, (_, i) => i) : [5, 4, 3, 2, 1];
  const label = (n: number) => (kind === "nps" ? `${n}` : ["", "1 - Very dissatisfied", "2 - Dissatisfied", "3 - Neutral", "4 - Satisfied", "5 - Very satisfied"][n]);
  return `${kind === "nps" ? "Rate from 0 (not likely) to 10 (very likely):" : "Rate your experience:"}\n${scores.map((n) => `${label(n)}: ${url}${sep}r=${n}`).join("\n")}\n`;
}

export function fillSurveyTemplate(tpl: string, v: { name?: string; ticket?: number; brand?: string; question?: string; link?: string; ratingLinks?: string }) {
  return tpl
    .replace(/\{\{\s*name\s*\}\}/g, v.name || "there")
    .replace(/\{\{\s*ticket\s*\}\}/g, v.ticket != null ? String(v.ticket) : "")
    .replace(/\{\{\s*brand\s*\}\}/g, v.brand ?? "")
    .replace(/\{\{\s*question\s*\}\}/g, v.question ?? "")
    .replace(/\{\{\s*rating_links\s*\}\}/g, v.ratingLinks ?? "")
    .replace(/\{\{\s*link\s*\}\}/g, v.link ?? "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
