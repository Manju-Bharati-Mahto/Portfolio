import type { CxCore, CxMention } from "@/lib/demos/nerveseo-cx";
import { DEFAULT_CRISIS, type CrisisEvent, type CrisisSettings, type Playbook } from "@/lib/demos/nerveseo-cx-listening";
import { KB_CATEGORIES, seedArticles, seedBoard, seedCrisis, seedTopicOptions, seedVault, type Board, type KbArticle, type KbCategory, type TopicOptions, type VaultDoc } from "@/lib/demos/nerveseo-cx-listening-seed";

/** What one source gave back in the last fetch */
export interface FetchLine {
  returned: number;
  fetched: number;
  inserted: number;
}
export interface ChatSource {
  kind: "data" | "vault" | "kb";
  label: string;
  url?: string | null;
}
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: ChatSource[];
  created_at: string;
}
export interface Chat {
  id: string;
  title: string;
  updated_at: string;
  messages: ChatMessage[];
}
export interface Brief {
  id: string;
  period: "weekly" | "monthly";
  body: string;
  created_at: string;
}
export interface ConnectorToken {
  token: string;
  label: string;
  created_at: string;
  last_used_at: string | null;
}

/** Listening, crisis, the command centre, contacts, the knowledge base and the assistant. */
export interface ListeningSlice {
  settings: CrisisSettings;
  lastFetchAt: string | null;
  lastFetch: Record<string, FetchLine>;
  lastDetectAt: string;
  /** How often "Fetch now" ran, so each run finds different sample mentions */
  fetches: number;
  events: CrisisEvent[];
  playbooks: Playbook[];
  boards: Board[];
  wallTheme: string;
  topicOptions: Record<string, TopicOptions>;
  /** Mentions and tickets liked as the brand */
  liked: string[];
  categories: KbCategory[];
  articles: KbArticle[];
  vault: VaultDoc[];
  chats: Chat[];
  briefs: Brief[];
  briefSettings: { cadence: "off" | "weekly" | "monthly"; recipients: string[] };
  tokens: ConnectorToken[];
}

const HOUR = 3_600_000;
function firstFetch(mentions: CxMention[], now: number) {
  const report: Record<string, FetchLine> = {};
  for (const m of mentions) {
    const age = now - Date.parse(m.published_at);
    if (age > 7 * 24 * HOUR) continue;
    const line = (report[m.source] ??= { returned: 0, fetched: 0, inserted: 0 });
    line.returned++;
    line.fetched++;
    if (age < 12 * HOUR) line.inserted++;
  }
  return report;
}

export const seedListening = (core: CxCore, now: number): ListeningSlice => {
  const at = (hours: number) => new Date(now - hours * HOUR).toISOString();
  return {
    settings: { ...DEFAULT_CRISIS, escalationOwner: "Arjun Mehra" },
    lastFetchAt: at(0.6),
    lastFetch: firstFetch(core.mentions, now),
    lastDetectAt: at(0.6),
    fetches: 0,
    ...seedCrisis(core, now),
    boards: [seedBoard(core, at(24 * 60))],
    wallTheme: "midnight",
    topicOptions: seedTopicOptions(),
    liked: [],
    categories: KB_CATEGORIES,
    articles: seedArticles(now),
    vault: seedVault(now),
    chats: [],
    briefs: [],
    briefSettings: { cadence: "weekly", recipients: ["arjun@riverside.demo"] },
    tokens: [{ token: "demo_7c1e90ab42", label: "Leadership assistant", created_at: at(24 * 20), last_used_at: at(26) }],
  };
};
