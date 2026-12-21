import { AppError } from "./nerveseo-format.ts";
import type { Project } from "./nerveseo-projects.ts";
import type { AuditConfig } from "./nerveseo-site-audit-types.ts";
import { hostOf, normalizeUrl, registrable } from "./nerveseo-site-audit-url.ts";

export const CRAWL_KIND = "site-audit.crawl";
export const CWV_KIND = "site-audit.cwv";

/** What the settings form sends. Numbers can still be text, as they come from inputs. */
export type ConfigInput = { [K in keyof AuditConfig]?: K extends "limit" | "delayMs" ? number | string : AuditConfig[K] };

const pick = <T extends string>(v: unknown, all: readonly T[], otherwise: T): T => all.find((x) => x === v) ?? otherwise;
const masks = (v: string[] | undefined) => {
  const list = [...new Set((v ?? []).map((m) => m.trim()).filter(Boolean))];
  if (list.length > 30) throw new AppError("Use at most 30 URL masks.");
  if (list.some((m) => m.length > 200)) throw new AppError("Use at most 200 characters for a URL mask.");
  return list;
};
function checked(raw: ConfigInput): AuditConfig {
  const limit = Math.trunc(Number(raw.limit ?? 100));
  if (!(limit >= 10)) throw new AppError("Crawl at least 10 pages.");
  if (limit > 500) throw new AppError("The page limit is 500.");
  const delayMs = Math.trunc(Number(raw.delayMs ?? 1000));
  if (!(delayMs >= 250 && delayMs <= 10_000)) throw new AppError("Choose a crawl delay from 0.25 to 10 seconds.");
  return {
    startUrl: (raw.startUrl ?? "").trim().slice(0, 500),
    limit,
    source: pick(raw.source, ["website", "sitemap", "both"], "website"),
    device: pick(raw.device, ["desktop", "mobile"], "desktop"),
    subdomains: raw.subdomains ?? true,
    allow: masks(raw.allow),
    disallow: masks(raw.disallow),
    delayMs,
    checkExternal: raw.checkExternal ?? true,
    schedule: pick(raw.schedule, ["off", "daily", "weekly"], "off"),
  };
}

export function defaultConfig(project: Pick<Project, "domain" | "device">): AuditConfig {
  return {
    startUrl: `https://${project.domain}/`,
    limit: 100,
    source: "website",
    device: project.device ?? "desktop",
    subdomains: true,
    allow: [],
    disallow: [],
    delayMs: 1000,
    checkExternal: true,
    schedule: "off",
  };
}

export function getConfig(project: Project): AuditConfig {
  const saved = (project.settings?.siteAudit ?? {}) as Partial<AuditConfig>;
  try {
    const cfg = checked({ ...defaultConfig(project), ...saved });
    return { ...cfg, startUrl: cfg.startUrl || `https://${project.domain}/` };
  } catch {
    return defaultConfig(project);
  }
}

export function parseConfig(project: Project, raw: ConfigInput): AuditConfig {
  const cfg = checked(raw);
  let start = cfg.startUrl || `https://${project.domain}/`;
  if (!/^https?:\/\//i.test(start)) start = `https://${start}`;
  const url = normalizeUrl(start);
  if (!url) throw new AppError("Enter a valid start URL (http or https, standard port).");
  if (registrable(hostOf(url)) !== project.domain) throw new AppError(`The start URL must be on ${project.domain}.`);
  return { ...cfg, startUrl: url };
}
