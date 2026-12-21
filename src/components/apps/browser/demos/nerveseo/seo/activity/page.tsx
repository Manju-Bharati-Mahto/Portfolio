import { Database, History, Plug } from "lucide-react";
import { Link } from "../router";
import { money } from "@/lib/demos/nerveseo-format";
import { dailySpend, jobCounts, jobModules, listJobRows, listProjects, monthlySpend, spendByEndpoint } from "@/lib/demos/nerveseo-data";
import type { PageProps } from "../router";
import { integrations } from "../settings/integrations";
import { useData } from "../store";
import { JOB_STATUS } from "@/lib/demos/nerveseo-reports-kinds";
import { BarChart } from "../charts/bar-chart";
import { JobsTable } from "../dashboard/jobs-table";
import { Grid, Page, PageHeader } from "../shell/page";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { Bar } from "../ui/progress";
import { TabsNav } from "../ui/tabs";
import { ActivityFilters } from "./activity-filters";
import { UsageTable } from "./usage-table";

/** Answers kept so the same question is not paid for twice. */
const CACHE = [
  { source: "dataforseo", entries: 1284, fresh: 962 },
  { source: "pagespeed", entries: 148, fresh: 37 },
  { source: "search-console", entries: 96, fresh: 12 },
  { source: "google-autocomplete", entries: 412, fresh: 188 },
];

export default function ActivityPage({ sp }: PageProps) {
  const tab = sp.tab === "usage" ? "usage" : "jobs";
  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Monitoring & reports" }, { label: "Activity" }]}
        title="Activity"
        description="Background jobs across all tools and your paid data usage."
      />
      <TabsNav
        className="mb-4"
        items={[
          { href: "/activity", label: "Jobs" },
          { href: "/activity?tab=usage", label: "Data usage" },
        ]}
      />
      {tab === "jobs" ? <JobsTab sp={sp} /> : <UsageTab />}
    </Page>
  );
}

function JobsTab({ sp }: Pick<PageProps, "sp">) {
  const data = useData();
  const filters = { status: sp.status && sp.status in JOB_STATUS ? sp.status : null, module: sp.tool ?? null, projectId: sp.project ?? null, limit: 300 };
  const rows = listJobRows(data, filters);
  const [counts, modules, projects] = [jobCounts(data), jobModules(data), listProjects(data)];
  const filtered = !!(filters.status || filters.module || filters.projectId);
  return (
    <>
      <Card className="mb-4">
        <MetricStrip>
          <Metric label="Running" value={counts.running} sub="Right now" />
          <Metric label="Queued" value={counts.queued} sub="Waiting for a worker slot" />
          <Metric label="Finished (24h)" value={counts.done24h} />
          <Metric label="Failed (24h)" value={counts.failed24h} sub={counts.failed24h ? "Retry from the table below" : "All good"} />
          <Metric label="All jobs" value={counts.total} sub="Kept for your account" />
        </MetricStrip>
      </Card>
      <Card className="pt-3">
        <CardHeader title="Background jobs" description={filtered ? `${rows.length} matching jobs` : `Latest ${rows.length} jobs · progress updates live while jobs run`} className="pt-0" />
        {counts.total > 0 && <ActivityFilters modules={modules} projects={projects.map((p) => ({ id: p.id, name: p.name }))} />}
        {counts.total === 0 ? (
          <div className="border-t border-(--n-border)">
            <EmptyState
              icon={<History className="h-5 w-5" />}
              title="No background jobs yet"
              description="Site audits, rank checks, backlink audits, map scans and exports run in the background. Start one from a tool and follow its progress here."
              action={
                <ButtonLink href="/site-audit" variant="primary">
                  <span className="inline-flex items-center gap-1.5 text-white">Run a Site Audit</span>
                </ButtonLink>
              }
            />
          </div>
        ) : (
          <JobsTable rows={rows} />
        )}
      </Card>
    </>
  );
}

