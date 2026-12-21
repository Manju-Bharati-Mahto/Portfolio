import { Unlink } from "lucide-react";
import type { ReactNode } from "react";
import { Link, type PageProps, useSearchParams } from "../router";
import { getBacklinkGap } from "@/lib/demos/nerveseo-competitive-backlink-gap";
import { BACKLINK_GAP_CATEGORIES, backlinkGapCategories, type BacklinkGapCategory } from "@/lib/demos/nerveseo-competitive-gap-logic";
import { compareHref } from "@/lib/demos/nerveseo-competitive-links";
import { parseDomains, spStr } from "@/lib/demos/nerveseo-competitive-shared";
import { compact } from "@/lib/demos/nerveseo-format";
import { AsBadge, DomainAvatar } from "../shared/badges";
import { DataSourceBadge } from "../shared/source-badge";
import { Grid, Page, PageHeader } from "../shell/page";
import { MONTH_RANGES, TrendChart } from "../charts/trend-chart";
import { series } from "../charts/theme";
import { BacklinkGapTable } from "../competitive/backlink-gap-table";
import { DomainsForm } from "../competitive/domains-form";
import { OverlapCircles } from "../competitive/overlap-circles";
import { Badge, Swatch } from "../ui/badge";
import { ButtonLink, LONG_NAME } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Callout, EmptyState } from "../ui/feedback";
import { MiniTable } from "../ui/mini-table";
import { PrintButton } from "../ui/print-button";
import { Bar } from "../ui/progress";

const CRUMBS = [{ label: "Competitive research" }, { label: "Backlink Gap", href: "/backlink-gap" }];
const EXAMPLES = [
  ["riversideuniversity.demo", "lakeside-university.demo", "northgate-college.demo"],
  ["healthnotes.example", "askwell.example", "medtopics.example"],
  ["coursenest.example", "learnwell.example", "openlecture.example", "skilltrack.example"],
];

