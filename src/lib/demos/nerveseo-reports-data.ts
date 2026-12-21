import { AppError, rootDomain } from "./nerveseo-format.ts";
import { daysAgo, type Project } from "./nerveseo-projects.ts";
import { ACCENTS, templateById, type AccentId, type Branding, type ReportRecord, type TemplateId } from "./nerveseo-reports-templates.ts";

/** Everything the reports pages remember. Only the settings of a report are kept; its numbers are worked out when it opens. */
export type SavedReport = Omit<ReportRecord, "project_name">;
export interface ReportsData {
  saved: SavedReport[];
}
export interface ReportInput {
  template: TemplateId;
  title: string;
  subject: string;
  db: string;
  project_id: string | null;
  competitors: string[];
  sections: string[];
  branding: Branding;
}

const NO_BRANDING: Branding = { company: "", preparedFor: "", accent: "indigo", intro: "" };

export function seedReports(projects: Project[]): ReportsData {
  if (!projects.some((p) => p.id === "riverside")) return { saved: [] };
  const report = (id: string, template: TemplateId, title: string, days: number, extra: Partial<SavedReport> = {}): SavedReport => ({
    id,
    template,
    title,
    subject: "riversideuniversity.demo",
    db: "IN",
    project_id: "riverside",
    options: {},
    sections: templateById(template)!.sections.filter((s) => s.default).map((s) => s.id),
    branding: NO_BRANDING,
    created_at: daysAgo(days + 20, 11),
    updated_at: daysAgo(days, 11),
    ...extra,
  });
  return {
    saved: [
      report("r1", "project", "Monthly SEO report", 3, { branding: { company: "Riverside University", preparedFor: "Marketing team", accent: "indigo", intro: "How the website did in Google this month, what we fixed, and where the next gains are." } }),
      report("r2", "comparison", "Riverside and its closest rivals", 8, { options: { competitors: ["hillview-university.demo", "northgate-college.demo", "lakeside-university.demo"] }, branding: { ...NO_BRANDING, company: "Riverside University", accent: "teal" } }),
      report("r3", "backlinks", "Backlink health check", 15, { branding: { ...NO_BRANDING, accent: "orange" } }),
      report("r4", "domain", "Domain overview: coursenest.example", 22, { project_id: null, subject: "coursenest.example" }),
    ],
  };
}

/** A report as it will be saved: tidy, with the domain and market of its project. */
export function cleanReport(input: ReportInput, projects: Project[]): Omit<SavedReport, "id" | "created_at" | "updated_at"> {
  const template = templateById(input.template);
  if (!template) throw new AppError("Choose a template.");
  const title = input.title.trim();
  if (!title) throw new AppError("Give the report a title.");
  const known = template.sections.map((s) => s.id);
  const sections = [...new Set(input.sections)].filter((s) => known.includes(s));
  if (!sections.length) throw new AppError("Choose at least one section.");
  const project = input.project_id ? projects.find((p) => p.id === input.project_id) : undefined;
  if (input.project_id && !project) throw new AppError("Project not found.");
  if (template.subject === "project" && !project) throw new AppError("Choose a project for this report.");
  const own = project && (template.subject === "project" || !input.subject.trim());
  if (!own && !input.subject.trim()) throw new AppError("Enter a domain for this report.");
  const subject = own ? project.domain : rootDomain(input.subject);
  const competitors = template.competitors ? [...new Set(input.competitors.filter(Boolean).map(rootDomain))].filter((c) => c !== subject) : [];
  if (template.competitors && !competitors.length) throw new AppError("Add at least one competitor to compare with.");
  if (competitors.length > 4) throw new AppError("Compare with at most 4 competitors.");
  const b = input.branding;
  const accent: AccentId = ACCENTS.some((a) => a.id === b.accent) ? b.accent : "indigo";
  return {
    template: input.template,
    title: title.slice(0, 140),
    subject,
    db: own ? project.country : input.db,
    project_id: project?.id ?? null,
    options: template.competitors ? { competitors } : {},
    sections,
    branding: { company: b.company.trim().slice(0, 80), preparedFor: b.preparedFor.trim().slice(0, 80), accent, intro: b.intro.trim().slice(0, 1500) },
  };
}

export const listReports = (d: ReportsData, projects: Project[]): ReportRecord[] => [...d.saved].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map((r) => ({ ...r, project_name: projects.find((p) => p.id === r.project_id)?.name ?? null }));
export const findReport = (d: ReportsData, projects: Project[], id: string | undefined) => listReports(d, projects).find((r) => r.id === id) ?? null;

export function addReport(d: ReportsData, projects: Project[], id: string, input: ReportInput): ReportsData {
  if (d.saved.length >= 200) throw new AppError("You can keep up to 200 reports. Delete some to create more.");
  const stamp = new Date().toISOString();
  return { saved: [{ id, ...cleanReport(input, projects), created_at: stamp, updated_at: stamp }, ...d.saved] };
}
function need(d: ReportsData, id: string) {
  const r = d.saved.find((x) => x.id === id);
  if (!r) throw new AppError("Report not found.");
  return r;
}
export function changeReport(d: ReportsData, projects: Project[], id: string, input: ReportInput): ReportsData {
  const next = { ...need(d, id), ...cleanReport(input, projects), updated_at: new Date().toISOString() };
  return { saved: d.saved.map((r) => (r.id === id ? next : r)) };
}
export function copyReport(d: ReportsData, id: string, copy: string): ReportsData {
  const r = need(d, id);
  const stamp = new Date().toISOString();
  return { saved: [{ ...r, id: copy, title: `${r.title} (copy)`.slice(0, 140), created_at: stamp, updated_at: stamp }, ...d.saved] };
}
export function removeReport(d: ReportsData, id: string): ReportsData {
  need(d, id);
  return { saved: d.saved.filter((r) => r.id !== id) };
}
