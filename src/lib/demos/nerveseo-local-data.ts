import { AppError } from "./nerveseo-format.ts";
import { round } from "./nerveseo-engine.ts";
import { daysAgo, type Project } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import type { SeoData } from "./nerveseo-data.ts";
import type { ProjectGoogleLink } from "./nerveseo-google-data.ts";
import { localCompetitors } from "./nerveseo-local-competitors.ts";
import { locate } from "./nerveseo-local-geo.ts";
import { GRID_SIZES, simulateRow, suggestedKeywords, summarize, type GridSize, type KeywordResult, type ScanRow } from "./nerveseo-local-map-rank.ts";
import { brandName, titleCase } from "./nerveseo-local-names.ts";
import { checkProfile, DEFAULT_HOURS, type BusinessProfile } from "./nerveseo-local-profile-schema.ts";

export type ScanSettings = { keywords: string[]; grid: number; radiusKm: number };
export type MapScan = ScanRow & { results: KeywordResult[] };

/** Everything the local pages remember, per project. */
export interface LocalData {
  profiles: Record<string, BusinessProfile>;
  /** Newest first */
  scans: Record<string, MapScan[]>;
  /** What the weekly rescan looks for */
  rescan: Record<string, ScanSettings>;
  /** The sample Google account. Links go to `kept` while it is disconnected, so connecting brings them back. */
  google: { connected: boolean; kept: Record<string, ProjectGoogleLink>; refreshedAt?: string };
}

/* ── Business profiles ── */

const PROFILE: BusinessProfile = {
  name: "",
  street: "",
  city: "",
  region: "",
  postalCode: "",
  phone: "",
  website: "",
  primaryCategory: "",
  categories: [],
  hours: DEFAULT_HOURS,
  description: "",
  photos: 0,
  lat: null,
  lng: null,
};
export const seedProfiles = (): Record<string, BusinessProfile> => ({
  riverside: {
    ...PROFILE,
    name: "Riverside University",
    street: "12 Mill Lane, Riverside Campus",
    city: "Pune",
    region: "Maharashtra",
    postalCode: "000012",
    phone: "+00 555 010 0199",
    website: "https://www.riversideuniversity.demo/",
    primaryCategory: "University",
    categories: ["College", "Engineering college", "Business school"],
    description: "Riverside University teaches engineering, business, design and health sciences on one campus by the river. Visitors can book a campus tour on any working day.",
    photos: 48,
  },
  online: {
    ...PROFILE,
    name: "Riverside Online",
    street: "12 Mill Lane, Block C",
    city: "Pune",
    region: "Maharashtra",
    postalCode: "000012",
    phone: "+00 555 010 0142",
    website: "https://www.riversideonline.demo/",
    primaryCategory: "Coaching center",
    categories: ["School"],
    description: "Online courses and weekend classes from Riverside.",
    photos: 9,
  },
});

/** Pre-filled values for a project that has no profile yet. */
export function profileDefaults(project: Project): BusinessProfile {
  const [city, region] = (project.location || "").split(",").map((s) => s.trim());
  const term = project.brand_terms[0]?.trim();
  return { ...PROFILE, name: term ? titleCase(term) : brandName(project.domain), city: city || "", region: region || "", website: `https://www.${project.domain}/` };
}
export const getProfile = (d: SeoData, projectId: string): BusinessProfile | null => d.local.profiles[projectId] ?? null;
export const businessLocation = (profile: BusinessProfile, country: string) => locate({ lat: profile.lat, lng: profile.lng, city: profile.city, country });

const patch = (d: SeoData, local: Partial<LocalData>): SeoData => ({ ...d, local: { ...d.local, ...local } });
export function saveProfile(d: SeoData, projectId: string, profile: BusinessProfile): SeoData {
  const problem = Object.values(checkProfile(profile))[0];
  if (problem) throw new AppError(problem);
  return patch(d, { profiles: { ...d.local.profiles, [projectId]: profile } });
}

/* ── Grid scans ── */

