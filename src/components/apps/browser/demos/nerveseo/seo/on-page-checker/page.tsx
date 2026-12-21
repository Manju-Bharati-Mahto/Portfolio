import { ArrowRight, FileSearch2, Lightbulb, ListChecks, Radio } from "lucide-react";
import { Link, type PageProps } from "../router";
import { IDEA_LABELS, IDEA_TYPES, benchDemand, priorityScore, type IdeaType } from "@/lib/demos/nerveseo-content-ideas";
import { latestRun, listTargets, MAX_TARGETS, ONPAGE_JOB, gscSuggestions, openIdeas, recentRuns, runIdeas, runResults } from "@/lib/demos/nerveseo-content-data";
import { daysAgo } from "@/lib/demos/nerveseo-projects";
import { findProject, getProjectGoogle, isActive, latestJob, listProjects, projectSchedules } from "@/lib/demos/nerveseo-data";
import { compact, database, dateTimeLabel, dayLabel, displayUrl, timeAgo } from "@/lib/demos/nerveseo-format";
import { BarChart } from "../charts/bar-chart";
import { TrendChart } from "../charts/trend-chart";
import { JobProgress } from "./job-progress";
import { IdeasTable, type IdeaRow } from "./ideas-table";
import { RunButton } from "./run-button";
import { WeeklyToggle } from "./weekly-toggle";
import { type GscSuggestions, TargetsManager } from "./targets-manager";
import { ProjectGate } from "../projects/project-gate";
import { ProjectSwitcher } from "../projects/project-switcher";
import { NeedsGoogle } from "../shared/needs-google";
import { DataSourceBadge } from "../shared/source-badge";
import { useData } from "../store";
import { Grid, Page, PageHeader } from "../shell/page";
import { Badge } from "../ui/badge";
import { Card, CardBody, CardFooter, CardHeader } from "../ui/card";
import { Callout, EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { Bar, DistributionBar } from "../ui/progress";
import { TabsNav } from "../ui/tabs";

const BREADCRUMBS = [{ label: "On page & tech SEO" }, { label: "On Page SEO Checker", href: "/on-page-checker" }];
const DESCRIPTION = "Page-level optimization ideas: each page is fetched live, checked against its target keyword and compared with the real top 10 and your Search Console data when connected.";

function priorityColor(score: number) {
  return score >= 70 ? "var(--n-critical)" : score >= 45 ? "var(--n-serious)" : score >= 25 ? "var(--n-warning)" : "var(--n-good)";
}

export default function OnPageCheckerPage({ sp }: PageProps) {
  const data = useData();
  const projects = listProjects(data);
  const project = findProject(data, sp.project);

  if (!project) {
    return (
      <Page>
        <PageHeader breadcrumbs={BREADCRUMBS} title="On Page SEO Checker" description={DESCRIPTION} />
        <ProjectGate
          projects={projects}
          basePath="/on-page-checker"
          title="On Page SEO Checker"
          description="Pick the site whose pages you want to optimize."
          status={Object.fromEntries(
            projects.flatMap((p) => {
              const r = latestRun(data, p.id);
              if (!r) return [];
              return [[
                p.id,
                <span key={p.id}>
                  <span className="font-medium text-(--n-text)">{runIdeas(data, p, r)}</span> ideas · {r.targets.length} pages · {timeAgo(r.finished_at)}
                </span>,
              ]];
            }),
          )}
        />
        <Grid cols={3} className="mt-4">
          {[
            { icon: <ListChecks className="h-4 w-4" />, title: "1. Choose pages and keywords", text: "Discover pages on your live site, pick them from Search Console, or import a CSV of URL + keyword pairs." },
            { icon: <Radio className="h-4 w-4" />, title: "2. We fetch and benchmark", text: "Each page is fetched for real (robots.txt respected), compared with the crawled Google top 10 (DataForSEO) and your Search Console queries." },
            { icon: <Lightbulb className="h-4 w-4" />, title: "3. Act on prioritized ideas", text: "Strategy, SERP features, semantic, content, technical and UX ideas, ranked by real impressions and position." },
          ].map((s) => (
            <Card key={s.title}>
              <CardBody className="pt-4">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-md bg-(--n-brand-soft) text-(--n-brand-ink)">{s.icon}</div>
                <div className="text-[14.5px] font-semibold">{s.title}</div>
                <p className="mt-1 text-[14px] text-(--n-text-2)">{s.text}</p>
              </CardBody>
            </Card>
          ))}
        </Grid>
      </Page>
    );
  }

  const db = database(project.country).code;
  const targets = listTargets(data, project.id);
  const runs = recentRuns(data, project.id);
  const run = runs[0];
  const last = latestJob(data, project.id, ONPAGE_JOB);
  const job = isActive(last) ? last : null;
  const schedule = projectSchedules(data, project.id).find((s) => s.kind === ONPAGE_JOB);
  const { gscSite } = getProjectGoogle(data, project.id);
  const pairs = gscSuggestions(data, project);
  const gsc: GscSuggestions = pairs ? { status: "ok", rows: pairs, fetchedAt: daysAgo(0, 6) } : { status: "unavailable", reason: `Link a Search Console property to ${project.domain} in Organic Traffic Insights to see page and query suggestions here.` };
  const results = run ? runResults(data, project, run) : [];
  const targetIds = new Set(targets.map((t) => t.id));
  const liveResults = results.filter((r) => targetIds.has(r.target_id));
  const tab = sp.tab ? sp.tab : run ? "overview" : "setup";
  const base = `/on-page-checker?project=${project.id}`;

  const header = (
    <PageHeader
      breadcrumbs={BREADCRUMBS}
      title="On Page SEO Checker:"
      subject={project.domain}
      meta={
        <>
          <DataSourceBadge source="crawler" fetchedAt={run ? (run.finished_at) : undefined} note="page facts fetched from your site" />
          <DataSourceBadge source="dataforseo" note="live top 10, crawled for benchmarks" />
          {gscSite && <DataSourceBadge source="search-console" note={gscSite} />}
          <Badge>
            {database(db).flag} {database(db).name}
          </Badge>
          {run && <span className="text-[13px] text-(--n-text-3)">Last collected {dateTimeLabel(run.finished_at)}</span>}
        </>
      }
      actions={
        <>
          <ProjectSwitcher projects={projects} current={project.id} />
          {targets.length > 0 && <WeeklyToggle projectId={project.id} enabled={!!schedule?.enabled} next={schedule?.next_run_at ? dateTimeLabel(schedule.next_run_at) : null} />}
          <RunButton projectId={project.id} rerun={!!run} disabled={!!job || !targets.length} />
        </>
      }
    />
  );

  const progress = job && (
    <div className="mb-4">
      <JobProgress jobId={job.id} />
    </div>
  );

  const sourcesCard = gscSite ? null : (
    <NeedsGoogle
      className="mb-4"
      projectId={project.id}
      title={`Link Search Console to ${project.domain} for query ideas`}
      shows={["Queries each page gets impressions for but lacks in its title or H1", "Real position, clicks and CTR per page; cannibalization between your pages", "Page + keyword suggestions from your top pages"]}
    />
  );

  const setup = (
    <TargetsManager
      projectId={project.id}
      domain={project.domain}
      max={MAX_TARGETS}
      targets={targets.map((t) => ({ id: t.id, url: t.url, keyword: t.keyword, origin: t.origin }))}
      gsc={gsc}
    />
  );

  if (!run)
    return (
      <Page>
        {header}
        {progress}
        {!job && (
          <Callout tone="info" className="mb-4" title={targets.length ? `${targets.length} page${targets.length === 1 ? "" : "s"} ready` : "Start by adding pages and target keywords"}>
            {targets.length ? "Click “Collect ideas” to fetch the pages and check them against their keywords." : "Discover pages on your live site, pick them from Search Console, or add URL + keyword pairs manually. Up to 50 pairs per project."}
          </Callout>
        )}
        {sourcesCard}
        {setup}
      </Page>
    );

  const rows: IdeaRow[] = liveResults.map((r) => {
    const open = openIdeas(data, r);
    const byType: Partial<Record<IdeaType, number>> = {};
    for (const i of open) byType[i.type] = (byType[i.type] ?? 0) + 1;
    return {
      targetId: r.target_id,
      url: r.url,
      keyword: r.keyword,
      impressions: benchDemand(r.benchmark).impressions,
      position: benchDemand(r.benchmark).position,
      priority: priorityScore(r.benchmark, open),
      total: r.ideas.length,
      open: open.length,
      high: open.filter((i) => i.priority === "high").length,
      byType,
      status: r.page ? null : r.fetch_status ? `HTTP ${r.fetch_status}` : "Not fetched",
    };
  });
  const allOpen = liveResults.flatMap((r) => openIdeas(data, r));
  const totalIdeas = liveResults.reduce((s, r) => s + r.ideas.length, 0);
  const high = allOpen.filter((i) => i.priority === "high").length;
  const optimized = rows.filter((r) => r.high === 0).length;
  const fetched = liveResults.filter((r) => r.page).length;
  const prev = runs[1];
  const before = prev ? runIdeas(data, project, prev) : 0;
  const delta = before ? ((runIdeas(data, project, run) - before) / before) * 100 : null;
  const byType = IDEA_TYPES.map((t) => ({ label: t.label, ideas: allOpen.filter((i) => i.type === t.id).length }));
  const common = [...allOpen.reduce((m, i) => m.set(i.id, (m.get(i.id) ?? 0) + 1), new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const titleFor = (id: string) => IDEA_LABELS[id] ?? allOpen.find((i) => i.id === id)?.title ?? id;
  const top = [...rows].sort((a, b) => b.priority - a.priority).slice(0, 6);
  const live = allOpen.filter((i) => i.source === "live").length;
  const fromSerp = allOpen.filter((i) => i.source === "serp").length;
  const fromGsc = allOpen.filter((i) => i.source === "gsc").length;
  const trend = [...runs].reverse().map((r) => ({ date: dayLabel(r.finished_at), ideas: runIdeas(data, project, r) }));
  const stale = targets.length !== liveResults.length;

  return (
    <Page>
      {header}
      {progress}
      {stale && !job && (
        <Callout tone="info" className="mb-4" action={<RunButton projectId={project.id} rerun size="sm" variant="secondary" />}>
          Your page list changed since the last collection ({targets.length} pages now, {liveResults.length} with ideas). Recollect to update.
        </Callout>
      )}
      <TabsNav
        className="mb-4"
        items={[
          { href: base, label: "Overview" },
          { href: `${base}&tab=ideas`, label: "Optimization ideas", count: allOpen.length },
          { href: `${base}&tab=setup`, label: "Pages & keywords", count: targets.length },
        ]}
      />

      {tab !== "setup" && sourcesCard}
      {tab === "setup" ? (
        <>
          {sourcesCard}
          {setup}
        </>
      ) : tab === "ideas" ? (
        <Card>
          <CardHeader title="Optimization ideas by page" description="Open ideas per page and category. Sort by priority to see where to start." />
          <IdeasTable rows={rows} projectId={project.id} domain={project.domain} />
        </Card>
      ) : (
        <>
          <Card className="mb-4">
            <MetricStrip>
              <Metric label="Total ideas" value={compact(allOpen.length)} delta={delta} deltaLabel="vs previous check" upIsGood={false} sub={`${totalIdeas - allOpen.length} marked done`} href={`${base}&tab=ideas`} />
              <Metric label="High priority" value={high} sub="Ideas with the biggest impact" />
              <Metric label="Pages checked" value={`${fetched} / ${liveResults.length}`} sub={fetched < liveResults.length ? `${liveResults.length - fetched} could not be fetched` : "All fetched live"} />
              <Metric label="Pages optimized" value={`${optimized} / ${rows.length}`} info="Pages with no open high-priority ideas." sub="No open high-priority ideas" />
              <Metric label="Ideas from your pages" value={`${allOpen.length ? Math.round((live / allOpen.length) * 100) : 0}%`} sub={`${live} page · ${fromSerp} top 10 · ${fromGsc} Search Console`} />
            </MetricStrip>
          </Card>

          <Grid cols={2} className="mb-4 @4xl:grid-cols-[1fr_1.25fr]">
            <Card>
              <CardHeader title="Ideas by type" description="Open ideas across all pages" />
              <CardBody>
                <BarChart data={byType} xKey="label" series={[{ key: "ideas", label: "Ideas" }]} layout="bars" categoryWidth={112} valueLabels height={250} />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Top pages to optimize" description="Highest priority first: real impressions and position plus open high-priority ideas" href={`${base}&tab=ideas`} />
              <CardBody>
                <MiniTable
                  columns={[{ header: "Page · keyword" }, { header: "Priority", className: "w-32" }, { header: "Ideas", align: "right" }, { header: "Impr. (28d)", align: "right" }]}
                  rows={top.map((r) => [
                    <Link key="u" href={`/on-page-checker/${r.targetId}?project=${project.id}`} className="group block max-w-[170px] min-w-0 @2xl:max-w-[300px]">
                      <span className="block truncate text-(--n-link) group-hover:underline" title={r.url}>
                        {displayUrl(r.url)}
                      </span>
                      <span className="block truncate text-[13px] text-(--n-text-3)">{r.keyword}</span>
                    </Link>,
                    <div key="p" className="flex items-center gap-2">
                      <Bar value={r.priority} color={priorityColor(r.priority)} className="w-16" />
                      <span className="tabular-nums text-[13.5px] font-medium">{r.priority}</span>
                    </div>,
                    <span key="i" className="tabular-nums">
                      {r.open}
                      {r.high > 0 && <span className="ml-1 text-[12.5px] text-(--n-critical-ink)">({r.high} high)</span>}
                    </span>,
                    r.impressions == null ? <span key="v" className="text-(--n-text-3)">n/a</span> : compact(r.impressions),
                  ])}
                />
              </CardBody>
              <CardFooter>
                <Link href={`${base}&tab=ideas`} className="inline-flex items-center gap-1 text-(--n-link) hover:underline">
                  All {rows.length} pages <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardFooter>
            </Card>
          </Grid>

          <Grid cols={2} className="mb-4">
            <Card>
              <CardHeader title="Most common ideas" description="How many pages each idea applies to" />
              <CardBody>
                {common.length ? (
                  <ul className="space-y-2.5">
                    {common.map(([id, n]) => (
                      <li key={id} className="grid grid-cols-[1fr_110px_36px] items-center gap-3 text-[14px]">
                        <span className="truncate text-(--n-text-2)" title={titleFor(id)}>
                          {titleFor(id)}
                        </span>
                        <Bar value={n} max={rows.length} />
                        <span className="tabular-nums text-right font-medium">{n}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState icon={<FileSearch2 className="h-5 w-5" />} title="No open ideas" description="Every idea is marked done. Recollect ideas to re-check your pages." />
                )}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Where the ideas come from" info="Page ideas come from the HTML we fetched from your site; top-10 ideas from the live Google results crawled for comparison (DataForSEO); Search Console ideas from your own query data." />
              <CardBody>
                <DistributionBar
                  segments={[
                    { label: "Your live page", value: live, color: "var(--n-series-3)" },
                    { label: "Top-10 benchmark", value: fromSerp, color: "var(--n-series-1)" },
                    { label: "Search Console", value: fromGsc, color: "var(--n-series-2)" },
                  ]}
                  format={(v, s) => `${v} · ${s.toFixed(0)}%`}
                />
                {trend.length >= 2 ? (
                  <div className="mt-5 border-t border-(--n-border) pt-4">
                    <div className="mb-2 text-[13.5px] font-medium text-(--n-text-2)">Ideas per check</div>
                    <TrendChart data={trend} xKey="date" xFormat="raw" series={[{ key: "ideas", label: "Ideas" }]} height={140} yFormat="number" />
                  </div>
                ) : (
                  <p className="mt-5 border-t border-(--n-border) pt-4 text-[13.5px] text-(--n-text-3)">Recollect ideas after you update pages to track progress over time.</p>
                )}
              </CardBody>
            </Card>
          </Grid>
        </>
      )}
      <p className="mt-6 text-[13px] text-(--n-text-3)">
        Page facts (title, headings, text, images, links, schema, indexability) are measured from a live fetch. Benchmarks come from the live Google top 10 (DataForSEO), each page crawled with robots.txt respected.{gscSite ? " Query, position and click data come from Search Console (last 28 days)." : ""}
      </p>
    </Page>
  );
}
