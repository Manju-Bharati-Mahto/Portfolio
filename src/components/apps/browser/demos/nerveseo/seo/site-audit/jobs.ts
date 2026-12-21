import { uid } from "../../../session";
import { findProject, type SeoData } from "@/lib/demos/nerveseo-data";
import { CRAWL_KIND, CWV_KIND } from "@/lib/demos/nerveseo-site-audit-config";
import { frontier } from "@/lib/demos/nerveseo-site-audit-crawl";
import { dropCrawl, findRun, listCrawls, newCrawl, putCrawl } from "@/lib/demos/nerveseo-site-audit-data";
import type { LiveProgress } from "@/lib/demos/nerveseo-site-audit-types";
import type { JobHandlers } from "../job-types";
import { notify, now, type JobSpec } from "../store";

const AFTER = ["Checking HTTPS and canonical hosts", "Checking images and external links", "Measuring Core Web Vitals", "Analyzing pages"];

/** Crawls a project's site: the pages come in one by one, then the checks run. */
export function crawlSpec(projectId: string): JobSpec | null {
  const project = findProject(now(), projectId);
  if (!project) return null;
  const id = uid();
  const startedAt = new Date().toISOString();
  const plan = newCrawl(now().siteAudit, project, id, startedAt);
  const { nodes, base } = frontier(plan);
  // The last part of the bar is for the checks that follow the crawl
  const crawledAt = (done: number) => Math.min(nodes.length, Math.round(done / 0.7));
  const phase = (done: number) => (done === 0 ? "Reading robots.txt" : done < nodes.length * 0.7 ? "Crawling" : AFTER[Math.min(AFTER.length - 1, Math.floor(((done / nodes.length - 0.7) / 0.3) * AFTER.length))]);
  const live = (done: number): LiveProgress => {
    const n = crawledAt(done);
    const seen = nodes.slice(0, n);
    const status = (x: (typeof nodes)[number]) => (!x.answer ? 200 : "status" in x.answer ? x.answer.status : null);
    return {
      phase: phase(done), crawled: n, discovered: Math.min(nodes.length, n + 12 + Math.round(n * 0.6)), queued: Math.max(0, Math.min(nodes.length - n, 12 + Math.round(n * 0.6))), limit: plan.config.limit,
      broken: seen.filter((x) => (status(x) ?? 0) >= 400).length, redirects: seen.filter((x) => [301, 302].includes(status(x) ?? 0)).length,
      recent: seen.slice(-8).reverse().map((x, i) => ({ url: base + x.path, status: status(x), ms: status(x) ? 210 + ((x.path.length * 37 + i * 53) % 420) : null })), startedAt,
    };
  };
  let reached = 0;
  const done = (stoppedAt: number | null) => (d: SeoData): SeoData => {
    if (stoppedAt === 0) return { ...d, siteAudit: dropCrawl(d.siteAudit, id) };
    setTimeout(() => announce(projectId, id), 0);
    return { ...d, siteAudit: putCrawl(d.siteAudit, { ...plan, status: stoppedAt == null ? "done" : "stopped", stoppedAt, live: {}, finished_at: new Date().toISOString(), cwvAt: new Date().toISOString() }) };
  };
  return {
    kind: CRAWL_KIND,
    projectId,
    total: nodes.length,
    seconds: 9,
    message: (n) => (phase(n) === "Crawling" ? `Crawled ${crawledAt(n)} of ${nodes.length} pages` : phase(n)),
    step: (d, n) => {
      reached = crawledAt(n);
      return { ...d, siteAudit: putCrawl(d.siteAudit, { ...plan, live: live(n) }) };
    },
    finish: done(null),
    doneMessage: `${nodes.length} pages crawled`,
    cancelled: (d) => done(reached)(d),
  };
}

function announce(projectId: string, crawlId: string) {
  const project = findProject(now(), projectId);
  const [last, prev] = listCrawls(now().siteAudit, projectId, 2);
  if (!project || last?.id !== crawlId) return;
  const delta = prev?.health != null && last.health != null ? last.health - prev.health : null;
  const worse = prev != null && last.errors > prev.errors;
  void notify({
    project_id: projectId,
    tool: "site-audit",
    severity: worse ? "critical" : "success",
    title: worse ? `Site Audit: errors increased on ${project.domain}` : `Site Audit finished for ${project.domain}`,
    body: `Site Health ${last.health}%${delta != null ? ` (${delta >= 0 ? "+" : ""}${delta})` : ""} · ${last.errors} errors${worse ? ` (was ${prev.errors})` : ""} · ${last.warnings} warnings · ${last.pages_crawled} pages crawled${last.status === "stopped" ? " (stopped early)" : ""}.`,
    href: `/site-audit?project=${projectId}`,
  });
}

/** Measures Core Web Vitals again for a crawl that is there already. */
export const cwvSpec = (projectId: string, crawlId: string): JobSpec => ({
  kind: CWV_KIND,
  projectId,
  total: 6,
  seconds: 3,
  message: (n) => `Measuring Core Web Vitals (${n}/6)`,
  doneMessage: "Core Web Vitals measured",
  finish: (d) => {
    const c = findRun(d.siteAudit, crawlId);
    return c ? { ...d, siteAudit: putCrawl(d.siteAudit, { ...c, cwvRun: uid(), cwvAt: new Date().toISOString() }) } : d;
  },
});

export const siteAuditJobs: JobHandlers = {
  [CRAWL_KIND]: (id) => (id ? crawlSpec(id) : null),
  [CWV_KIND]: (id) => {
    const [last] = id ? listCrawls(now().siteAudit, id, 1) : [];
    return id && last ? cwvSpec(id, last.id) : null;
  },
};
