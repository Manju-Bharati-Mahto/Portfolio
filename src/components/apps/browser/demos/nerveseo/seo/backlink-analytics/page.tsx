import { GitCompareArrows, Link2 } from "lucide-react";
import { demoAnchors, demoBacklinks, demoCompare, demoCompetitors, demoIndexedPages, demoIps, demoOutbound, demoOverview, demoReferringDomains, demoSummary, type BlSummary } from "@/lib/demos/nerveseo-backlinks-analytics";
import { splitList } from "@/lib/demos/nerveseo-backlinks-metrics";
import { looseRootDomain } from "@/lib/demos/nerveseo-backlinks-normalize";
import { compact } from "@/lib/demos/nerveseo-format";
import { BubbleChart } from "../charts/bubble-chart";
import { DataSourceBadge } from "../shared/source-badge";
import type { PageProps } from "../router";
import { ToolSearch } from "../shared/tool-search";
import { Page, PageHeader } from "../shell/page";
import { Badge } from "../ui/badge";
import { ButtonLink, LONG_NAME } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Callout, EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { PrintButton } from "../ui/print-button";
import { ScoreRing } from "../ui/progress";
import { TabsNav } from "../ui/tabs";
import { AnchorsTable, CompetitorsTable, IndexedPagesTable, IpsTable, OutboundTable, RefDomainsTable } from "../backlinks/analytics-tables";
import { BacklinksTable } from "../backlinks/backlinks-table";
import { CompareButton } from "../backlinks/compare-dialog";
import { CompareSections } from "./compare";
import { OverviewSections } from "./overview";

const EXAMPLES = ["riversideuniversity.demo", "lakeside-university.demo", "northgate-college.demo", "campuscompass.example", "planwise.example"];
const COMPARE_EXAMPLES = ["riversideuniversity.demo,lakeside-university.demo,northgate-college.demo", "coursenest.example,skilltrack.example,careerlink.example"];
const TABS = ["overview", "backlinks", "anchors", "referring-domains", "referring-ips", "indexed-pages", "outbound-domains", "competitors"] as const;
type Tab = (typeof TABS)[number];

const BREADCRUMBS = [{ label: "Link building" }, { label: "Backlink Analytics", href: "/backlink-analytics" }];
const SEARCH_PLACEHOLDER = "Enter a domain – or up to 5, comma-separated, to compare";

