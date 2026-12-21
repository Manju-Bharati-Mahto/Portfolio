/** Nerve Signal CX demo, publishing: the records and the rules that only need those records. */
import type { ChannelResult, PostStatus, PubChannel, Utm } from "../../components/apps/browser/demos/nerveseo/cx/model/publishing/core";
import type { Decision, PostOptions, TagPolicy } from "../../components/apps/browser/demos/nerveseo/cx/model/publishing/options";

export interface PubComment {
  id: string;
  author_name: string;
  kind: string;
  body: string;
  created_at: string;
}
export interface PubPost {
  id: string;
  title: string;
  body: string;
  variants: Record<string, string>;
  channels: PubChannel[];
  media: string[];
  first_comment: string;
  link_url: string | null;
  utm: Utm;
  campaign_id: string | null;
  author_id: string;
  approver_ids: string[];
  status: PostStatus;
  scheduled_at: string | null;
  published_at: string | null;
  results: Record<string, ChannelResult>;
  created_at: string;
  updated_at: string;
  post_type: string;
  options: PostOptions;
  content_tags: string[];
  comments: PubComment[];
  decisions: Decision[];
}
export interface PubLink {
  id: string;
  code: string;
  target_url: string;
  label: string;
  channel: string | null;
  post_id: string | null;
  campaign_id: string | null;
  created_at: string;
}
export interface PubClick {
  link_id: string;
  at: string;
  device: "mobile" | "desktop" | "tablet";
  ref: string | null;
}
export interface PubCampaign {
  id: string;
  name: string;
  color: number;
  starts_on: string | null;
  ends_on: string | null;
  notes: string;
}
export interface PubAsset {
  id: string;
  filename: string;
  mime: string;
  size: number;
  /** A drawing, or the visitor's own file while the tab is open */
  url: string;
  tags: string[];
  created_at: string;
  approval: "none" | "pending" | "approved" | "rejected";
  approval_note: string;
  approval_by: string | null;
  approval_at: string | null;
  uploaded_by: string;
  origin: "ai" | null;
}
export interface PubSettings {
  requireApproval: boolean;
  quotaMb: number;
  requireAssetApproval: boolean;
  tagPolicy: TagPolicy;
  contentTags: string[];
  failureEmail: boolean;
}
export type PubRole = "author" | "approver" | "tagger";
export interface AbTest {
  id: string;
  name: string;
  hypothesis: string;
  channels: PubChannel[];
  link_url: string;
  post_a_id: string | null;
  post_b_id: string | null;
  min_clicks: number;
  confidence: number;
  status: "draft" | "running" | "completed";
  winner: "a" | "b" | "none" | null;
  started_at: string | null;
  ends_at: string | null;
  decided_at: string | null;
  created_at: string;
  created_by: string;
}
export interface PublishSlice {
  settings: PubSettings;
  roles: { user_id: string; role: PubRole }[];
  /** Accounts changed by the visitor: a name links one, null takes it away. Others come from the shared channels. */
  accounts: Partial<Record<PubChannel, string | null>>;
  posts: PubPost[];
  links: PubLink[];
  clicks: PubClick[];
  campaigns: PubCampaign[];
  assets: PubAsset[];
  tests: AbTest[];
}

const DAY = 86_400_000;
/** Clicks of the last `days` days by day, with the same number of days before them for comparison. */
export function clickWindow(clicks: PubClick[], days: number, now: number) {
  const key = (t: number) => new Date(t).toISOString().slice(0, 10);
  const count = new Map<string, number>();
  const from = now - (days - 1) * DAY;
  const start = key(from), before = key(from - days * DAY);
  const current: PubClick[] = [], previous: PubClick[] = [];
  for (const c of clicks) {
    const day = c.at.slice(0, 10);
    if (day >= start) current.push(c);
    else if (day >= before) previous.push(c);
    else continue;
    count.set(day, (count.get(day) ?? 0) + 1);
  }
  const series = Array.from({ length: days }, (_, i) => {
    const day = key(from + i * DAY);
    return { day, clicks: count.get(day) ?? 0, prev: count.get(key(from + (i - days) * DAY)) ?? 0 };
  });
  return { current, previous, series };
}
/** Counts a list by a key, most frequent first. */
export function tally<T>(list: T[], key: (x: T) => string | null) {
  const m = new Map<string, number>();
  for (const x of list) m.set(key(x) ?? "", (m.get(key(x) ?? "") ?? 0) + 1);
  return [...m].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
}
