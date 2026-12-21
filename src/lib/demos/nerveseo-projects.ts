import { AppError, database, rootDomain } from "./nerveseo-format.ts";

export interface Project {
  id: string;
  owner_id: string;
  name: string;
  domain: string;
  country: string;
  language: string;
  device: "desktop" | "mobile";
  location: string;
  brand_terms: string[];
  settings: Record<string, unknown>;
  created_at: string;
  competitors: string[];
}
export interface ProjectInput {
  name: string;
  domain: string;
  country?: string;
  language?: string;
  device?: "desktop" | "mobile";
  location?: string;
  competitors?: string[];
  brand_terms?: string[];
}
export const OWNER = "ishaan";
const DAY = 86_400_000;
export const daysAgo = (n: number, hour = 9) => {
  const d = new Date(Date.now() - n * DAY);
  d.setHours(hour, 12, 0, 0);
  return new Date(Math.min(d.getTime(), Date.now() - 60_000)).toISOString();
};

const base = { owner_id: OWNER, language: "en", settings: {} };
/** One site with every tool running, one half set up, one new. Between them they show every state a widget has. */
export const seedProjects = (): Project[] => [
  { ...base, id: "riverside", name: "Riverside University", domain: "riversideuniversity.demo", country: "IN", device: "desktop", location: "Pune, Maharashtra", brand_terms: ["riverside university", "riverside uni"], settings: { siteAudit: { limit: 250, source: "both", schedule: "weekly" } }, created_at: daysAgo(142), competitors: ["hillview-university.demo", "northgate-college.demo", "lakeside-university.demo"] },
  { ...base, id: "online", name: "Riverside Online", domain: "riversideonline.demo", country: "IN", device: "mobile", location: "", brand_terms: ["riverside online"], created_at: daysAgo(58), competitors: ["skilltrack.example", "coursenest.example"] },
  { ...base, id: "planwise", name: "Planwise", domain: "planwise.example", country: "US", device: "desktop", location: "", brand_terms: ["planwise"], created_at: daysAgo(6), competitors: [] },
];

const clean = (domain: string, list: string[]) => {
  const out = [...new Set(list.filter((d) => d.trim()).map(rootDomain))].filter((d) => d !== domain);
  if (out.length > 10) throw new AppError("A project can have up to 10 competitors.");
  return out;
};
const nameOf = (name: string) => {
  if (!name.trim()) throw new AppError("Name is required");
  if (name.trim().length > 100) throw new AppError("Use at most 100 characters for the name.");
  return name.trim();
};

export function newProject(all: Project[], id: string, input: ProjectInput): Project {
  const domain = rootDomain(input.domain);
  if (all.some((p) => p.domain === domain)) throw new AppError(`You already have a project for ${domain}.`);
  return {
    ...base,
    id,
    name: nameOf(input.name),
    domain,
    country: database(input.country).code,
    language: input.language ?? "en",
    device: input.device ?? "desktop",
    location: input.location?.trim() ?? "",
    brand_terms: input.brand_terms ?? [],
    created_at: new Date().toISOString(),
    competitors: clean(domain, input.competitors ?? []),
  };
}
/** The domain never changes: every tool's history belongs to it. */
export function editProject(p: Project, input: Partial<ProjectInput>): Project {
  return {
    ...p,
    name: input.name === undefined ? p.name : nameOf(input.name),
    country: input.country ? database(input.country).code : p.country,
    language: input.language ?? p.language,
    device: input.device ?? p.device,
    location: input.location?.trim() ?? p.location,
    brand_terms: input.brand_terms ?? p.brand_terms,
    competitors: input.competitors ? clean(p.domain, input.competitors) : p.competitors,
  };
}
