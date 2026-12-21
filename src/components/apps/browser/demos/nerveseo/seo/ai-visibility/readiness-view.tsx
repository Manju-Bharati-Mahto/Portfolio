import { ShieldCheck } from "lucide-react";
import { compact, timeAgo } from "@/lib/demos/nerveseo-format";
import { AI_BOTS, type ReadinessResult } from "@/lib/demos/nerveseo-ai-visibility-meta";
import { Link } from "../router";
import { Grid } from "../shell/page";
import { Badge } from "../ui/badge";
import { Card, CardBody, CardHeader } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { ReadinessButton } from "./ai-ui";

const STATUS_BADGE = {
  allowed: { label: "Allowed", tone: "good" },
  partial: { label: "Allowed", tone: "good" },
  blocked: { label: "Blocked", tone: "critical" },
  unknown: { label: "Unknown", tone: "neutral" },
} as const;

/** Which AI crawlers may read the site, and what would help them. */
export function ReadinessView({ domain, data, projectId }: { domain: string; data: { result: ReadinessResult; checkedAt: string } | null; projectId: string }) {
  if (!data)
    return (
      <Card>
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="Check whether AI crawlers can reach your site"
          description={`We fetch ${domain}/robots.txt, /llms.txt and your homepage (live) and report access for GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot, Applebot-Extended and more.`}
          action={<ReadinessButton projectId={projectId} />}
        />
      </Card>
    );
  const d = data.result;
  const allowed = d.bots.filter((b) => b.status === "allowed" || b.status === "partial").length;
  const searchBlocked = d.bots.filter((b) => b.status === "blocked" && AI_BOTS.find((x) => x.agent === b.agent)?.kind !== "training");
  const recs: string[] = [];
  if (searchBlocked.length) recs.push(`Unblock ${searchBlocked.map((b) => b.agent).join(", ")}: these crawlers power AI search answers and citations, not model training.`);
  if (d.bots.some((b) => b.status === "blocked" && AI_BOTS.find((x) => x.agent === b.agent)?.kind === "training")) recs.push("Training crawlers are blocked. That is a valid choice; it does not stop AI search engines from citing you if their search crawlers are allowed.");
  if (!d.llms.found) recs.push("Publish /llms.txt: a Markdown summary of your most important pages that AI tools can read quickly.");
  if (!d.robots.found) recs.push("Add a robots.txt with a Sitemap line so crawlers find all of your pages.");
  else if (!d.robots.sitemaps.length) recs.push("Add a Sitemap: line to robots.txt.");
  if (d.homepage.words < 150) recs.push("Your homepage has little text in the HTML. Server-render key content so AI crawlers that don't run JavaScript can read it.");
  if (d.homepage.noai) recs.push("Your pages carry a noai / noimageai directive, which asks AI systems not to use the content.");
  if (!d.homepage.structured.length) recs.push("Add Organization and WebSite structured data (JSON-LD) so AI engines can identify your brand.");
  return (
    <>
      <p className="mb-3 text-[13.5px] text-(--n-text-3)">
        Checked {d.checkedUrl} {timeAgo(data.checkedAt)} · live fetch of robots.txt, llms.txt and the homepage.
      </p>
      <Card className="mb-4">
        <MetricStrip>
          <Metric label="AI crawlers allowed" value={`${allowed}/${d.bots.length}`} sub={d.robots.found ? "From robots.txt" : "No robots.txt: everything allowed"} />
          <Metric label="robots.txt" value={d.robots.found ? "Found" : d.robots.status === 404 ? "Missing" : d.robots.error ? "Error" : `HTTP ${d.robots.status ?? "n/a"}`} sub={d.robots.found ? `${compact(d.robots.bytes)} bytes · ${d.robots.sitemaps.length} sitemap(s)` : (d.robots.error ?? "")} />
          <Metric label="llms.txt" value={d.llms.found ? "Present" : "Missing"} sub={d.llms.found ? `${d.llms.sections} sections · ${d.llms.links} links` : `HTTP ${d.llms.status ?? "n/a"}`} />
          <Metric label="Homepage text" value={d.homepage.status === 200 ? compact(d.homepage.words) : `HTTP ${d.homepage.status ?? "n/a"}`} sub={d.homepage.status === 200 ? "Words in the raw HTML" : (d.homepage.error ?? "Not readable")} />
        </MetricStrip>
      </Card>
      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="AI crawler access" description="What each crawler may fetch according to robots.txt" />
          <CardBody>
            <MiniTable
              columns={[{ header: "Crawler" }, { header: "Purpose" }, { header: "Access" }, { header: "Rule", align: "right" }]}
              rows={d.bots.map((b) => {
                const meta = AI_BOTS.find((x) => x.agent === b.agent)!;
                return [
                  <span key="a">
                    <span className="font-medium text-(--n-text)">{b.agent}</span>
                    <span className="block text-[12.5px] text-(--n-text-3)">{meta.owner}</span>
                  </span>,
                  <span key="p" className="block max-w-[260px] text-[13.5px] text-(--n-text-2)">
                    <Badge className="mr-1.5">{meta.kind === "training" ? "Training" : meta.kind === "search" ? "AI search" : "User fetch"}</Badge>
                    {meta.purpose}
                  </span>,
                  <span key="s" className="inline-flex flex-col items-start gap-0.5">
                    <Badge tone={STATUS_BADGE[b.status].tone}>{STATUS_BADGE[b.status].label}</Badge>
                    {b.status === "partial" && (
                      <span className="text-[12px] text-(--n-text-3)" title={b.disallowed.join("  ")}>
                        except {b.disallowed.length} path{b.disallowed.length > 1 ? "s" : ""}
                      </span>
                    )}
                  </span>,
                  <span key="r" className="text-[13px] text-(--n-text-3)">
                    {b.rule === "explicit" ? "Own rule" : b.rule === "wildcard" ? "User-agent: *" : "No rule"}
                  </span>,
                ];
              })}
            />
          </CardBody>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Recommendations" />
            <CardBody>
              {recs.length ? (
                <ul className="space-y-2 text-[14px] text-(--n-text-2)">
                  {recs.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-(--n-warning)" />
                      {t}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-(--n-good-ink)">Your site is open to AI crawlers and publishes llms.txt. Nice.</p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="llms.txt" description={d.llms.found ? `${compact(d.llms.bytes)} bytes${d.llmsFull.found ? " · llms-full.txt also present" : ""}` : "Not found"} />
            <CardBody className="text-[14px] text-(--n-text-2)">
              {d.llms.found ? (
                <>
                  <div className="font-medium text-(--n-text)">{d.llms.title ?? "Untitled"}</div>
                  <div className="mt-1">
                    {d.llms.sections} sections · {d.llms.links} links
                  </div>
                  <Link href={`${d.checkedUrl}/llms.txt`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-(--n-link) hover:underline">
                    Open llms.txt →
                  </Link>
                </>
              ) : (
                <p>
                  llms.txt is a proposed standard: a Markdown file at your site root that lists key pages with short descriptions, helping AI tools find authoritative content. {d.llms.status ? `The request returned HTTP ${d.llms.status}.` : ""}
                </p>
              )}
            </CardBody>
          </Card>
          {d.homepage.structured.length > 0 && (
            <Card>
              <CardHeader title="Structured data on the homepage" />
              <CardBody className="flex flex-wrap gap-1.5">
                {d.homepage.structured.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
      </Grid>
    </>
  );
}