export default function BacklinkGapPage({ sp }: PageProps) {
  const raw = useSearchParams().getAll("d");
  const catParam = spStr(sp.cat) as BacklinkGapCategory;
  const cat = BACKLINK_GAP_CATEGORIES.some((c) => c.id === catParam) ? catParam : "best";
  const { domains, invalid, truncated } = parseDomains(raw);

  const header = (subject?: string, meta?: ReactNode) => (
    <PageHeader breadcrumbs={CRUMBS} title={subject ? "Backlink Gap:" : "Backlink Gap"} subject={subject} description={subject ? undefined : "Compare the backlink profiles of up to 5 domains and find the websites that link to your competitors but not to you."} meta={meta} actions={subject ? <PrintButton /> : undefined}>
      <DomainsForm key={domains.join(",")} initial={domains.length ? domains : raw} showDb={false} submitLabel="Find prospects" />
    </PageHeader>
  );

  if (domains.length < 2)
    return (
      <Page>
        {header()}
        {invalid.length > 0 && <Callout tone="warning" className="mb-4">Not a valid domain: {invalid.join(", ")}.</Callout>}
        {domains.length === 1 && <Callout tone="info" className="mb-4">Add at least one competitor to compare with {domains[0]}.</Callout>}
        <Card>
          <EmptyState
            icon={<Unlink className="h-5 w-5" />}
            title="Find link building prospects"
            description="Enter your domain first, then up to four competitors. Try an example:"
            action={
              <div className="flex flex-col items-center gap-2">
                {EXAMPLES.map((e) => (
                  <ButtonLink key={e.join()} href={compareHref("/backlink-gap", e)} size="sm" className={LONG_NAME}>
                    {e[0]} vs {e.slice(1).join(", ")}
                  </ButtonLink>
                ))}
              </div>
            }
          />
        </Card>
      </Page>
    );

  const data = getBacklinkGap(domains);
  const you = domains[0];
  const best = data.rows.filter((r) => backlinkGapCategories(r.counts).includes("best")).slice(0, 8);
  const base = compareHref("/backlink-gap", domains);

  return (
    <Page>
      {header(
        `${you} vs ${domains.length - 1} competitor${domains.length > 2 ? "s" : ""}`,
        <>
          <DataSourceBadge source="dataforseo" />
          <Badge tone="brand">Root domains · all backlinks</Badge>
        </>,
      )}
      {invalid.length > 0 && <Callout tone="warning" className="mb-4">Ignored invalid entries: {invalid.join(", ")}.</Callout>}
      {truncated && <Callout tone="info" className="mb-4">Only the first 5 domains are compared.</Callout>}

      <Card className="mb-4">
        <div className="grid divide-y divide-(--n-border) @2xl:grid-flow-col @2xl:auto-cols-fr @2xl:divide-x @2xl:divide-y-0">
          {data.targets.map((t, i) => (
            <div key={t.domain} className="min-w-0 px-4 py-3">
              <div className="flex items-center gap-2 text-[13.5px]">
                <Swatch color={series(i)} shape="dot" />
                <Link href={`/backlink-analytics?q=${t.domain}`} className="truncate font-medium text-(--n-link) hover:underline">
                  {t.domain}
                </Link>
                {i === 0 && <Badge tone="brand">You</Badge>}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-[23px] font-semibold tracking-tight">{compact(t.referringDomains)}</span>
                <span className="text-[13px] text-(--n-text-3)">referring domains</span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[13px] text-(--n-text-3)">
                {t.authorityScore != null && <AsBadge score={t.authorityScore} />}
                <span>{compact(t.backlinks)} backlinks</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Referring domains trend" description="One line per domain" />
          <CardBody>
            {data.trend.length ? (
              <TrendChart data={data.trend} xKey="month" series={domains.map((d, i) => ({ key: `t${i}`, label: d }))} ranges={MONTH_RANGES} defaultRange="1y" height={270} />
            ) : (
              <p className="py-10 text-center text-[14px] text-(--n-text-3)">History is not available from the connected provider.</p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Referring domains overlap" info="Circle area is proportional to the number of referring domains in the analyzed sample; the middle number links to all domains." />
          <CardBody>
            <OverlapCircles items={data.targets.map((t, i) => ({ label: t.domain, count: t.sample, color: series(i) }))} overlap={data.overlap} sharedByAll={data.sharedByAll} sharedLabel="link to all" height={220} />
            <ul className="mt-3 space-y-1.5 text-[13.5px]">
              {data.targets.map((t, i) => (
                <li key={t.domain} className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Swatch color={series(i)} shape="dot" />
                    <span className="truncate text-(--n-text-2)">{t.domain}</span>
                  </span>
                  <span className="tabular-nums text-(--n-text)">
                    {compact(t.sample)} <span className="text-(--n-text-3)">in sample</span>
                    {i > 0 && <span className="text-(--n-text-3)"> · {compact(data.overlap[0][i])} shared with you</span>}
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </Grid>

      <Grid cols={2} className="mb-4">
        <Card>
          <CardHeader title={`Best prospects for ${you}`} description="Strongest domains linking to every competitor but not to you" />
          <CardBody>
            <MiniTable
              empty="No domain links to all competitors without linking to you."
              columns={[{ header: "Domain" }, { header: "AS", align: "right" }, { header: "Links to competitors", align: "right" }]}
              rows={best.map((r) => [
                <Link key="d" href={`/backlink-analytics?q=${r.domain}`} className="inline-flex min-w-0 items-center gap-1.5 text-(--n-link) hover:underline">
                  <DomainAvatar domain={r.domain} />
                  <span className="max-w-[240px] truncate">{r.domain}</span>
                </Link>,
                r.authorityScore == null ? "n/a" : <AsBadge key="as" score={r.authorityScore} />,
                compact(r.counts.slice(1).reduce((a, c) => a + c, 0)),
              ])}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Prospects by category" />
          <CardBody>
            <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-3">
              {BACKLINK_GAP_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                <Link key={c.id} href={`${base}&cat=${c.id}#details`} className="rounded-md border border-(--n-border) p-3 hover:bg-(--n-surface-2)" title={c.note}>
                  <div className="text-[13.5px] text-(--n-text-2)">{c.label}</div>
                  <div className="mt-0.5 text-[21px] font-semibold tracking-tight">{compact(data.counts[c.id])}</div>
                  <Bar value={data.counts[c.id]} max={data.counts.all || 1} className="mt-1.5" />
                </Link>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-(--n-text-3)">
              {compact(data.counts.all)} referring domains across all {domains.length} domains (largest {compact(Math.max(...data.targets.map((t) => t.sample)))} per domain analyzed).
            </p>
          </CardBody>
        </Card>
      </Grid>

      <Card id="details">
        <CardHeader title="Referring domains" description="Select domains to copy them for outreach" />
        <BacklinkGapTable rows={data.rows} targets={domains} counts={data.counts} initialCat={cat} />
      </Card>
    </Page>
  );
}