export const listScans = (d: SeoData, projectId: string) => d.local.scans[projectId] ?? [];
const isOpen = (s: Pick<ScanRow, "status">) => s.status === "queued" || s.status === "running";
export const runningScan = (d: SeoData, projectId: string) => listScans(d, projectId).find(isOpen) ?? null;

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v != null);
  return known.length ? round(known.reduce((a, b) => a + b, 0) / known.length, 1) : null;
};
/** One scan in a few numbers: the average over its keywords. */
export const scanNumbers = (s: MapScan) => ({
  avgRank: average(s.results.map((r) => r.metrics.avgRank)),
  solv: average(s.results.map((r) => r.metrics.solv)),
  top3Pct: average(s.results.map((r) => r.metrics.top3Pct)),
});

/** The settings of a scan after a check, with tidy keywords. */
export function checkSettings(input: ScanSettings): ScanSettings & { grid: GridSize } {
  const keywords = [...new Set(input.keywords.map((k) => k.trim().toLowerCase().replace(/\s+/g, " ")).filter(Boolean))];
  if (!keywords.length) throw new AppError("Add at least one keyword.");
  if (keywords.length > 5) throw new AppError("A scan can track up to 5 keywords.");
  if (keywords.some((k) => k.length > 80)) throw new AppError("Keywords can be at most 80 characters.");
  const grid = GRID_SIZES.find((g) => g === input.grid);
  if (!grid) throw new AppError("Choose a 3×3, 5×5, 7×7 or 9×9 grid.");
  if (!(input.radiusKm >= 0.5 && input.radiusKm <= 25)) throw new AppError("Radius must be between 0.5 and 25 km.");
  return { keywords, grid, radiusKm: input.radiusKm };
}

/** A scan that has not looked at any grid point yet. */
export function newScan(d: SeoData, project: Project, profile: BusinessProfile, id: string, input: ScanSettings, at = new Date().toISOString()): MapScan {
  const s = checkSettings(input);
  const seq = Math.max(0, ...listScans(d, project.id).map((x) => x.seq)) + 1;
  return { id, project_id: project.id, keywords: s.keywords, grid_size: s.grid, radius_km: s.radiusKm, center: businessLocation(profile, project.country), seq, status: "queued", error: null, created_at: at, finished_at: null, results: [] };
}

/** Looks at every grid point for every keyword. The same scan always finds the same ranks. */
export function scanGrid(project: Pick<Project, "domain" | "competitors">, profile: BusinessProfile, scan: Pick<MapScan, "keywords" | "grid_size" | "radius_km" | "center" | "seq">): KeywordResult[] {
  const businesses = localCompetitors(project, profile);
  return scan.keywords.map((keyword) => {
    const cells = Array.from({ length: scan.grid_size }, (_, row) => simulateRow({ domain: project.domain, businesses, center: scan.center, keyword, grid: scan.grid_size, radiusKm: scan.radius_km, seq: scan.seq, row })).flat();
    const { metrics, competitors } = summarize(cells, businesses);
    return { keyword, cells: cells.map(({ row, col, lat, lng, rank, pack }) => ({ row, col, lat, lng, rank, pack })), metrics, competitors };
  });
}

/** Puts a scan in the list, or changes the one with the same id. */
export function putScan(d: SeoData, scan: MapScan): SeoData {
  const list = listScans(d, scan.project_id);
  const next = list.some((s) => s.id === scan.id) ? list.map((s) => (s.id === scan.id ? scan : s)) : [scan, ...list];
  return patch(d, { scans: { ...d.local.scans, [scan.project_id]: next } });
}
export const removeScan = (d: SeoData, projectId: string, scanId: string): SeoData => patch(d, { scans: { ...d.local.scans, [projectId]: listScans(d, projectId).filter((s) => s.id !== scanId || isOpen(s)) } });
export const setRescan = (d: SeoData, projectId: string, s: ScanSettings): SeoData => patch(d, { rescan: { ...d.local.rescan, [projectId]: s } });

/** What a scan without its own settings checks: the weekly settings, else the last scan's, else two suggestions. */
export function rescanSettings(d: SeoData, projectId: string, profile: BusinessProfile): ScanSettings {
  const last = listScans(d, projectId).find((s) => s.status === "done");
  return d.local.rescan[projectId] ?? (last ? { keywords: last.keywords, grid: last.grid_size, radiusKm: last.radius_km } : { keywords: suggestedKeywords(profile).slice(0, 2), grid: 5, radiusKm: 3 });
}

const KEYWORDS = ["university near me", "best university in pune", "engineering college near me"];
/** Days ago, grid and radius of the sample scans, oldest first. The last one is the job in Activity. */
const PAST: [number, GridSize, number][] = [[55, 5, 3], [41, 7, 5], [34, 7, 5], [27, 7, 5], [20, 7, 5], [13, 7, 5], [6, 7, 5]];

