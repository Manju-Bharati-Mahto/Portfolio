import { hash, domainKeywords, keywordMetrics } from "./nerveseo-engine.ts";
import { AppError, database, normalizeKeywords, rootDomain } from "./nerveseo-format.ts";
import { daysAgo, type Project } from "./nerveseo-projects.ts";
import type { ToolSummary } from "./nerveseo-projects-summary-types.ts";
import type { SeoData } from "./nerveseo-data.ts";
import { rankRows } from "./nerveseo-position-tracking-collect.ts";
import { addDays, aggregateDay, daysBetween, today } from "./nerveseo-position-tracking-metrics.ts";
import { BACKFILL_DAYS, CHECK_JOB, MAX_COMPETITORS, MAX_KEYWORDS, type AlertRule, type Campaign, type DeviceMode, type KeywordEntry, type Tag, type TrackedKeyword } from "./nerveseo-position-tracking-types.ts";

export interface StoredKeyword {
  id: string;
  keyword: string;
  tags: string[];
  createdAt: string;
  pending: boolean;
}
export interface StoredTag {
  id: string;
  name: string;
  createdAt: string;
}
export type StoredRule = Omit<AlertRule, "projectName" | "projectDomain" | "tagName">;

/** Everything the position-tracking pages remember. The rankings themselves are worked out from this. */
export interface PositionTrackingData {
  campaigns: Record<string, Campaign>;
  keywords: Record<string, StoredKeyword[]>;
  tags: Record<string, StoredTag[]>;
  rules: StoredRule[];
}

const TAGS: [string, RegExp][] = [
  ["Admissions", /admission|apply|application|entrance|exam|eligib/],
  ["Brand", /riverside/],
  ["Engineering", /b ?tech|engineering|computer|mechanical|civil/],
  ["Fees and funding", /fee|scholarship|loan|cost/],
  ["MBA", /mba|bba|management/],
];

function seedKeywords(project: Project, count: number): StoredKeyword[] {
  // Leave out shop words that no university would track
  const list = domainKeywords(project.domain, project.country).filter((k) => !/\b(used|deals|buy|cheap|custom|professional|examples)\b/.test(k.keyword));
  // Mostly keywords that do well, and some from further down, so every band has something in it
  const top = list.slice(0, Math.round(count * 0.75));
  const rest = list.slice(top.length).filter((_, i) => i % 6 === 0);
  const own = project.brand_terms.map((keyword) => ({ keyword }));
  const words = [...new Set([...own, ...top, ...rest].map((k) => k.keyword))].slice(0, count);
  return words.map((keyword, i) => ({ id: `${project.id}-k${i + 1}`, keyword, tags: project.id === "riverside" ? TAGS.flatMap(([, rule], n) => (rule.test(keyword) ? [`riverside-t${n + 1}`] : [])) : [], createdAt: daysAgo(89), pending: false }));
}

const seedCampaign = (p: Project, days: number, device: DeviceMode): Campaign => ({
  projectId: p.id, engine: "google", db: p.country, location: p.location, device, competitors: p.competitors.slice(0, 5), source: "dataforseo",
  createdAt: daysAgo(days - 1), updatedAt: daysAgo(days - 1), lastCheckAt: daysAgo(0, 6), firstDay: addDays(today(), -(days - 1)), lastDay: today(), checks: 0,
});

export function seedPositionTracking(projects: Project[]): PositionTrackingData {
  const [riverside, online] = ["riverside", "online"].map((id) => projects.find((p) => p.id === id)!);
  const rule = (id: string, name: string, kind: StoredRule["kind"], threshold: number, severity: StoredRule["severity"], more: Partial<StoredRule> = {}): StoredRule => ({
    id, projectId: "riverside", name, kind, threshold, device: null, tagId: null, competitor: null, severity, enabled: true, lastTriggeredAt: daysAgo(0, 6), triggerCount: 4, createdAt: daysAgo(80), ...more,
  });
  return {
    campaigns: { riverside: seedCampaign(riverside, 90, "both"), online: seedCampaign(online, 45, "mobile") },
    keywords: { riverside: seedKeywords(riverside, 48), online: seedKeywords(online, 22) },
    tags: { riverside: TAGS.map(([name], i) => ({ id: `riverside-t${i + 1}`, name, createdAt: daysAgo(88) })), online: [] },
    rules: [
      rule("r1", "Left the top 10", "leave_top", 10, "critical", { triggerCount: 11 }),
      rule("r2", "New in the top 3", "enter_top", 3, "success", { triggerCount: 7 }),
      rule("r3", "Big drops on mobile", "drop", 5, "warning", { device: "mobile", lastTriggeredAt: daysAgo(2, 6), triggerCount: 16 }),
      rule("r4", "Hillview overtakes us", "overtaken", 0, "critical", { competitor: riverside.competitors[0], lastTriggeredAt: daysAgo(3, 6) }),
      rule("r5", "Visibility moves by 10%", "visibility_change", 10, "info", { enabled: false, lastTriggeredAt: null, triggerCount: 0 }),
    ],
  };
}