export default function BacklinkAnalyticsPage({ sp }: PageProps) {
  const q = sp.q ?? "";
  const tabParam = sp.tab ?? "overview";
  const tab: Tab = (TABS as readonly string[]).includes(tabParam) ? (tabParam as Tab) : "overview";

  const entries = splitList(q);
  const invalid = entries.filter((e) => !looseRootDomain(e));
  const domains = [...new Set(entries.map((e) => looseRootDomain(e)).filter((d): d is string => !!d))];

  if (!domains.length)
    return (
      <Page className="overflow-x-clip">
        <PageHeader breadcrumbs={BREADCRUMBS} title="Backlink Analytics" description="Explore any domain's backlink profile: authority, referring domains, anchors, new and lost links, and competitors with similar link profiles.">
          <ToolSearch placeholder={SEARCH_PLACEHOLDER} showDb={false} buttonLabel="Analyze" />
        </PageHeader>
        {q && <Callout tone="warning" className="mb-4">“{q}” is not a valid domain. Enter something like example.com.</Callout>}
        <Card>
          <EmptyState
            icon={<Link2 className="h-5 w-5" />}
            title="Analyze a backlink profile"
            description="Enter a domain above, or try one of these examples:"
            action={
              <div className="space-y-3">
                <div className="flex flex-wrap justify-center gap-2">
                  {EXAMPLES.map((e) => (
                    <ButtonLink key={e} href={`/backlink-analytics?q=${e}`} size="sm">
                      {e}
                    </ButtonLink>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-[13.5px] text-(--n-text-3)">
                  <span className="inline-flex items-center gap-1">
                    <GitCompareArrows className="h-3.5 w-3.5" /> Compare:
                  </span>
                  {COMPARE_EXAMPLES.map((e) => (
                    <ButtonLink key={e} href={`/backlink-analytics?q=${encodeURIComponent(e)}`} size="sm" variant="ghost" className={`text-(--n-link) ${LONG_NAME}`}>
                      {e.split(",").join(" vs ")}
                    </ButtonLink>
                  ))}
                </div>
              </div>
            }
          />
        </Card>
      </Page>
    );

  if (domains.length > 1) {
    const list = domains.slice(0, 5);
    
    return (
      <Page className="overflow-x-clip">
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title="Backlink Analytics:"
          subject={`comparing ${list.length} domains`}
          meta={<DataSourceBadge source="dataforseo" />}
          actions={
            <>
              <CompareButton initial={list} label="Edit comparison" />
              <PrintButton />
            </>
          }
        >
          <ToolSearch placeholder={SEARCH_PLACEHOLDER} showDb={false} buttonLabel="Analyze" />
        </PageHeader>
        {domains.length > 5 && <Callout tone="warning" className="mb-4">You can compare up to 5 domains; showing the first 5.</Callout>}
        {invalid.length > 0 && <Callout tone="warning" className="mb-4">Skipped invalid entries: {invalid.join(", ")}</Callout>}
        <CompareSections data={demoCompare(list)} />
      </Page>
    );
  }

  const domain = domains[0];
  const s = demoSummary(domain);
  const link = (t: string) => `/backlink-analytics?q=${encodeURIComponent(domain)}&tab=${t}`;

  return (
    <Page className="overflow-x-clip">
      <PageHeader
        breadcrumbs={BREADCRUMBS}
        title="Backlink Analytics:"
        subject={domain}
        meta={
          <>
            <DataSourceBadge source="dataforseo" />
            <Badge>Root domain</Badge>
            {s.topicName && <Badge tone="brand">{s.topicName}</Badge>}
          </>
        }
        actions={
          <>
            <CompareButton initial={[domain, ""]} />
            <PrintButton />
          </>
        }
      >
        <ToolSearch placeholder={SEARCH_PLACEHOLDER} showDb={false} buttonLabel="Analyze" />
      </PageHeader>
      {invalid.length > 0 && <Callout tone="warning" className="mb-4">Skipped invalid entries: {invalid.join(", ")}</Callout>}

      <Card className="mb-4">
        <MetricStrip>
          <div className="flex items-center gap-3">
            <ScoreRing value={s.authorityScore} size={60} stroke={7} label={String(s.authorityScore)} color="var(--n-series-1)" />
            <Metric label="Authority Score" value={s.authorityScore} delta={s.authorityDelta} info="Compound 0–100 score of backlink profile quality, organic traffic and link spam signals." />
          </div>
          <Metric label="Referring domains" value={compact(s.referringDomains)} delta={s.referringDomainsDelta} deltaLabel="vs last month" href={link("referring-domains")} />
          <Metric label="Backlinks" value={compact(s.backlinks)} delta={s.backlinksDelta} deltaLabel="vs last month" href={link("backlinks")} />
          <Metric label="Referring IPs" value={compact(s.referringIps)} delta={s.referringIpsDelta} href={link("referring-ips")} />
          <Metric label="Outbound domains" value={s.outboundDomains ? compact(s.outboundDomains) : "n/a"} delta={s.outboundDomainsDelta} href={link("outbound-domains")} info="Unique domains this site links out to." />
        </MetricStrip>
      </Card>

      <TabsNav
        className="mb-4"
        items={[
          { href: "/backlink-analytics", label: "Overview" },
          { href: "/backlink-analytics?tab=backlinks", label: "Backlinks", count: compact(s.backlinks) },
          { href: "/backlink-analytics?tab=anchors", label: "Anchors" },
          { href: "/backlink-analytics?tab=referring-domains", label: "Referring domains", count: compact(s.referringDomains) },
          { href: "/backlink-analytics?tab=referring-ips", label: "Referring IPs" },
          { href: "/backlink-analytics?tab=indexed-pages", label: "Indexed pages" },
          { href: "/backlink-analytics?tab=outbound-domains", label: "Outbound domains" },
          { href: "/backlink-analytics?tab=competitors", label: "Competitors" },
        ]}
      />

      <TabContent tab={tab} domain={domain} totals={{ rd: s.referringDomains, bl: s.backlinks }} summary={s} />
    </Page>
  );
}

function TabContent({ tab, domain, totals, summary }: { tab: Tab; domain: string; totals: { rd: number; bl: number }; summary: BlSummary }) {
  const sampleNote = (n: number, total: number, what: string) => (n && n < total ? `Showing a sample of ${n.toLocaleString()} of ${compact(total)} ${what}` : `${n.toLocaleString()} ${what}`);
  switch (tab) {
    case "backlinks": {
      const data = demoBacklinks(domain);
      return (
        <Card>
          <CardHeader title="Backlinks" description={sampleNote(data.length, totals.bl, "backlinks")} info="Every link pointing to this domain with its source page, anchor, target and attributes." />
          <BacklinksTable rows={data} domain={domain} />
        </Card>
      );
    }
    case "anchors": {
      const data = demoAnchors(domain);
      return (
        <Card>
          <CardHeader title="Anchors" description={`${data.length.toLocaleString()} unique anchor texts`} info="Link texts used by referring pages, with the number of domains and backlinks using each." />
          <AnchorsTable rows={data} domain={domain} />
        </Card>
      );
    }
    case "referring-domains": {
      const data = demoReferringDomains(domain);
      return (
        <Card>
          <CardHeader title="Referring domains" description={sampleNote(data.length, totals.rd, "referring domains")} />
          <RefDomainsTable rows={data} domain={domain} />
        </Card>
      );
    }
    case "referring-ips": {
      const data = demoIps(domain);
      return (
        <Card>
          <CardHeader title="Referring IPs" description="Referring domains grouped by server IP address and /24 subnet. Many domains on one IP or subnet can indicate a link network." />
          <IpsTable ips={data.ips} subnets={data.subnets} domain={domain} />
        </Card>
      );
    }
    case "indexed-pages": {
      const data = demoIndexedPages(domain);
      return (
        <Card>
          <CardHeader title="Indexed pages" description="Pages of this domain that receive backlinks" />
          <IndexedPagesTable rows={data} domain={domain} />
        </Card>
      );
    }
    case "outbound-domains": {
      const data = demoOutbound(domain);
      return (
        <Card>
          <CardHeader title="Outbound domains" description={data.total ? `${compact(data.total)} domains linked from ${domain}${data.rows.length < data.total ? ` · top ${data.rows.length} shown` : ""}` : "Domains this site links to"} />
          <OutboundTable rows={data.rows} domain={domain} />
        </Card>
      );
    }
    case "competitors": {
      const data = demoCompetitors(domain);
      const top = data.filter((c) => c.referringDomains > 0 && c.authorityScore > 0).slice(0, 10);
      return (
        <>
          {top.length > 0 && (
            <Card className="mb-4">
              <CardHeader
                title="Backlink competitors map"
                description="Referring domains vs. Authority Score; bubble size is the number of common referring domains"
                actions={<CompareButton initial={[domain, ...data.slice(0, 3).map((c) => c.domain)]} label="Compare top 3" />}
              />
              <CardBody>
                <BubbleChart
                  xLabel="Referring domains"
                  yLabel="Authority Score"
                  zLabel="Common referring domains"
                  points={[
                    ...(summary.referringDomains > 0 && summary.authorityScore > 0 ? [{ label: domain, x: summary.referringDomains, y: summary.authorityScore, z: Math.max(...top.map((c) => c.common), 1), highlight: true }] : []),
                    ...top.map((c) => ({ label: c.domain, x: c.referringDomains, y: c.authorityScore, z: Math.max(1, c.common) })),
                  ]}
                  height={300}
                />
              </CardBody>
            </Card>
          )}
          <Card>
            <CardHeader title="Backlink competitors" description="Domains whose backlink profiles overlap most with this domain's" info="Ranked by the share of referring domains the two domains have in common." />
            <CompetitorsTable rows={data} domain={domain} />
          </Card>
        </>
      );
    }
    default: {
      return <OverviewSections s={summary} o={demoOverview(domain)} />;
    }
  }
}