export function seedLocal(projects: Project[]): LocalData {
  const profiles = seedProfiles();
  const project = projects.find((p) => p.id === "riverside");
  const scans = !project
    ? []
    : PAST.map(([days, grid, radius], i): MapScan => {
        const at = daysAgo(days, 10);
        const base = { keywords: grid === 7 ? KEYWORDS : KEYWORDS.slice(0, 2), grid_size: grid, radius_km: radius, center: businessLocation(profiles.riverside, project.country), seq: i + 1 };
        return { id: `scan${i + 1}`, project_id: project.id, ...base, status: "done", error: null, created_at: at, finished_at: new Date(Date.parse(at) + 45_000).toISOString(), results: scanGrid(project, profiles.riverside, base) };
      }).reverse();
  return { profiles, scans: { riverside: scans }, rescan: {}, google: { connected: true, kept: {} } };
}

/* ── Google account of the workspace ── */

export function disconnectGoogle(d: SeoData): SeoData {
  return { ...patch(d, { google: { connected: false, kept: d.google } }), google: {} };
}
export function connectGoogle(d: SeoData): SeoData {
  return { ...patch(d, { google: { connected: true, kept: {} } }), google: { ...d.local.google.kept, ...d.google } };
}

/* ── For the project page, the project cards and reports ── */

/** The last finished scan and the one before it with the same grid and radius. Other scans cannot be compared. */
export function lastTwoScans(d: SeoData, projectId: string) {
  const done = listScans(d, projectId).filter((s) => s.status === "done");
  const latest = done[0] ?? null;
  const previous = (latest && done.find((s) => s.id !== latest.id && s.created_at < latest.created_at && s.grid_size === latest.grid_size && s.radius_km === latest.radius_km)) ?? null;
  return { latest, previous };
}

export interface GridScanNumbers {
  avgRank: number | null;
  /** Share of grid points where the business is in the top 3, in percent */
  top3Pct: number | null;
  /** Share of local voice, in percent */
  solv: number | null;
  previous: { avgRank: number | null; top3Pct: number | null; solv: number | null } | null;
  grid: number;
  radiusKm: number;
  finishedAt: string;
  keywords: { keyword: string; avgRank: number | null; top3Pct: number; solv: number }[];
}
/** The newest grid scan of a project, or null when there is none. Reports use this. */
export function latestGridScan(d: SeoData, projectId: string): GridScanNumbers | null {
  const { latest, previous } = lastTwoScans(d, projectId);
  if (!latest) return null;
  return {
    ...scanNumbers(latest),
    previous: previous && scanNumbers(previous),
    grid: latest.grid_size,
    radiusKm: latest.radius_km,
    finishedAt: latest.finished_at ?? latest.created_at,
    keywords: latest.results.map((r) => ({ keyword: r.keyword, avgRank: r.metrics.avgRank, top3Pct: r.metrics.top3Pct, solv: r.metrics.solv })),
  };
}

export function localSummaries(project: Project, d: SeoData): ToolSummary[] {
  const base = { tool: "local-map", label: "Map Rank Tracker", href: `/local/map-rank-tracker?project=${project.id}` };
  const now = latestGridScan(d, project.id);
  const running = !!runningScan(d, project.id);
  if (!now) return [running ? { ...base, state: "running" } : { ...base, state: "empty", cta: "Run a grid scan", note: "Local pack rankings on a geo-grid." }];
  const before = now.previous?.solv;
  return [
    {
      ...base,
      state: running ? "running" : "ready",
      headline: { label: "Share of local voice", value: `${now.solv ?? 0}%`, delta: before ? (((now.solv ?? 0) - before) / before) * 100 : null, upIsGood: true },
      stats: [
        { label: "Avg. rank", value: now.avgRank == null ? "20+" : String(now.avgRank) },
        { label: "Top-3 points", value: `${now.top3Pct ?? 0}%` },
        { label: "Grid", value: `${now.grid}×${now.grid}` },
      ],
      spark: listScans(d, project.id).filter((s) => s.status === "done").slice(0, 12).reverse().map((s) => scanNumbers(s).solv ?? 0),
      updatedAt: now.finishedAt,
      note: "Demo data",
    },
  ];
}
