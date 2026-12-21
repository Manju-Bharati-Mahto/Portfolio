import { AppError, database } from "./nerveseo-format.ts";
import { memo, referringDomains, unit } from "./nerveseo-engine.ts";
import type { Project } from "./nerveseo-projects.ts";
import { overallScore, scoreProfile, toxicClass, type ScoredDomain } from "./nerveseo-backlinks-audit-score.ts";
import { TOXIC_MIN, type AuditDomainRow, type AuditList, type AuditRunRow, type RemoveStatus } from "./nerveseo-backlinks-types.ts";

export const AUDIT_JOB = "backlinks.audit";

export interface AuditSettings { brandTerms: string[]; country: string; weekly: boolean }
export interface AuditListEntry { list: AuditList; contact: string; status: RemoveStatus; note: string; updatedAt: string }
/** What one audit looked at. Its numbers are worked out from this, so the store stays small. */
export interface AuditRun {
  id: string;
  trigger: "setup" | "manual" | "scheduled";
  createdAt: string;
  brandTerms: string[];
  country: string;
  /** Whitelisted and disavowed domains at that time. They did not count as toxic. */
  skip: string[];
  /** Domains whose links were taken down before this audit */
  gone: string[];
}
export interface AuditState {
  settings: AuditSettings | null;
  /** Oldest first */
  runs: AuditRun[];
  lists: Record<string, AuditListEntry>;
}
export const emptyAudit = (): AuditState => ({ settings: null, runs: [], lists: {} });

/* ── What an audit finds ── */

/** The audit in which each spam domain turns up: most from the start, a few later, so the history has something to tell. */
const SPAM_ARRIVES = [0, 0, 0, 0, 0, 0, 0, 1, 2, 4, 5, 5, 5, 6, 8];
const arrivals = memo((domain: string) => {
  const rds = referringDomains(domain);
  const spam = rds.filter((r) => r.kind === "spam").sort((a, b) => unit(`w${domain}${a.domain}`) - unit(`w${domain}${b.domain}`));
  const at = new Map(spam.map((r, i) => [r.domain, SPAM_ARRIVES[i] ?? 0]));
  for (const r of rds) {
    const u = unit(`arrive:${domain}:${r.domain}`);
    if (!at.has(r.domain)) at.set(r.domain, u < 0.955 ? 0 : 1 + Math.floor(((u - 0.955) / 0.045) * 11));
  }
  return at;
}, 40);

const scored = memo((domain: string, brandTerms: string[], country: string) => scoreProfile(domain, { brandTerms, country }), 40);

/** The domains that audit number `index` found. */
function found(domain: string, run: AuditRun, index: number): ScoredDomain[] {
  const at = arrivals(domain);
  const gone = new Set(run.gone);
  return scored(domain, run.brandTerms, run.country).rows.filter((r) => (at.get(r.domain) ?? 0) <= index && !gone.has(r.domain));
}

const measure = memo((domain: string, run: AuditRun, index: number, previous: AuditRun | null): AuditRunRow => {
  const rows = found(domain, run, index);
  const before = previous && new Set(found(domain, previous, index - 1).filter((r) => r.toxicity >= TOXIC_MIN).map((r) => r.domain));
  const skip = new Set(run.skip);
  const counted = rows.filter((r) => !skip.has(r.domain));
  const toxic = counted.filter((r) => toxicClass(r.toxicity) === "toxic");
  const potentially = counted.filter((r) => toxicClass(r.toxicity) === "potentially").length;
  const { score, level } = overallScore(toxic.length, potentially, rows.length);
  return {
    id: run.id,
    trigger: run.trigger,
    analyzed: rows.length,
    backlinks: rows.reduce((s, r) => s + r.backlinks, 0),
    toxic: toxic.length,
    potentiallyToxic: potentially,
    nonToxic: rows.length - toxic.length - potentially,
    toxicScore: score,
    level,
    newToxic: before ? toxic.filter((r) => !before.has(r.domain)).length : 0,
    createdAt: run.createdAt,
  };
}, 200);

