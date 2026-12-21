import { unit } from "./nerveseo-engine.ts";
import { AI_BOTS, type BotAccess, type ReadinessResult } from "./nerveseo-ai-visibility-meta.ts";
import { brandName } from "./nerveseo-local-names.ts";

type Group = { agents: string[]; rules: { allow: boolean; path: string }[] };

export function robotsGroups(txt: string): Group[] {
  const groups: Group[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && current) {
      if (value) current.rules.push({ allow: key === "allow", path: value });
      lastWasAgent = false;
    } else lastWasAgent = false;
  }
  return groups;
}

/** The longest rule that matches the home page decides, as search engines read robots.txt. */
const rootOpen = (rules: Group["rules"]) => rules.filter((r) => "/".startsWith(r.path.replace(/[*$]+$/, "") || "/")).every((r) => r.allow) || rules.some((r) => r.allow && r.path === "/");

export function botAccess(txt: string | null): BotAccess[] {
  if (txt == null) return AI_BOTS.map((b) => ({ agent: b.agent, status: "allowed", rule: "none", disallowed: [] }));
  const groups = robotsGroups(txt);
  return AI_BOTS.map((b) => {
    const token = b.agent.toLowerCase();
    const explicit = groups.filter((g) => g.agents.includes(token));
    const wildcard = groups.filter((g) => g.agents.includes("*"));
    const applied = explicit.length ? explicit : wildcard;
    const disallowed = applied.flatMap((g) => g.rules.filter((r) => !r.allow).map((r) => r.path));
    const rootAllowed = rootOpen(applied.flatMap((g) => g.rules));
    const status: BotAccess["status"] = !rootAllowed ? "blocked" : disallowed.length ? "partial" : "allowed";
    return { agent: b.agent, status, rule: explicit.length ? "explicit" : wildcard.length ? "wildcard" : "none", disallowed: [...new Set(disallowed)].slice(0, 12) };
  });
}

/** The robots.txt an invented site publishes. Some sites keep training crawlers out, some have no file. */
export function sampleRobots(domain: string) {
  const u = unit(`aiv:robots:${domain}`);
  if (domain !== "riversideuniversity.demo" && u < 0.25) return null;
  const closed = domain === "riversideuniversity.demo" || u > 0.6 ? "\nUser-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n" : "";
  return `User-agent: *\nDisallow: /admin/\nDisallow: /search\n${closed}\nSitemap: https://www.${domain}/sitemap.xml\n`;
}

/** The readiness check. The demo reads an invented robots.txt, llms.txt and home page instead of the web. */
export function checkReadiness(domain: string): ReadinessResult {
  const robots = sampleRobots(domain);
  const has = (what: string, share: number) => unit(`aiv:${what}:${domain}`) < share;
  const llms = domain !== "riversideuniversity.demo" && has("llms", 0.4);
  const links = 6 + Math.round(unit(`aiv:links:${domain}`) * 18);
  return {
    domain,
    checkedUrl: `https://www.${domain}`,
    robots: { status: robots ? 200 : 404, found: !!robots, error: null, sitemaps: robots ? [`https://www.${domain}/sitemap.xml`] : [], bytes: robots?.length ?? 0 },
    bots: botAccess(robots),
    llms: { found: llms, status: llms ? 200 : 404, title: llms ? brandName(domain) : null, links: llms ? links : 0, sections: llms ? 4 : 0, bytes: llms ? 180 + links * 96 : 0, error: null },
    llmsFull: { found: false, status: 404, bytes: 0 },
    homepage: { status: 200, words: 320 + Math.round(unit(`aiv:words:${domain}`) * 900), noai: false, structured: domain === "riversideuniversity.demo" ? ["CollegeOrUniversity", "WebSite", "BreadcrumbList"] : has("schema", 0.6) ? ["Organization", "WebSite"] : [], title: brandName(domain), error: null },
  };
}
