import type { Project } from "./nerveseo-projects.ts";

export type ToolSummary = {
  tool: string;
  label: string;
  href: string;
  state: "empty" | "running" | "ready" | "error";
  headline?: { label: string; value: string; delta?: number | null; deltaUnit?: "percent" | "points" | "absolute"; upIsGood?: boolean };
  stats?: { label: string; value: string }[];
  spark?: number[];
  updatedAt?: string;
  cta?: string;
  note?: string;
};
export type SummaryProvider = (project: Project) => Promise<ToolSummary>;
