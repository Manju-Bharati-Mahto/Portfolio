import type { Intent, SerpFeature } from "./nerveseo-types.ts";

export type Device = "desktop" | "mobile";
export type DeviceMode = Device | "both";
export type CampaignSource = "demo" | "dataforseo" | "search-console";
export const SOURCE_INFO: Record<CampaignSource, { label: string; short: string }> = {
  "search-console": { label: "Google Search Console", short: "Search Console" },
  dataforseo: { label: "Live Google SERPs (DataForSEO)", short: "DataForSEO" },
  demo: { label: "Demo engine", short: "Demo data" },
};
export const CHECK_JOB = "position-tracking.check";
export const MAX_KEYWORDS = 500;
export const MAX_COMPETITORS = 10;
export const BACKFILL_DAYS = 30;
export const RANGES = [7, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];

export type Campaign = {
  projectId: string;
  engine: "google";
  db: string;
  location: string;
  device: DeviceMode;
  competitors: string[];
  source: CampaignSource;
  createdAt: string;
  updatedAt: string;
  lastCheckAt: string | null;
  firstDay: string | null;
  lastDay: string | null;
  /** How often it was checked again on the last day. */
  checks: number;
};

export type TagRef = { id: string; name: string };
export type Tag = TagRef & { keywords: number; createdAt: string };

export type TrackedKeyword = {
  id: string;
  keyword: string;
  volume: number | null;
  cpc: number | null;
  kd: number | null;
  intents: Intent[];
  tags: TagRef[];
  createdAt: string;
  /** Added, but not checked yet. */
  pending?: boolean;
};

export type KeywordEntry = { keyword: string; tags: string[] };

export type DomainPoint = { domain: string; position: number | null; url: string | null };

export type DayAggregate = {
  day: string;
  domain: string;
  keywords: number;
  ranked: number;
  top3: number;
  top10: number;
  top20: number;
  top100: number;
  visibility: number;
  traffic: number;
  avgPosition: number | null;
  clicks: number | null;
  impressions: number | null;
};

export type AlertKind = "enter_top" | "leave_top" | "drop" | "rise" | "overtaken" | "visibility_change";
export type Severity = "info" | "success" | "warning" | "critical";

export const ALERT_KINDS: { id: AlertKind; label: string; thresholdLabel: string | null; defaultThreshold: number; defaultSeverity: Severity; describe: (n: number, competitor?: string | null) => string }[] = [
  { id: "enter_top", label: "Keyword enters top N", thresholdLabel: "Top N", defaultThreshold: 10, defaultSeverity: "success", describe: (n) => `Keyword enters the top ${n}` },
  { id: "leave_top", label: "Keyword leaves top N", thresholdLabel: "Top N", defaultThreshold: 10, defaultSeverity: "warning", describe: (n) => `Keyword drops out of the top ${n}` },
  { id: "drop", label: "Position drops by N or more", thresholdLabel: "Positions", defaultThreshold: 5, defaultSeverity: "warning", describe: (n) => `Position drops by ${n}+ places` },
  { id: "rise", label: "Position rises by N or more", thresholdLabel: "Positions", defaultThreshold: 5, defaultSeverity: "success", describe: (n) => `Position improves by ${n}+ places` },
  { id: "overtaken", label: "Competitor overtakes you", thresholdLabel: null, defaultThreshold: 0, defaultSeverity: "critical", describe: (_n, c) => `${c || "Any competitor"} overtakes you` },
  { id: "visibility_change", label: "Visibility changes by X%", thresholdLabel: "Change %", defaultThreshold: 10, defaultSeverity: "warning", describe: (n) => `Visibility changes by ${n}%+ day over day` },
];
export const alertKind = (id: string) => ALERT_KINDS.find((k) => k.id === id) ?? ALERT_KINDS[0];

export type AlertRule = {
  id: string;
  projectId: string;
  projectName: string;
  projectDomain: string;
  name: string;
  kind: AlertKind;
  threshold: number;
  device: Device | null;
  tagId: string | null;
  tagName: string | null;
  competitor: string | null;
  severity: Severity;
  enabled: boolean;
  lastTriggeredAt: string | null;
  triggerCount: number;
  createdAt: string;
};

export type AlertRuleInput = {
  projectId: string;
  name: string;
  kind: AlertKind;
  threshold: number;
  device: Device | null;
  tagId: string | null;
  competitor: string | null;
  severity: Severity;
  enabled: boolean;
};

export type OverviewRow = {
  id: string;
  keyword: string;
  tags: TagRef[];
  intents: Intent[];
  volume: number | null;
  cpc: number | null;
  kd: number | null;
  start: number | null;
  end: number | null;
  change: number | null;
  visibility: number;
  traffic: number | null;
  clicks: number | null;
  impressions: number | null;
  ctr: number | null;
  url: string | null;
  features: SerpFeature[];
  owned: SerpFeature[];
  competitors: Record<string, { start: number | null; end: number | null }>;
  spark: (number | null)[];
  best: number | null;
};

export type ImpactRow = { id: string; keyword: string; start: number | null; end: number | null; impact: number; volume: number | null };
