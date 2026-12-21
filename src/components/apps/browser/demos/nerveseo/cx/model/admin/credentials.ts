import type { SettingsSlice } from "../../slices/settings";
import { AI_TASKS, type AiProvider } from "../ai-routing-model";

type Power = { feature: string; href: string };
type Credential = { id: string; label: string; provider: string; storage: "env" | "db"; env: string[][]; optional?: string[]; detail?: string; savedAt?: { label: string; href: string }; powers: Power[]; note?: string; unsetNote?: string };
export type VarState = { name: string; set: boolean; app: boolean; configurable: boolean };
export type CredentialStatus = Omit<Credential, "env" | "optional"> & { env: VarState[][]; optional: VarState[]; configured: boolean | null; statusLabel: string };

const p = (feature: string, href: string): Power => ({ feature, href });
const ai = [p("Ask AI", "/cx/ask"), p("Suggested replies", "/cx/inbox"), p("Executive brief", "/cx/dashboards")];
/** Which key switches on which CX page. */
const CREDENTIALS: Credential[] = [
  { id: "gemini", label: "Google Gemini", provider: "Google", storage: "env", env: [["GEMINI_API_KEY"]], optional: ["GEMINI_MODEL"], detail: "Standard", powers: [...ai, p("Sentiment and emotions", "/cx/listening/platforms")] },
  { id: "anthropic", label: "Anthropic (Claude)", provider: "Anthropic", storage: "env", env: [["ANTHROPIC_API_KEY"]], optional: ["ANTHROPIC_MODEL"], detail: "Standard", powers: ai },
  { id: "openai", label: "OpenAI", provider: "OpenAI", storage: "env", env: [["OPENAI_API_KEY"]], optional: ["OPENAI_MODEL"], detail: "Standard", powers: ai },
  { id: "sarvam", label: "Sarvam AI", provider: "Sarvam AI", storage: "env", env: [["SARVAM_API_KEY"]], optional: ["SARVAM_MODEL"], detail: "Standard", powers: [p("Ask AI", "/cx/ask"), p("Translation", "/cx/inbox")] },
  { id: "youtube", label: "YouTube Data API", provider: "Google", storage: "env", env: [["YOUTUBE_API_KEY"]], detail: "Free quota", powers: [p("Listening", "/cx/listening/platforms"), p("Social analytics", "/cx/analytics/youtube")] },
  { id: "reddit", label: "Reddit API", provider: "Reddit", storage: "env", env: [["REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET"]], powers: [p("Listening", "/cx/listening/platforms")] },
  { id: "bluesky", label: "Bluesky", provider: "Bluesky", storage: "env", env: [["BLUESKY_HANDLE", "BLUESKY_APP_PASSWORD"]], powers: [p("Listening", "/cx/listening/platforms")] },
  { id: "x", label: "X (Twitter) API", provider: "X", storage: "env", env: [["X_BEARER_TOKEN"], ["X_CONSUMER_KEY", "X_CONSUMER_SECRET"]], powers: [p("Listening", "/cx/listening/platforms"), p("Twitter report", "/cx/reports/twitter")] },
  { id: "news", label: "Google News", provider: "Google", storage: "env", env: [["ENABLE_NEWS_MENTIONS"]], unsetNote: "On by default", powers: [p("Listening", "/cx/listening/platforms")] },
  { id: "email", label: "Outgoing email", provider: "Your mail server", storage: "env", env: [["SMTP_HOST"]], detail: "Ready", powers: [p("Alerts by email", "/cx/settings/alerts"), p("Report schedules", "/cx/reports")] },
  { id: "meta", label: "Meta app (Facebook & Instagram)", provider: "Meta", storage: "db", env: [], savedAt: { label: "Omni-Channel Setup", href: "/cx/settings/channels" }, powers: [p("Tickets", "/cx/inbox"), p("Publishing", "/cx/publishing"), p("Social analytics", "/cx/analytics")] },
  { id: "linkedin", label: "LinkedIn", provider: "LinkedIn", storage: "db", env: [], savedAt: { label: "Publishing settings", href: "/cx/publishing?tab=settings" }, powers: [p("Publishing", "/cx/publishing"), p("LinkedIn People", "/cx/settings/linkedin-people")] },
  { id: "gbp", label: "Google Business Profile", provider: "Google", storage: "db", env: [], savedAt: { label: "Omni-Channel Setup", href: "/cx/settings/channels" }, powers: [p("Reviews in Tickets", "/cx/inbox")] },
];

/** Names that can be set in the app. The rest belong to the server. */
export const isConfigurable = (name: string) => CREDENTIALS.some((c) => c.env.flat().includes(name)) && !["SMTP_HOST", "ENABLE_NEWS_MENTIONS"].includes(name);

export function credentialStatus(s: Pick<SettingsSlice, "keys" | "aiModels">): CredentialStatus[] {
  const state = (name: string): VarState => ({ name, set: !!s.keys[name] || !!s.aiModels[name], app: s.keys[name] === "app" || !!s.aiModels[name], configurable: isConfigurable(name) });
  return CREDENTIALS.map((c) => {
    const env = c.env.map((group) => group.map(state)), on = env.some((g) => g.every((v) => v.set));
    return { ...c, env, optional: (c.optional ?? []).map(state), configured: c.storage === "db" ? null : on, statusLabel: c.storage === "db" ? "Saved per brand" : on ? c.detail ?? "Configured" : c.unsetNote ?? "Not configured" };
  });
}

/* AI providers */
export const AI_IDS: AiProvider[] = ["sarvam", "gemini", "openai", "anthropic"];
const COMPANY: Record<AiProvider, string> = { sarvam: "Sarvam AI", gemini: "Google Gemini", openai: "OpenAI", anthropic: "Anthropic" };
export const keyEnv = (id: AiProvider) => `${id.toUpperCase()}_API_KEY`;
export const modelEnv = (id: AiProvider) => `${id.toUpperCase()}_MODEL`;
/** Not real model names: the demo asks no AI company which models an account may use. */
const MODELS = ["Standard", "Fast", "Advanced"];
const TASK_TAG = { ask: "Ask", sentiment: "Sentiment", replies: "Replies" };

export function aiCards(s: SettingsSlice) {
  const keyed = AI_IDS.filter((id) => s.keys[keyEnv(id)]);
  return AI_IDS.map((id) => {
    const set = keyed.includes(id), model = s.aiModels[modelEnv(id)], used: string[] = [];
    if (set) {
      for (const t of AI_TASKS) {
        const v = s.aiChoices[t.env] || t.fallback;
        if (v === id || (v === "auto" && keyed[0] === id)) used.push(TASK_TAG[t.id]);
      }
      used.push(keyed[0] === id ? "Writing" : "Backup");
      if (id === "sarvam") used.push("Translation");
    }
    return { id, company: COMPANY[id], keyEnv: keyEnv(id), keySet: set, keyApp: s.keys[keyEnv(id)] === "app", keyConfigurable: true, modelEnv: modelEnv(id), model: model ?? MODELS[0], defaultModel: MODELS[0], modelIsDefault: !model, models: MODELS, modelsLive: set, used };
  });
}
export type AiProviderCard = ReturnType<typeof aiCards>[number];