/* ── Questions ── */

export const getCampaign = (d: PositionTrackingData, projectId: string): Campaign | null => d.campaigns[projectId] ?? null;

export function listKeywords(d: PositionTrackingData, projectId: string): TrackedKeyword[] {
  const db = d.campaigns[projectId]?.db ?? "IN";
  const names = new Map((d.tags[projectId] ?? []).map((t) => [t.id, t.name]));
  return (d.keywords[projectId] ?? []).map((k) => {
    const m = k.pending ? null : keywordMetrics(k.keyword, db);
    const tags = k.tags.flatMap((id) => (names.has(id) ? [{ id, name: names.get(id)! }] : [])).sort((a, b) => a.name.localeCompare(b.name));
    return { id: k.id, keyword: k.keyword, volume: m?.volume ?? null, cpc: m?.cpc ?? null, kd: m?.kd ?? null, intents: m?.intents ?? [], tags, createdAt: k.createdAt, pending: k.pending };
  });
}

export const listTags = (d: PositionTrackingData, projectId: string): Tag[] =>
  (d.tags[projectId] ?? []).map((t) => ({ ...t, keywords: (d.keywords[projectId] ?? []).filter((k) => k.tags.includes(t.id)).length })).sort((a, b) => a.name.localeCompare(b.name));

/** Campaign status per project, for the project picker. */
export const campaignStatus = (d: PositionTrackingData) => new Map(Object.entries(d.campaigns).map(([id, c]) => [id, { keywords: d.keywords[id]?.length ?? 0, lastCheckAt: c.lastCheckAt }]));

/** Words the domain ranks for already: what the setup wizard and the add dialog offer. */
export const keywordSuggestions = (domain: string, db: string) =>
  domainKeywords(domain, database(db).code).slice(0, 150).map((k) => ({ keyword: k.keyword, position: k.position, volume: k.metrics.volume, kd: k.metrics.kd }));

/* ── Rules for what people type ── */

export function cleanTagName(name: string) {
  const t = name.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (!t) throw new AppError("Tag name is required.");
  if (t.length > 40) throw new AppError("Tag names can be at most 40 characters.");
  return t;
}

export function cleanCompetitors(list: string[], ownDomain: string) {
  const out: string[] = [];
  for (const raw of list.map((s) => s.trim()).filter(Boolean)) {
    let d: string;
    try {
      d = rootDomain(raw);
    } catch {
      throw new AppError(`“${raw}” is not a valid competitor domain.`);
    }
    if (d === ownDomain || out.includes(d)) continue;
    out.push(d);
  }
  if (out.length > MAX_COMPETITORS) throw new AppError(`Track at most ${MAX_COMPETITORS} competitors.`);
  return out;
}

/** Tidies the keywords and joins the tags of duplicates. */
export function cleanEntries(entries: KeywordEntry[]) {
  const keywords = normalizeKeywords(entries.map((e) => e.keyword), MAX_KEYWORDS);
  const tags = new Map<string, Set<string>>();
  for (const e of entries) {
    const k = normalizeKeywords([e.keyword])[0];
    if (!k) continue;
    const set = tags.get(k) ?? new Set<string>();
    for (const t of e.tags ?? []) if (t.trim()) set.add(cleanTagName(t));
    tags.set(k, set);
  }
  return keywords.map((k) => ({ keyword: k, tags: [...(tags.get(k) ?? [])] }));
}

/* ── Changes. Each returns new data. ── */

const list = <T>(all: Record<string, T[]>, id: string) => all[id] ?? [];

function withTags(d: PositionTrackingData, projectId: string, names: string[]): PositionTrackingData {
  const have = list(d.tags, projectId);
  const stamp = new Date().toISOString();
  const fresh = [...new Set(names)].filter((n) => !have.some((t) => t.name === n)).map((name) => ({ id: tagId(projectId, name), name, createdAt: stamp }));
  if (have.length + fresh.length > 100) throw new AppError("A campaign can have at most 100 tags.");
  return { ...d, tags: { ...d.tags, [projectId]: [...have, ...fresh] } };
}
const tagId = (projectId: string, name: string) => `${projectId}-t-${hash(name).toString(36)}`;