/** Every audit with its numbers, newest first. */
export const listAuditRuns = (project: Pick<Project, "domain">, a: AuditState): AuditRunRow[] => a.runs.map((r, i) => measure(project.domain, r, i, a.runs[i - 1] ?? null)).reverse();

/** Toxic domains of the last audit that the one before did not have. */
export function newToxicDomains(project: Pick<Project, "domain">, a: AuditState) {
  const last = a.runs.length - 1;
  if (last < 1) return [];
  const before = new Set(found(project.domain, a.runs[last - 1], last - 1).filter((r) => r.toxicity >= TOXIC_MIN).map((r) => r.domain));
  const skip = new Set(a.runs[last].skip);
  return found(project.domain, a.runs[last], last).filter((r) => r.toxicity >= TOXIC_MIN && !skip.has(r.domain) && !before.has(r.domain)).map((r) => r.domain);
}

const DAY = 86_400_000;
const unlisted = { list: null, contact: "", status: "not_sent" as const, note: "", listedAt: null };
const listed = (e: AuditListEntry | undefined) => (e ? { list: e.list, contact: e.contact, status: e.status, note: e.note, listedAt: e.updatedAt } : unlisted);

/** The referring domains of the latest audit with their place in the lists, most toxic first. */
export function listAuditDomains(project: Pick<Project, "domain">, a: AuditState): AuditDomainRow[] {
  const last = a.runs.length - 1;
  if (last < 0) return [];
  const at = arrivals(project.domain);
  return found(project.domain, a.runs[last], last)
    .map((r) => {
      const wave = at.get(r.domain) ?? 0;
      // A link that turned up in a later audit was placed in the days before it
      const firstSeen = wave ? new Date(Date.parse(a.runs[wave].createdAt) - (1 + Math.floor(unit(r.domain) * 5)) * DAY).toISOString().slice(0, 10) : r.first_seen;
      return {
        domain: r.domain,
        toxicity: r.toxicity,
        markers: r.markers,
        authorityScore: r.authority_score,
        backlinks: r.backlinks,
        country: r.country,
        ip: r.ip,
        category: r.category,
        follow: r.follow,
        firstSeen,
        lastSeen: wave && r.last_seen < firstSeen ? firstSeen : r.last_seen,
        sampleUrl: r.sample_url,
        sampleAnchor: r.sample_anchor,
        isNew: last > 0 && wave === last,
        ...listed(a.lists[r.domain]),
      };
    })
    .sort((x, y) => y.toxicity - x.toxicity || x.authorityScore - y.authorityScore);
}

/** Listed domains that the latest audit no longer found. They stay in the list until somebody restores them. */
export function listOrphanEntries(rows: AuditDomainRow[], a: AuditState): AuditDomainRow[] {
  const present = new Set(rows.map((r) => r.domain));
  return Object.entries(a.lists)
    .filter(([domain]) => !present.has(domain))
    .map(([domain, e]) => ({ domain, toxicity: 0, markers: ["Not in latest audit"], authorityScore: 0, backlinks: 0, country: "", ip: "", category: "", follow: false, firstSeen: "", lastSeen: "", sampleUrl: `https://${domain}/`, sampleAnchor: "", isNew: false, ...listed(e) }));
}

/** The score as it is now: whitelisted and disavowed domains no longer count as toxic. */
export function effectiveStats(rows: Pick<AuditDomainRow, "list" | "toxicity">[]) {
  const counted = rows.filter((r) => r.list !== "whitelist" && r.list !== "disavow");
  const toxic = counted.filter((r) => toxicClass(r.toxicity) === "toxic").length;
  const potentially = counted.filter((r) => toxicClass(r.toxicity) === "potentially").length;
  return { analyzed: rows.length, toxic, potentially, nonToxic: rows.length - toxic - potentially, ...overallScore(toxic, potentially, rows.length) };
}

