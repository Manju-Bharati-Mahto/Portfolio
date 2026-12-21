import { KeyRound, LineChart, Plug } from "lucide-react";
import { Link, type PageProps } from "../router";
import { database } from "@/lib/demos/nerveseo-format";
import { compact, dateLabel, duration, pct } from "@/lib/demos/nerveseo-format";
import { findProject, ga4Properties, getProjectGoogle, gscSites, listProjects } from "@/lib/demos/nerveseo-data";
import { daysAgo } from "@/lib/demos/nerveseo-projects";
import { organicInsights, suggestGscSite } from "@/lib/demos/nerveseo-google-data";
import { useData, useSeo } from "../store";
import { demos } from "@/config/demos";
import { DataSourceBadge } from "../shared/source-badge";
import { Grid, Page, PageHeader } from "../shell/page";
import { ProjectGate } from "../projects/project-gate";
import { ProjectSwitcher } from "../projects/project-switcher";
import { DonutChart } from "../charts/donut-chart";
import { TrendChart } from "../charts/trend-chart";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { Bar } from "../ui/progress";
import { ConnectGoogleButton, DisconnectGoogleButton, LinkPropertiesForm, PagesTable, QueriesTable, RefreshGoogleButton } from "./google-ui";

const BREADCRUMBS = [{ label: "Keyword research" }, { label: "Organic Traffic Insights", href: "/organic-traffic-insights" }];
const RANGES = [28, 90, 180] as const;
const change = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 1000) / 10 : null);
const DESCRIPTION = "Your Google Search Console and Google Analytics 4 data, joined by landing page: clicks, impressions, positions, queries, organic sessions and key events.";

