import { AppError, database, matchesDomain, normalizeKeywords, safeUrl } from "./nerveseo-format.ts";
import { brandPhrase, unit } from "./nerveseo-engine.ts";
import type { Project } from "./nerveseo-projects.ts";
import { isEmail } from "./nerveseo-backlinks-audit.ts";
import { looseRootDomain } from "./nerveseo-backlinks-normalize.ts";
import { computeProspects } from "./nerveseo-backlinks-prospects.ts";
import { DEFAULT_TEMPLATE, type LbLinkRow, type LbProspect, type LbSettings, type OutreachStatus, type PipelineRow } from "./nerveseo-backlinks-types.ts";

export const VERIFY_JOB = "backlinks.verify";
export const MAX_KEYWORDS = 10;
export const MAX_COMPETITORS = 10;

/** `fails`: the number of the check at which this invented page no longer has the link. */
export type MonitoredLink = LbLinkRow & { fails?: number };
export interface LinkBuildingState {
  settings: LbSettings | null;
  pipeline: PipelineRow[];
  links: MonitoredLink[];
}
export const emptyLinkBuilding = (): LinkBuildingState => ({ settings: null, pipeline: [], links: [] });
const stamp = () => new Date().toISOString();

/* ── Setup and template ── */

export function saveSetup(s: LinkBuildingState, project: Pick<Project, "domain" | "country">, input: { keywords: string[]; competitors: string[] }): LinkBuildingState {
  const keywords = normalizeKeywords(input.keywords, 1000);
  if (!keywords.length) throw new AppError("Add at least one target keyword.");
  if (keywords.length > MAX_KEYWORDS) throw new AppError(`Add at most ${MAX_KEYWORDS} target keywords.`);
  const competitors: string[] = [];
  for (const raw of input.competitors.map((c) => c.trim()).filter(Boolean)) {
    const d = looseRootDomain(raw);
    if (!d) throw new AppError(`“${raw}” is not a valid competitor domain.`);
    if (d !== project.domain && !competitors.includes(d)) competitors.push(d);
  }
  if (competitors.length > MAX_COMPETITORS) throw new AppError(`Choose at most ${MAX_COMPETITORS} competitors.`);
  const old = s.settings ?? { senderName: "", templateSubject: DEFAULT_TEMPLATE.subject, templateBody: DEFAULT_TEMPLATE.body };
  const settings: LbSettings = { ...old, keywords, competitors, updatedAt: stamp(), prospectCount: null };
  return { ...s, settings: { ...settings, prospectCount: findProspects(project, settings).length } };
}

export function saveTemplate(s: LinkBuildingState, input: { subject: string; body: string; senderName: string }): LinkBuildingState {
  if (!s.settings) throw new AppError("Set up the Link Building Tool first.");
  const [subject, body] = [input.subject.trim(), input.body.trim()];
  if (!subject || subject.length > 200) throw new AppError("The subject must be 1–200 characters.");
  if (!body || body.length > 5000) throw new AppError("The email body must be 1–5,000 characters.");
  if (input.senderName.length > 100) throw new AppError("Your name can be at most 100 characters.");
  return { ...s, settings: { ...s.settings, templateSubject: subject, templateBody: body, senderName: input.senderName.trim(), updatedAt: stamp() } };
}

/* ── Prospects and pipeline ── */

export const findProspects = (project: Pick<Project, "domain" | "country">, settings: Pick<LbSettings, "keywords" | "competitors">): LbProspect[] => computeProspects(project.domain, database(project.country).code, settings.keywords, settings.competitors);

/** Takes prospects into the pipeline, rejects them, or (null) puts them back among the prospects. */
export function setProspectState(s: LinkBuildingState, project: Pick<Project, "domain" | "country">, domains: string[], state: PipelineRow["state"] | null): { next: LinkBuildingState; count: number } {
  const clean = [...new Set(domains.map((d) => d.trim().toLowerCase()).filter((d) => /^[a-z0-9.-]{3,253}$/.test(d)))].slice(0, 500);
  if (!clean.length) throw new AppError("Select at least one prospect.");
  const rest = s.pipeline.filter((p) => !clean.includes(p.domain));
  if (!state) return { next: { ...s, pipeline: rest }, count: clean.length };
  const info = new Map((s.settings ? findProspects(project, s.settings) : []).map((p) => [p.domain, p]));
  const rows = clean.map((domain): PipelineRow => {
    const old = s.pipeline.find((p) => p.domain === domain);
    if (old) return { ...old, state, status: state === "in_progress" && old.state === "rejected" ? "to_contact" : old.status, updatedAt: stamp() };
    const p = info.get(domain);
    return { domain, state, status: "to_contact", rating: p?.rating ?? null, reason: p?.reason ?? "", authorityScore: p?.authorityScore ?? null, contactName: "", contactEmail: "", notes: "", createdAt: stamp(), updatedAt: stamp() };
  });
  return { next: { ...s, pipeline: [...rows, ...rest] }, count: clean.length };
}

export type PipelinePatch = { status?: OutreachStatus; contactName?: string; contactEmail?: string; notes?: string };
export function updatePipelineRow(s: LinkBuildingState, domain: string, patch: PipelinePatch): LinkBuildingState {
  const email = patch.contactEmail?.trim();
  if (email && !isEmail(email)) throw new AppError("Enter a valid contact email address.");
  if (patch.contactName && patch.contactName.length > 120) throw new AppError("The contact name can be at most 120 characters.");
  if (patch.notes && patch.notes.length > 4000) throw new AppError("Notes can be at most 4,000 characters.");
  if (!s.pipeline.some((p) => p.domain === domain && p.state === "in_progress")) throw new AppError("That prospect is not in progress.");
  return {
    ...s,
    pipeline: s.pipeline.map((p) => (p.domain !== domain ? p : { ...p, status: patch.status ?? p.status, contactName: patch.contactName?.trim() ?? p.contactName, contactEmail: email ?? p.contactEmail, notes: patch.notes ?? p.notes, updatedAt: stamp() })),
  };
}