/** Google's format: one "domain:" line per site, each with the reason above it. */
export function disavowText(domain: string, rows: Pick<AuditDomainRow, "domain" | "toxicity" | "markers">[], today = new Date().toISOString().slice(0, 10)) {
  const known = (r: (typeof rows)[number]) => !r.markers.includes("Not in latest audit");
  const sorted = [...rows].sort((a, b) => Number(known(b)) - Number(known(a)) || b.toxicity - a.toxicity || a.domain.localeCompare(b.domain));
  const lines = [
    `# Disavow file for ${domain}`,
    `# Generated by Nerve Signal Backlink Audit on ${today}`,
    `# ${rows.length} domain${rows.length === 1 ? "" : "s"}. Upload at https://search.google.com/search-console/disavow-links`,
    "",
    ...sorted.flatMap((r) => [`# Toxicity ${known(r) ? `${r.toxicity}${r.markers.length ? ` – ${r.markers.slice(0, 3).join(", ")}` : ""}` : "n/a"}`, `domain:${r.domain}`]),
  ];
  return `${lines.join("\n")}\n`;
}

/* ── Changes ── */

export function auditSettings(input: AuditSettings): AuditSettings {
  const brandTerms = [...new Set(input.brandTerms.map((t) => t.trim().replace(/\s+/g, " ")).filter(Boolean))];
  if (brandTerms.length > 20) throw new AppError("Add at most 20 brand terms.");
  if (brandTerms.some((t) => t.length > 80)) throw new AppError("Brand terms can be at most 80 characters.");
  return { brandTerms, country: database(input.country).code, weekly: input.weekly };
}

/** Adds an audit. Links whose owner said "removed" are gone from it. */
export function addRun(a: AuditState, project: Pick<Project, "brand_terms" | "country">, id: string, trigger: AuditRun["trigger"], createdAt = new Date().toISOString()): AuditState {
  const entries = Object.entries(a.lists);
  const removed = entries.filter(([, e]) => e.list === "remove" && e.status === "removed").map(([d]) => d);
  const run: AuditRun = {
    id,
    trigger,
    createdAt,
    brandTerms: a.settings?.brandTerms ?? project.brand_terms,
    country: a.settings?.country ?? project.country,
    skip: entries.filter(([, e]) => e.list !== "remove").map(([d]) => d),
    gone: [...new Set([...(a.runs.at(-1)?.gone ?? []), ...removed])],
  };
  return { ...a, runs: [...a.runs, run] };
}

export function setDomainsList(a: AuditState, domains: string[], list: AuditList | null, at = new Date().toISOString()): { next: AuditState; count: number } {
  const clean = [...new Set(domains.map((d) => d.trim().toLowerCase()).filter((d) => /^[a-z0-9.-]{3,253}$/.test(d)))].slice(0, 1000);
  if (!clean.length) throw new AppError("Select at least one domain.");
  const lists = { ...a.lists };
  for (const d of clean) {
    if (list) lists[d] = { ...(lists[d] ?? { contact: "", status: "not_sent", note: "" }), list, updatedAt: at };
    else delete lists[d];
  }
  return { next: { ...a, lists }, count: clean.length };
}

export const isEmail = (text: string) => text.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

export function updateRemoveEntry(a: AuditState, domain: string, patch: { contact?: string; status?: RemoveStatus; note?: string }, at = new Date().toISOString()): AuditState {
  const old = a.lists[domain];
  if (!old) throw new AppError("That domain is not in the removal list.");
  const contact = patch.contact?.trim();
  if (contact && !isEmail(contact)) throw new AppError("Enter a valid contact email address.");
  if (patch.note && patch.note.length > 2000) throw new AppError("Notes can be at most 2,000 characters.");
  return { ...a, lists: { ...a.lists, [domain]: { ...old, contact: contact ?? old.contact, status: patch.status ?? old.status, note: patch.note ?? old.note, updatedAt: at } } };
}