/** Adds keywords that are not tracked yet. Tags also go to the ones that are. */
export function addKeywords(d: PositionTrackingData, projectId: string, entries: KeywordEntry[]): { data: PositionTrackingData; added: number } {
  const clean = cleanEntries(entries);
  if (!clean.length) throw new AppError("Enter at least one keyword.");
  const data = withTags(d, projectId, clean.flatMap((e) => e.tags));
  const idOf = new Map(list(data.tags, projectId).map((t) => [t.name, t.id]));
  const have = list(data.keywords, projectId);
  const known = new Set(have.map((k) => k.keyword));
  const fresh = clean.filter((e) => !known.has(e.keyword));
  if (have.length + fresh.length > MAX_KEYWORDS) throw new AppError(`A campaign can track up to ${MAX_KEYWORDS} keywords (${have.length} tracked, ${fresh.length} new).`);
  const extra = new Map(clean.map((e) => [e.keyword, e.tags.map((t) => idOf.get(t)!)]));
  const stamp = new Date().toISOString();
  const keywords = [
    ...have.map((k) => (extra.get(k.keyword)?.length ? { ...k, tags: [...new Set([...k.tags, ...extra.get(k.keyword)!])] } : k)),
    ...fresh.map((e) => ({ id: `${projectId}-k-${hash(e.keyword).toString(36)}`, keyword: e.keyword, tags: extra.get(e.keyword) ?? [], createdAt: stamp, pending: true })),
  ];
  return { data: { ...data, keywords: { ...data.keywords, [projectId]: keywords } }, added: fresh.length };
}
export const removeKeywords = (d: PositionTrackingData, projectId: string, ids: string[]): PositionTrackingData => ({ ...d, keywords: { ...d.keywords, [projectId]: list(d.keywords, projectId).filter((k) => !ids.includes(k.id)) } });

export function createCampaign(d: PositionTrackingData, project: Pick<Project, "id" | "domain">, input: { db: string; location: string; device: DeviceMode; competitors: string[]; keywords: KeywordEntry[] }): PositionTrackingData {
  if (d.campaigns[project.id]) throw new AppError("Position Tracking is already set up for this project.");
  const competitors = cleanCompetitors(input.competitors, project.domain);
  if (!cleanEntries(input.keywords).length) throw new AppError("Add at least one keyword to track.");
  const stamp = new Date().toISOString();
  const campaign: Campaign = { projectId: project.id, engine: "google", db: database(input.db).code, location: input.location.trim().slice(0, 120), device: input.device, competitors, source: "dataforseo", createdAt: stamp, updatedAt: stamp, lastCheckAt: null, firstDay: null, lastDay: null, checks: 0 };
  return addKeywords({ ...d, campaigns: { ...d.campaigns, [project.id]: campaign } }, project.id, input.keywords).data;
}

/** Another market is another data set, so its history starts again. Other changes keep the history. */
export function changeCampaign(d: PositionTrackingData, project: Pick<Project, "id" | "domain">, input: { db: string; location: string; device: DeviceMode; competitors: string[] }): { data: PositionTrackingData; reset: boolean; check: boolean } {
  const c = d.campaigns[project.id];
  if (!c) throw new AppError("Set up Position Tracking for this project first.");
  const db = database(input.db).code;
  const location = input.location.trim().slice(0, 120);
  const competitors = cleanCompetitors(input.competitors, project.domain);
  const reset = db !== c.db || location !== c.location;
  const changed = reset || input.device !== c.device || competitors.join("|") !== c.competitors.join("|");
  if (!changed) return { data: d, reset: false, check: false };
  const next: Campaign = { ...c, db, location, device: input.device, competitors, updatedAt: new Date().toISOString(), ...(reset ? { firstDay: null, lastDay: null, lastCheckAt: null, checks: 0 } : {}) };
  return { data: { ...d, campaigns: { ...d.campaigns, [project.id]: next } }, reset, check: true };
}

export function deleteCampaign(d: PositionTrackingData, projectId: string): PositionTrackingData {
  const without = <T>(all: Record<string, T>) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== projectId));
  return { campaigns: without(d.campaigns), keywords: without(d.keywords), tags: without(d.tags), rules: d.rules.filter((r) => r.projectId !== projectId) };
}

/** Writes the result of a check: a new campaign gets a month of history to look at. */
export function finishCheck(d: PositionTrackingData, projectId: string): PositionTrackingData {
  const c = d.campaigns[projectId];
  if (!c) return d;
  const day = today();
  const next: Campaign = { ...c, lastCheckAt: new Date().toISOString(), firstDay: c.firstDay ?? addDays(day, -(BACKFILL_DAYS - 1)), lastDay: day, checks: c.lastDay === day ? c.checks + 1 : 0 };
  return { ...d, campaigns: { ...d.campaigns, [projectId]: next }, keywords: { ...d.keywords, [projectId]: list(d.keywords, projectId).map((k) => (k.pending ? { ...k, pending: false } : k)) } };
}

