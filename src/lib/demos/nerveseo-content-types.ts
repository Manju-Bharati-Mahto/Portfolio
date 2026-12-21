import type { SerpFeature } from "./nerveseo-types.ts";

/** What a check reads from a page. */
export interface PageFacts {
  finalUrl: string;
  https: boolean;
  bytes: number;
  title: string;
  metaDescription: string;
  h1s: string[];
  h2s: string[];
  canonical: string | null;
  robots: string;
  noindex: boolean;
  lang: string | null;
  viewport: boolean;
  og: { title: boolean; description: boolean; image: boolean };
  schemaTypes: string[];
  invalidJsonLd: number;
  words: number;
  longParagraphs: number;
  flesch: number | null;
  avgSentenceLength: number;
  longSentences: number;
  images: number;
  imagesMissingAlt: number;
  imagesNoDimensions: number;
  internalLinks: number;
  externalLinks: number;
  jumpLinks: number;
  lists: number;
  tables: number;
  hasVideo: boolean;
  snippet: string;
}
/** One of the top 10 pages, read for comparison. */
export interface RealRival {
  position: number;
  domain: string;
  url: string;
  title: string;
  fetched: boolean;
  words: number | null;
  mentions: number | null;
  readability: number | null;
  images: number;
  h2: number;
  hasVideo: boolean;
  titleKw: boolean;
  h1Kw: boolean;
  metaKw: boolean;
}
export interface RivalAvg {
  crawled: number;
  words: number;
  wordsRange: [number, number];
  mentions: number;
  readability: number | null;
  images: number;
  h2: number;
  titleKw: number;
  h1Kw: number;
  metaKw: number;
  video: number;
}
export interface SemanticTerm { term: string; rivals: number; of: number }
export interface GscPageData {
  start: string;
  end: string;
  /** Totals of the page. Null when nobody saw it in Google. */
  page: { clicks: number; impressions: number; ctr: number; position: number } | null;
  queries: { query: string; clicks: number; impressions: number; ctr: number; position: number }[];
  /** Pages of the site that show for the target keyword */
  keywordPages: { url: string; clicks: number; impressions: number; position: number }[];
}
export interface SerpBench {
  features: SerpFeature[];
  position: number | null;
  rankingUrl: string | null;
  depth: number;
  avg: RivalAvg | null;
  rivals: RealRival[];
  semantic: SemanticTerm[];
  related: string[];
  questions: string[];
}
export interface StoredBenchmark { v: 2; serp: SerpBench | null; serpError: string | null; gsc: GscPageData | null; gscError: string | null }

/** A page the project wants to rank, with the search it should rank for. */
export interface Target { id: string; url: string; keyword: string; origin: string }
export interface Suggestion { url: string; keyword: string; impressions: number | null; clicks: number | null; position: number | null; origin: "gsc" | "live"; note?: string }