function UsageTab() {
  const data = useData();
  const [spend, days, endpoints, budget, events] = [monthlySpend(data), dailySpend(data), spendByEndpoint(data), data.budget, data.usage];
  const used = budget ? Math.min(100, (spend / budget) * 100) : 0;
  const month = new Date().toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const calls = days.reduce((s, d) => s + d.calls, 0);
  const actual = days.reduce((s, d) => s + d.actual, 0);
  const providers = integrations();
  return (
    <>
      <Card className="mb-4">
        <MetricStrip>
          <Metric label={`Spend in ${month}`} value={money(spend)} sub="Reserved against your budget" />
          <Metric label="Monthly budget" value={money(budget)} sub={<Link href="/settings?tab=budget" className="hover:underline">Change in Settings</Link>} />
          <Metric label="Remaining" value={money(Math.max(0, budget - spend))} sub={`${(100 - used).toFixed(0)}% left`} />
          <Metric label="Paid API calls" value={calls.toLocaleString()} sub={`${money(actual)} actually charged`} />
        </MetricStrip>
        <div className="border-t border-(--n-border) px-4 py-3">
          <div className="mb-1.5 flex justify-between text-[13px] text-(--n-text-2)">
            <span>{used.toFixed(1)}% of your monthly budget used</span>
            <span className="text-(--n-text-3)">Deployment-wide: {money(spend)} of {money(budget)}</span>
          </div>
          <Bar value={used} color={used > 90 ? "var(--n-critical)" : used > 70 ? "var(--n-warning)" : "var(--n-brand)"} className="h-2" />
        </div>
      </Card>

      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Daily spend" description={`Reserved cost per day in ${month} (USD)`} />
          <CardBody>
            <BarChart data={days.map((d) => ({ day: d.day, reserved: Math.round(d.reserved * 100) / 100 }))} xKey="day" xFormat="day" yFormat="money" series={[{ key: "reserved", label: "Reserved" }]} height={220} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Spend by endpoint" description="This month" />
          <CardBody>
            <MiniTable
              empty="No paid calls this month."
              columns={[{ header: "Endpoint" }, { header: "Calls", align: "right" }, { header: "Reserved", align: "right" }]}
              rows={endpoints.map((e) => [<span key="e" className="block max-w-[220px] truncate font-mono text-[13px]" title={e.endpoint}>{e.endpoint}</span>, e.calls, money(e.reserved)])}
            />
          </CardBody>
        </Card>
      </Grid>

      <Card className="mb-4 pt-3">
        <CardHeader title="Usage events" description="Every paid call with its reservation and the cost the provider reported" className="pt-0" />
        <UsageTable rows={events} />
      </Card>

      <Grid cols={2}>
        <Card>
          <CardHeader title="Provider status" description="Connections your admin has set up" href="/settings?tab=integrations" />
          <ul className="divide-y divide-(--n-border) border-t border-(--n-border)">
            {providers.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-[14px]">
                <Plug className="h-4 w-4 shrink-0 text-(--n-text-3)" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-(--n-text)">{p.name}</div>
                  <div className="truncate text-[13px] text-(--n-text-3)">{p.powers.join(" · ")}</div>
                </div>
                <Badge tone={p.status === "connected" || p.status === "enabled" ? "good" : p.status === "disabled" ? "neutral" : "warning"}>{p.statusLabel.split(" – ")[0]}</Badge>
              </li>
            ))}
          </ul>
          <CardFooter>
            <Link href="/settings?tab=integrations" className="text-(--n-link) hover:underline">
              Manage integrations →
            </Link>
          </CardFooter>
        </Card>
        <Card>
          <CardHeader title="Response cache" description="Provider responses reused instead of paying twice (all users)" />
          <CardBody>
              <MiniTable
                columns={[{ header: "Source" }, { header: "Cached responses", align: "right" }, { header: "Still fresh", align: "right" }]}
                rows={CACHE.map((c) => [
                  <span key="s" className="inline-flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-(--n-text-3)" />
                    {c.source}
                  </span>,
                  c.entries.toLocaleString(),
                  c.fresh.toLocaleString(),
                ])}
              />
          </CardBody>
        </Card>
      </Grid>
    </>
  );
}