export function createTag(d: PositionTrackingData, projectId: string, name: string): { data: PositionTrackingData; id: string } {
  const clean = cleanTagName(name);
  if (list(d.tags, projectId).some((t) => t.name === clean)) throw new AppError(`A tag named “${clean}” already exists.`);
  return { data: withTags(d, projectId, [clean]), id: tagId(projectId, clean) };
}
export function renameTag(d: PositionTrackingData, projectId: string, id: string, name: string): PositionTrackingData {
  const clean = cleanTagName(name);
  const tags = list(d.tags, projectId);
  if (tags.some((t) => t.name === clean && t.id !== id)) throw new AppError(`A tag named “${clean}” already exists.`);
  if (!tags.some((t) => t.id === id)) throw new AppError("Tag not found.");
  return { ...d, tags: { ...d.tags, [projectId]: tags.map((t) => (t.id === id ? { ...t, name: clean } : t)) } };
}
export const deleteTag = (d: PositionTrackingData, projectId: string, id: string): PositionTrackingData => ({
  ...d,
  tags: { ...d.tags, [projectId]: list(d.tags, projectId).filter((t) => t.id !== id) },
  keywords: { ...d.keywords, [projectId]: list(d.keywords, projectId).map((k) => (k.tags.includes(id) ? { ...k, tags: k.tags.filter((t) => t !== id) } : k)) },
  rules: d.rules.map((r) => (r.tagId === id ? { ...r, tagId: null } : r)),
});
/** Puts a tag on keywords, or takes it off. A name that is not there yet becomes a new tag. */
export function tagKeywords(d: PositionTrackingData, projectId: string, ids: string[], tag: { id?: string; name?: string }, mode: "add" | "remove"): { data: PositionTrackingData; id: string } {
  if (!ids.length) throw new AppError("Select at least one keyword.");
  const name = tag.id ? "" : cleanTagName(tag.name ?? "");
  const data = tag.id ? d : withTags(d, projectId, [name]);
  const id = tag.id ?? list(data.tags, projectId).find((t) => t.name === name)!.id;
  if (!list(data.tags, projectId).some((t) => t.id === id)) throw new AppError("Tag not found.");
  const keywords = list(data.keywords, projectId).map((k) => (ids.includes(k.id) ? { ...k, tags: mode === "add" ? [...new Set([...k.tags, id])] : k.tags.filter((t) => t !== id) } : k));
  return { data: { ...data, keywords: { ...data.keywords, [projectId]: keywords } }, id };
}

/* ── The widget on the dashboard ── */

export const positionTrackingSummaries = (project: Project, d: SeoData): ToolSummary[] => {
  const base = { tool: "position-tracking", label: "Position Tracking", href: `/position-tracking?project=${project.id}` };
  const campaign = getCampaign(d.positionTracking, project.id);
  if (!campaign) return [{ ...base, state: "empty", cta: "Set up", note: "Track daily Google rankings for your keywords and competitors." }];
  const keywords = listKeywords(d.positionTracking, project.id);
  if (!campaign.lastDay || !keywords.some((k) => !k.pending)) {
    const busy = d.jobs.some((j) => j.project_id === project.id && j.kind === CHECK_JOB && (j.status === "queued" || j.status === "running"));
    return [{ ...base, state: busy ? "running" : "empty", cta: busy ? undefined : "Run first check", note: busy ? "Collecting rankings…" : "No rankings collected yet." }];
  }
  const device = campaign.device === "mobile" ? "mobile" : "desktop";
  const from = addDays(campaign.lastDay, -29);
  const days = daysBetween(campaign.firstDay && campaign.firstDay > from ? campaign.firstDay : from, campaign.lastDay);
  const volumes = new Map(keywords.map((k) => [k.id, k.volume]));
  const rows = rankRows(campaign, project.domain, keywords, days, device);
  const series = days.map((day) => aggregateDay(day, rows.filter((r) => r.day === day), [project.domain], volumes)[0]);
  const last = series[series.length - 1];
  const weekAgo = series[Math.max(0, series.length - 8)];
  return [
    {
      ...base,
      state: "ready",
      headline: { label: "Visibility", value: `${last.visibility.toFixed(2)}%`, delta: series.length > 1 ? Math.round((last.visibility - weekAgo.visibility) * 100) / 100 : null, deltaUnit: "points", upIsGood: true },
      stats: [
        { label: "Keywords", value: keywords.length.toLocaleString("en-US") },
        { label: "Top 3", value: String(last.top3) },
        { label: "Top 10", value: String(last.top10) },
      ],
      spark: series.map((x) => Math.round(x.visibility * 100) / 100),
      updatedAt: campaign.lastCheckAt ?? undefined,
      note: "DataForSEO",
    },
  ];
};