export default function OrganicTrafficInsightsPage({ sp }: PageProps) {
  const data = useData();
  const userName = useSeo((s) => s.user);
  const account = demos.nerveseo.accounts.find((a) => a.name === userName) ?? demos.nerveseo.accounts[0];
  const projects = listProjects(data);
  const project = findProject(data, sp.project);

  if (!project)
    return (
      <Page>
        <PageHeader breadcrumbs={BREADCRUMBS} title="Organic Traffic Insights" description={DESCRIPTION} />
        <ProjectGate projects={projects} basePath="/organic-traffic-insights" title="Organic Traffic Insights" description="Choose the site whose Search Console and Analytics data you want to see." />
      </Page>
    );

  const returnTo = `/organic-traffic-insights?project=${project.id}`;
  const connected = data.local.google.connected;
  const link = getProjectGoogle(data, project.id);
  const days = RANGES.includes(Number(sp.days) as (typeof RANGES)[number]) ? Number(sp.days) : 28;
  const editing = sp.edit === "1";

  const header = (meta?: React.ReactNode, actions?: React.ReactNode) => (
    <PageHeader
      breadcrumbs={BREADCRUMBS}
      title="Organic Traffic Insights:"
      subject={project.domain}
      description={DESCRIPTION}
      meta={meta}
      actions={
        <>
          <ProjectSwitcher projects={projects} current={project.id} />
          {actions}
        </>
      }
    />
  );
  if (!connected)
    return (
      <Page>
        {header()}
        <Card>
          <EmptyState
            icon={<Plug className="h-5 w-5" />}
            title="Connect your Google account"
            description="Grant read-only access to Search Console and Google Analytics. You can disconnect at any time; Nerve Signal never writes to your Google properties."
            action={<ConnectGoogleButton />}
          />
        </Card>
      </Page>
    );

  const accountBadge = <Badge>Google: {account.email}</Badge>;
  const disconnect = <DisconnectGoogleButton />;

  if ((!link.gscSite && !link.ga4Property) || editing) {
    const sites = gscSites(data);
    return (
      <Page>
        {header(accountBadge, disconnect)}
        <Card>
          <CardHeader title={`Link ${project.domain} to your Google properties`} description="Pick the Search Console property and GA4 property that measure this site." />
          <CardBody>
            <LinkPropertiesForm projectId={project.id} key={project.id} sites={sites} properties={ga4Properties(data)} current={link} suggestedSite={suggestGscSite(project.domain, sites)} />
          </CardBody>
        </Card>
      </Page>
    );
  }

  const insights = organicInsights(project.domain, project.country, link.gscSite, link.ga4Property, days);
  const fetchedAt = data.local.google.refreshedAt ?? daysAgo(0, 6);
  const actions = (
    <>
      <RefreshGoogleButton />
      <ButtonLink href={`${returnTo}&edit=1`}>Change properties</ButtonLink>
      {disconnect}
    </>
  );
  const rangeLinks = (
    <div className="inline-flex rounded-md border border-(--n-border-strong) bg-(--n-surface) p-0.5">
      {RANGES.map((d) => (
        <Link key={d} href={`${returnTo}&days=${d}`} className={`rounded px-2.5 py-1 text-[13px] font-medium ${d === days ? "bg-(--n-brand-soft) text-(--n-brand-ink)" : "text-(--n-text-2) hover:text-(--n-text)"}`}>
          {d} days
        </Link>
      ))}
    </div>
  );

  const { gsc, ga4, range } = insights;
  const meta = (
    <>
      {gsc && <DataSourceBadge source="search-console" fetchedAt={fetchedAt} note={gsc.site} />}
      {ga4 && <DataSourceBadge source="google-analytics" fetchedAt={fetchedAt} note={link.ga4PropertyName ?? ga4.property} />}
      {accountBadge}
      <Badge>
        {dateLabel(range.start)} – {dateLabel(range.end)}
      </Badge>
    </>
  );
  const db = database(project.country).code;
  const daily = (() => {
    const map = new Map<string, Record<string, string | number>>();
    for (const d of gsc?.daily ?? []) map.set(d.date, { date: d.date, clicks: d.clicks, impressions: d.impressions, position: Math.round(d.position * 10) / 10 });
    for (const d of ga4?.daily ?? []) map.set(d.date, { ...(map.get(d.date) ?? { date: d.date }), sessions: d.sessions, organic: d.organic });
    return [...map.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  })();

  return (
    <Page>
      {header(meta, actions)}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        {rangeLinks}
        <span className="text-[13px] text-(--n-text-3)">Search Console data arrives with a 2–3 day delay; both sources use the same dates. Cached for 6 hours.</span>
      </div>
      
      {gsc && (
        <Card className="mb-4">
          <MetricStrip>
            <Metric label="Clicks" value={compact(gsc.totals.clicks)} delta={change(gsc.totals.clicks, gsc.previous.clicks)} deltaLabel={`vs previous ${days} days`} />
            <Metric label="Impressions" value={compact(gsc.totals.impressions)} delta={change(gsc.totals.impressions, gsc.previous.impressions)} />
            <Metric label="CTR" value={pct(gsc.totals.ctr * 100, 2)} sub={`was ${pct(gsc.previous.ctr * 100, 2)}`} />
            <Metric label="Average position" value={gsc.totals.position ? gsc.totals.position.toFixed(1) : "n/a"} delta={gsc.previous.position ? change(gsc.totals.position, gsc.previous.position) : null} upIsGood={false} />
            <Metric label="Queries" value={compact(gsc.queries.length)} sub={gsc.queries.length >= 1000 ? "top 1,000 shown" : "with clicks or impressions"} />
          </MetricStrip>
        </Card>
      )}
      {ga4 && (
        <Card className="mb-4">
          <MetricStrip>
            <Metric label="Organic sessions" value={compact(ga4.organic.sessions)} delta={change(ga4.organic.sessions, ga4.organicPrevious.sessions)} sub={ga4.totals.sessions ? `${pct((ga4.organic.sessions / ga4.totals.sessions) * 100, 0)} of all sessions` : undefined} />
            <Metric label="Organic users" value={compact(ga4.organic.users)} delta={change(ga4.organic.users, ga4.organicPrevious.users)} />
            <Metric label="Engagement rate" value={pct(ga4.organic.engagementRate * 100)} sub={`avg. ${duration(ga4.organic.avgDuration)} per session`} />
            <Metric label="Organic key events" value={compact(ga4.organic.keyEvents)} delta={change(ga4.organic.keyEvents, ga4.organicPrevious.keyEvents)} />
            <Metric label="All sessions" value={compact(ga4.totals.sessions)} delta={change(ga4.totals.sessions, ga4.previous.sessions)} />
          </MetricStrip>
        </Card>
      )}

      <Grid cols={gsc && ga4 ? 3 : 2} className="mb-4">
        {gsc && (
          <Card>
            <CardHeader title="Clicks" description="Daily clicks from Google Search" />
            <CardBody>
              <TrendChart data={daily} xKey="date" xFormat="day" series={[{ key: "clicks", label: "Clicks" }]} type="area" height={200} />
            </CardBody>
          </Card>
        )}
        {gsc && (
          <Card>
            <CardHeader title="Impressions" description="Daily impressions in Google Search" />
            <CardBody>
              <TrendChart data={daily} xKey="date" xFormat="day" series={[{ key: "impressions", label: "Impressions", color: "var(--n-series-7)" }]} type="area" height={200} />
            </CardBody>
          </Card>
        )}
        {ga4 && (
          <Card>
            <CardHeader title="Sessions" description="All sessions vs organic search sessions (GA4)" />
            <CardBody>
              <TrendChart data={daily} xKey="date" xFormat="day" series={[{ key: "sessions", label: "All sessions" }, { key: "organic", label: "Organic search" }]} height={200} />
            </CardBody>
          </Card>
        )}
      </Grid>

      <Card className="mb-4">
        <CardHeader title="Landing pages" description="Search Console clicks and positions joined with GA4 organic sessions, engagement and key events by URL path." />
        <PagesTable rows={insights.pages} />
      </Card>

      {gsc && (
        <Card className="mb-4">
          <CardHeader title="Queries" description="Real search queries that led to impressions and clicks. Select queries to track them daily." />
          <QueriesTable rows={gsc.queries} db={db} />
        </Card>
      )}

      <Grid cols={3} className="mb-4">
        {ga4 && (
          <Card>
            <CardHeader title="Channels" description="Sessions by default channel group" />
            <CardBody>
              <DonutChart data={ga4.channels.slice(0, 8).map((c) => ({ label: c.channel, value: c.sessions }))} centerValue={compact(ga4.totals.sessions)} centerLabel="sessions" size={130} legend="bottom" />
            </CardBody>
          </Card>
        )}
        {gsc && (
          <Card>
            <CardHeader title="Countries" description="Search Console clicks" />
            <CardBody>
              <MiniTable
                columns={[{ header: "Country" }, { header: "Share", className: "w-24" }, { header: "Clicks", align: "right" }, { header: "Pos.", align: "right" }]}
                rows={gsc.countries.slice(0, 8).map((c) => [
                  c.country,
                  <Bar key="b" value={c.clicks} max={gsc.countries[0]?.clicks || 1} className="w-20" />,
                  compact(c.clicks),
                  c.position.toFixed(1),
                ])}
              />
            </CardBody>
          </Card>
        )}
        {gsc && (
          <Card>
            <CardHeader title="Devices" description="Search Console" />
            <CardBody>
              <MiniTable
                columns={[{ header: "Device" }, { header: "Clicks", align: "right" }, { header: "Impressions", align: "right" }, { header: "CTR", align: "right" }, { header: "Pos.", align: "right" }]}
                rows={gsc.devices.map((d) => [d.device[0]?.toUpperCase() + d.device.slice(1), compact(d.clicks), compact(d.impressions), pct(d.ctr * 100), d.position.toFixed(1)])}
              />
            </CardBody>
          </Card>
        )}
      </Grid>
      {!gsc && !ga4 && (
        <Card>
          <EmptyState icon={<LineChart className="h-5 w-5" />} title="No data for this range" description="Google returned no rows. New properties can take a few days to collect data." />
        </Card>
      )}
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-(--n-text-3)">
        <KeyRound className="h-3.5 w-3.5" /> Read-only access via Google OAuth. In this demo the numbers are invented.
      </p>
    </Page>
  );
}
