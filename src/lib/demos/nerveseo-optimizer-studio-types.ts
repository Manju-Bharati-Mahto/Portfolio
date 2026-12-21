import type { ContentFlag, EnsembleResult, FactGuardResult, Finding, OriginalityResult } from "./nerveseo-optimizer-studio-checks.ts";

export const DIMENSIONS = [
  { id: "mainPoint", label: "Clear main point" },
  { id: "flow", label: "Logical flow" },
  { id: "specificity", label: "Specific wording" },
  { id: "variety", label: "Sentence variety" },
  { id: "tone", label: "Audience-appropriate tone" },
  { id: "noFiller", label: "No filler / generic phrasing" },
  { id: "grammar", label: "Grammar & structure" },
] as const;
export type DimId = (typeof DIMENSIONS)[number]["id"];
export type ArticulationDim = { id: DimId; label: string; before: number; after: number; regressed: boolean };
export type ArticulationResult = { available: boolean; pass: boolean; dims: ArticulationDim[]; note: string };

export type HumanizeChange = { type: "grammar" | "clarity" | "tone" | "concision" | "placeholder"; note: string };

/** One checked text with its results, its rewrite and its approval. */
export type StudioDoc = {
  id: string;
  title: string;
  original: string;
  humanized: string | null;
  instructions: string;
  detector: EnsembleResult | null;
  checks: ContentFlag[];
  originality: OriginalityResult | null;
  factGuard: FactGuardResult | null;
  articulation: ArticulationResult | null;
  findings: Finding[];
  changes: HumanizeChange[];
  humanizeStatus: "passed" | "blocked" | null;
  status: "draft" | "approved";
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
export type StudioDocSummary = Pick<StudioDoc, "id" | "title" | "status" | "updatedAt"> & { label: string | null; words: number };