/* ── Monitored links ── */

export function addLink(s: LinkBuildingState, project: Pick<Project, "domain">, id: string, input: { sourceUrl: string; prospectDomain?: string | null }): LinkBuildingState {
  let url: string;
  try {
    const raw = input.sourceUrl.trim();
    url = safeUrl(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const host = new URL(url).hostname;
    if (!host.includes(".") || /^[\d.]+$/.test(host) || host.startsWith("[")) throw new Error("bad host");
  } catch {
    throw new AppError("Enter the full URL of the page that links to you, e.g. https://example.com/article.");
  }
  if (matchesDomain(url, project.domain)) throw new AppError(`That page is on ${project.domain} itself. Enter the external page that links to your site.`);
  if (s.links.length >= 500) throw new AppError("You can monitor up to 500 links per project.");
  if (s.links.some((l) => l.sourceUrl === url)) throw new AppError("This link is already monitored.");
  const prospectDomain = input.prospectDomain?.trim().toLowerCase() || null;
  const link: MonitoredLink = { id, prospectDomain, sourceUrl: url, status: "pending", reason: "", anchor: null, rel: [], targetUrl: null, httpStatus: null, checks: 0, lastCheckedAt: null, firstActiveAt: null, lostAt: null, createdAt: stamp() };
  return { ...s, links: [link, ...s.links], pipeline: s.pipeline.map((p) => (p.domain === prospectDomain ? { ...p, status: "acquired", updatedAt: stamp() } : p)) };
}

type Answer = Pick<LbLinkRow, "status" | "reason" | "anchor" | "rel" | "targetUrl" | "httpStatus">;
const nothing = { anchor: null, rel: [], targetUrl: null };

/** What the invented page says when it is checked. Its address decides, so the same page always answers the same. */
export function checkLink(link: MonitoredLink, domain: string): Answer {
  if (link.status === "lost") return { status: "lost", reason: link.reason, anchor: link.anchor, rel: link.rel, targetUrl: link.targetUrl, httpStatus: link.httpStatus };
  if (link.fails && link.checks + 1 >= link.fails) return { ...nothing, status: "lost", reason: `No link to ${domain} found on the page.`, httpStatus: 200 };
  const path = new URL(link.sourceUrl).pathname.toLowerCase();
  if (/404|not-found|deleted|removed/.test(path)) return { ...nothing, status: "lost", reason: "Page not found (HTTP 404).", httpStatus: 404 };
  if (/login|members|private/.test(path)) return { ...nothing, status: "unknown", reason: "Access denied (HTTP 403); the site may block crawlers.", httpStatus: 403 };
  if (link.status === "active") return { status: "active", reason: link.reason, anchor: link.anchor, rel: link.rel, targetUrl: link.targetUrl, httpStatus: 200 };
  const brand = brandPhrase(domain).replace(/\b[a-z]/g, (x) => x.toUpperCase());
  const nofollow = unit(`rel:${link.sourceUrl}`) < 0.2;
  return { status: "active", reason: `1 link to ${domain} found${nofollow ? " · nofollow" : ""}.`, anchor: unit(`anchor:${link.sourceUrl}`) < 0.3 ? domain : brand, rel: nofollow ? ["nofollow"] : [], targetUrl: `https://www.${domain}/`, httpStatus: 200 };
}

/** Checks one link and writes the answer down. */
export function recordCheck(s: LinkBuildingState, id: string, domain: string, at = stamp()): LinkBuildingState {
  return {
    ...s,
    links: s.links.map((l) => {
      if (l.id !== id) return l;
      const r = checkLink(l, domain);
      return { ...l, ...r, checks: l.checks + 1, lastCheckedAt: at, firstActiveAt: r.status === "active" ? (l.firstActiveAt ?? at) : l.firstActiveAt, lostAt: r.status === "lost" ? (l.lostAt ?? at) : r.status === "active" ? null : l.lostAt };
    }),
  };
}

export function removeLink(s: LinkBuildingState, id: string): LinkBuildingState {
  if (!s.links.some((l) => l.id === id)) throw new AppError("Link not found.");
  return { ...s, links: s.links.filter((l) => l.id !== id) };
}

/** Counts for the pipeline, the link list and the project card. */
export function linkBuildingCounts(s: LinkBuildingState) {
  const inProgress = s.pipeline.filter((p) => p.state === "in_progress");
  const by = (status: OutreachStatus) => inProgress.filter((p) => p.status === status).length;
  const links = (status: LbLinkRow["status"]) => s.links.filter((l) => l.status === status).length;
  return {
    inProgress: inProgress.length,
    byStatus: { to_contact: by("to_contact"), sent: by("sent"), replied: by("replied"), acquired: by("acquired"), rejected: by("rejected") } satisfies Record<OutreachStatus, number>,
    links: { active: links("active"), lost: links("lost"), unknown: links("unknown") },
    lastCheck: s.links.reduce<string | null>((m, l) => (l.lastCheckedAt && (!m || l.lastCheckedAt > m) ? l.lastCheckedAt : m), null),
  };
}
