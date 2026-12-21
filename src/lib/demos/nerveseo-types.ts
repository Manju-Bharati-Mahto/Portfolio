export type Intent = "informational" | "navigational" | "commercial" | "transactional";
export const INTENTS: Intent[] = ["informational", "navigational", "commercial", "transactional"];

export type SerpFeature =
  | "ai_overview"
  | "featured_snippet"
  | "people_also_ask"
  | "local_pack"
  | "image_pack"
  | "video"
  | "top_stories"
  | "shopping"
  | "reviews"
  | "sitelinks"
  | "knowledge_panel"
  | "ads_top"
  | "discussions"
  | "related_searches";

export const SERP_FEATURES: { id: SerpFeature; label: string }[] = [
  { id: "ai_overview", label: "AI Overview" },
  { id: "featured_snippet", label: "Featured snippet" },
  { id: "people_also_ask", label: "People also ask" },
  { id: "local_pack", label: "Local pack" },
  { id: "image_pack", label: "Image pack" },
  { id: "video", label: "Video" },
  { id: "top_stories", label: "Top stories" },
  { id: "shopping", label: "Shopping ads" },
  { id: "reviews", label: "Reviews" },
  { id: "sitelinks", label: "Sitelinks" },
  { id: "knowledge_panel", label: "Knowledge panel" },
  { id: "ads_top", label: "Ads top" },
  { id: "discussions", label: "Discussions and forums" },
  { id: "related_searches", label: "Related searches" },
];

export type KeywordMetrics = {
  keyword: string;
  db: string;
  volume: number;
  globalVolume: number;
  cpc: number;
  competition: number;
  kd: number;
  intents: Intent[];
  serpFeatures: SerpFeature[];
  trend: number[];
  results: number;
  words: number;
  topicId: string;
};

export type SerpResult = {
  position: number;
  domain: string;
  url: string;
  title: string;
  description: string;
};

export type RankedKeyword = {
  keyword: string;
  position: number;
  previousPosition: number | null;
  url: string;
  metrics: KeywordMetrics;
  traffic: number;
  trafficPct: number;
  trafficCost: number;
  branded: boolean;
  ownedFeatures: SerpFeature[];
};

export type MonthlyPoint = {
  month: string;
  organicTraffic: number;
  organicKeywords: number;
  paidTraffic: number;
  paidKeywords: number;
  top3: number;
  top10: number;
  top20: number;
  top100: number;
  backlinks: number;
  referringDomains: number;
  authorityScore: number;
};

export type DomainFacts = {
  domain: string;
  db: string;
  topicId: string;
  topicName: string;
  homeDb: string;
  strength: number;
  authorityScore: number;
  organicTraffic: number;
  organicKeywords: number;
  organicTrafficCost: number;
  paidTraffic: number;
  paidKeywords: number;
  paidTrafficCost: number;
  backlinks: number;
  referringDomains: number;
  referringIps: number;
  followRatio: number;
  trafficChangePct: number;
  keywordsChangePct: number;
  history: MonthlyPoint[];
};

export type CountryShare = { db: string; name: string; flag: string; traffic: number; keywords: number; share: number };
