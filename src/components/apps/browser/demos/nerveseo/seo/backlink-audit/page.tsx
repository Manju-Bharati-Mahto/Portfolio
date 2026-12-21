import { ArrowRight, Ban, Download, MailX, ShieldAlert, ShieldCheck } from "lucide-react";
import { Link, type PageProps } from "../router";
import type { ReactNode } from "react";
import { AUDIT_JOB, disavowText, effectiveStats, listAuditDomains, listAuditRuns, listOrphanEntries } from "@/lib/demos/nerveseo-backlinks-audit";
import { getAudit } from "@/lib/demos/nerveseo-backlinks-data";
import { MARKER_INFO, POTENTIAL_MIN, TOXIC_MIN, type AuditDomainRow, type AuditRunRow } from "@/lib/demos/nerveseo-backlinks-types";
import { findProject, isActive, latestJob, listProjects, projectSchedules } from "@/lib/demos/nerveseo-data";
import { compact, database, dateTimeLabel, dayLabel, timeAgo } from "@/lib/demos/nerveseo-format";
import { BarChart } from "../charts/bar-chart";
import { TrendChart } from "../charts/trend-chart";
import { ProjectGate } from "../projects/project-gate";
import { ProjectSwitcher } from "../projects/project-switcher";
import { AsBadge, DomainLink } from "../shared/badges";
import { DataSourceBadge } from "../shared/source-badge";
import { Grid, Page, PageHeader } from "../shell/page";
import { useData } from "../store";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { DistributionBar, Gauge } from "../ui/progress";
import { TabsNav } from "../ui/tabs";
import { InfoTip } from "../ui/tooltip";
import { AuditSettingsButton, AuditSetupForm, RunAuditButton } from "../backlinks/audit-controls";
import { DisavowPanel, RemoveTable } from "../backlinks/audit-lists";
import { AuditTable } from "../backlinks/audit-table";
import { JobProgress } from "../backlinks/job-progress";
import { LEVEL_META, MarkerChips, ToxicityScore } from "../backlinks/toxicity";

const BREADCRUMBS = [{ label: "Link building" }, { label: "Backlink Audit", href: "/backlink-audit" }];
const TABS = ["overview", "audit", "remove", "disavow", "history"] as const;
type Tab = (typeof TABS)[number];

function timeUntil(date: string) {
  const ms = new Date(date).getTime() - Date.now();
  if (ms <= 60_000) return "soon";
  const h = Math.round(ms / 3_600_000);
  return h < 24 ? `in ${Math.max(1, h)}h` : `in ${Math.round(h / 24)}d`;
}

function gaugePosition(score: number) {
  if (score < 6) return (score / 6) * 33;
  if (score < 20) return 33 + ((score - 6) / 14) * 33;
  return Math.min(100, 66 + ((score - 20) / 40) * 34);
}

const BUCKETS: { label: string; min: number; max: number }[] = [
  { label: "0–9", min: 0, max: 9 },
  { label: "10–19", min: 10, max: 19 },
  { label: "20–29", min: 20, max: 29 },
  { label: "30–39", min: 30, max: 39 },
  { label: "40–44", min: 40, max: 44 },
  { label: "45–49", min: 45, max: 49 },
  { label: "50–59", min: 50, max: 59 },
  { label: "60–69", min: 60, max: 69 },
  { label: "70–79", min: 70, max: 79 },
  { label: "80–89", min: 80, max: 89 },
  { label: "90–100", min: 90, max: 100 },
];

export default function BacklinkAuditPage({ sp }: PageProps) {
  const data = useData();
  const projects = listProjects(data);
  const project = findProject(data, sp.project);

  if (!project) {
    const status = Object.fromEntries(
      projects.flatMap((p) => {
        const [r] = listAuditRuns(p, getAudit(data, p.id));
        if (!r) return [];
        return [[
          p.id,
          <span key={p.id} className="inline-flex items-center gap-2">
            <span className={LEVEL_META[r.level].ink}>{LEVEL_META[r.level].label} toxic score</span>
            <span className="text-(--n-text-3)">· {r.toxic} toxic · {timeAgo(r.createdAt)}</span>
          </span>,
        ]];
      }),
    );
    return (
      <Page className="overflow-x-clip">
        <PageHeader breadcrumbs={BREADCRUMBS} title="Backlink Audit" description="Find toxic backlinks, reach out to site owners to remove them, and build a disavow file for Google." />
        <ProjectGate projects={projects} basePath="/backlink-audit" title="Backlink Audit" description="Pick the project whose backlink profile you want to audit." status={status} />
      </Page>
    );
  }

  const tabParam = sp.tab ?? "overview";
  const tab: Tab = (TABS as readonly string[]).includes(tabParam) ? (tabParam as Tab) : "overview";
  const audit = getAudit(data, project.id);
  const { settings } = audit;
  const job = latestJob(data, project.id, AUDIT_JOB);
  const running = isActive(job);
  const runs = listAuditRuns(project, audit);
  const latest = runs[0] ?? null;
  const schedule = projectSchedules(data, project.id).find((x) => x.kind === AUDIT_JOB);
  const markerNames = Object.keys(MARKER_INFO).filter((m) => m !== "Not in latest audit");
  const setupValues = { brandTerms: settings?.brandTerms ?? project.brand_terms ?? [], country: settings?.country ?? project.country, weekly: settings?.weekly ?? true };
  const switcher = <ProjectSwitcher projects={projects.map((p) => ({ id: p.id, name: p.name, domain: p.domain }))} current={project.id} />;

  const header = (
    <PageHeader
      breadcrumbs={BREADCRUMBS}
      title="Backlink Audit:"
      subject={project.domain}
      meta={
        <>
          {latest && <DataSourceBadge source="dataforseo" fetchedAt={latest.createdAt} />}
          {latest && <Badge>Last audit {timeAgo(latest.createdAt)}</Badge>}
          {settings && (schedule?.enabled ? <Badge tone="info">Weekly re-audit · next {timeUntil(schedule.next_run_at)}</Badge> : <Badge>Schedule off</Badge>)}
          {settings && (
            <Badge>
              {database(settings.country).flag} {database(settings.country).name}
            </Badge>
          )}
        </>
      }
      actions={
        <>
          {switcher}
          {settings && <AuditSettingsButton projectId={project.id} initial={setupValues} />}
          {(settings || latest) && <RunAuditButton projectId={project.id} disabled={running} />}
        </>
      }
    />
  );

  if (!settings && !latest && !running)
    return (
      <Page className="overflow-x-clip">
        {header}
        <Grid cols={2} className="@4xl:grid-cols-[1.5fr_1fr]">
          <Card>
            <CardHeader title="Set up Backlink Audit" description={`We'll analyze every domain linking to ${project.domain}, score its toxicity and help you clean up.`} />
            <CardBody>
              <AuditSetupForm projectId={project.id} initial={setupValues} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="What the audit checks" description="Each referring domain gets a 0–100 toxicity score from these markers" />
            <CardBody>
              <ul className="space-y-1.5 text-[14px]">
                {markerNames.map((m) => (
                  <li key={m} className="flex items-center gap-1.5 text-(--n-text-2)">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-(--n-text-3)" /> {m} <InfoTip text={MARKER_INFO[m] ?? m} />
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </Grid>
      </Page>
    );

  if (!latest)
    return (
      <Page className="overflow-x-clip">
        {header}
        {job && <JobProgress jobId={job.id} title="Auditing your backlink profile" className="mb-4" />}
        {!running && (
          <Card>
            <EmptyState title="No audit results yet" description="The last audit did not finish. Run it again." action={<RunAuditButton projectId={project.id} />} />
          </Card>
        )}
      </Page>
    );

  const rows = listAuditDomains(project, audit);
  const stats = effectiveStats(rows);
  const listed = [...rows, ...listOrphanEntries(rows, audit)];
  const byList = { remove: listed.filter((r) => r.list === "remove"), disavow: listed.filter((r) => r.list === "disavow"), whitelist: listed.filter((r) => r.list === "whitelist") };
  const review = rows.filter((r) => !r.list && r.toxicity >= POTENTIAL_MIN);
  const base = `/backlink-audit?project=${project.id}`;

  return (
    <Page className="overflow-x-clip">
      {header}
      {running && job && <JobProgress jobId={job.id} title="Re-auditing your backlink profile" className="mb-4" />}

      <Card className="mb-4">
        <div className="grid @4xl:grid-cols-[260px_1fr]">
          <div className="flex flex-col items-center justify-center gap-1 border-b border-(--n-border) px-4 py-4 @4xl:border-r @4xl:border-b-0">
            <div className="flex items-center gap-1 text-[13.5px] text-(--n-text-2)">
              Overall toxic score <InfoTip text="Share of toxic (weighted ×3) and potentially toxic referring domains, excluding whitelisted and disavowed ones. Low < 6, Medium 6–19, High ≥ 20." />
            </div>
            <Gauge value={gaugePosition(stats.score)} color={LEVEL_META[stats.level].color} size={150} label={String(stats.score)} sub="of 100" />
            <div className={`text-[16px] font-semibold ${LEVEL_META[stats.level].ink}`}>{LEVEL_META[stats.level].label}</div>
          </div>
          <MetricStrip className="@2xl:grid-flow-row @2xl:grid-cols-3 @4xl:grid-flow-col @4xl:grid-cols-none">
            <Metric label="Domains analyzed" value={compact(latest.analyzed)} sub={`${compact(latest.backlinks)} backlinks`} />
            <Metric label="Toxic" value={<span className="text-(--n-critical-ink)">{stats.toxic}</span>} delta={runs[1] && runs[1].toxic ? Math.round(((stats.toxic - runs[1].toxic) / runs[1].toxic) * 1000) / 10 : null} upIsGood={false} deltaLabel="vs previous audit" sub={`Score ≥ ${TOXIC_MIN}`} href={`${base}&tab=audit&class=toxic`} />
            <Metric label="Potentially toxic" value={<span className="text-(--n-warning-ink)">{stats.potentially}</span>} sub={`Score ${POTENTIAL_MIN}–${TOXIC_MIN - 1}`} href={`${base}&tab=audit&class=potentially`} />
            <Metric label="Non-toxic" value={<span className="text-(--n-good-ink)">{stats.nonToxic}</span>} sub={`${byList.whitelist.length} whitelisted · ${byList.disavow.length} disavowed`} />
            {runs.length > 1 ? (
              <Metric label="New since previous audit" value={rows.filter((r) => r.isNew).length} sub={latest.newToxic ? `${latest.newToxic} new toxic` : "No new toxic domains"} />
            ) : (
              <Metric label="Audits run" value={runs.length} sub="New domains are flagged from the next audit" />
            )}
          </MetricStrip>
        </div>
      </Card>

      <TabsNav
        className="mb-4"
        items={[
          { href: "/backlink-audit", label: "Overview" },
          { href: "/backlink-audit?tab=audit", label: "Audit", count: review.length || undefined },
          { href: "/backlink-audit?tab=remove", label: "Remove", count: byList.remove.length },
          { href: "/backlink-audit?tab=disavow", label: "Disavow", count: byList.disavow.length },
          { href: "/backlink-audit?tab=history", label: "History", count: runs.length },
        ]}
      />

      {tab === "overview" && <Overview rows={rows} stats={stats} runs={runs} base={base} byList={byList} review={review} projectId={project.id} />}
      {tab === "audit" && (
        <Card>
          <CardHeader title="Referring domains" description="Review each domain: whitelist safe links, ask owners to remove bad ones, or disavow them." />
          <AuditTable projectId={project.id} rows={rows} domain={project.domain} initialClass={sp.class === "toxic" || sp.class === "potentially" || sp.class === "non" ? sp.class : "all"} />
        </Card>
      )}
      {tab === "remove" && (
        <Card>
          <CardHeader title="Remove list" description="Track outreach to site owners asking them to remove links. Emails are copied, never sent automatically." />
          <RemoveTable projectId={project.id} rows={byList.remove} site={{ domain: project.domain, name: project.name }} />
        </Card>
      )}
      {tab === "disavow" && <DisavowPanel projectId={project.id} rows={byList.disavow} fileText={disavowText(project.domain, byList.disavow)} domain={project.domain} />}
      {tab === "history" && <History runs={runs} />}
    </Page>
  );
}

function Overview({
  rows,
  stats,
  runs,
  base,
  byList,
  review,
  projectId,
}: {
  rows: AuditDomainRow[];
  stats: ReturnType<typeof effectiveStats>;
  runs: AuditRunRow[];
  base: string;
  byList: Record<"remove" | "disavow" | "whitelist", AuditDomainRow[]>;
  review: AuditDomainRow[];
  projectId: string;
}) {
  const dist = BUCKETS.map((b) => {
    const n = rows.filter((r) => r.toxicity >= b.min && r.toxicity <= b.max).length;
    const cls = b.min >= TOXIC_MIN ? "toxic" : b.min >= POTENTIAL_MIN ? "potentially" : "non";
    return { label: b.label, non: cls === "non" ? n : 0, potentially: cls === "potentially" ? n : 0, toxic: cls === "toxic" ? n : 0 };
  });
  const markerCounts = new Map<string, number>();
  for (const r of rows) for (const m of r.markers) markerCounts.set(m, (markerCounts.get(m) ?? 0) + 1);
  const markers = [...markerCounts.entries()].sort((a, b) => b[1] - a[1]);
  const maxMarker = markers[0]?.[1] ?? 1;
  const removed = byList.remove.filter((r) => r.status === "removed").length;
  const trend = [...runs].reverse().map((r) => ({ label: dayLabel(r.createdAt), toxic: r.toxic, potentially: r.potentiallyToxic }));
  const toxicToReview = review.filter((r) => r.toxicity >= TOXIC_MIN).length;
  return (
    <>
      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Toxicity score distribution" description="Referring domains by toxicity score" info={`Toxic ≥ ${TOXIC_MIN}; potentially toxic ${POTENTIAL_MIN}–${TOXIC_MIN - 1}; non-toxic below ${POTENTIAL_MIN}.`} />
          <CardBody>
            <BarChart
              data={dist}
              xKey="label"
              stacked
              series={[
                { key: "non", label: "Non-toxic", color: "var(--n-good)" },
                { key: "potentially", label: "Potentially toxic", color: "var(--n-warning)" },
                { key: "toxic", label: "Toxic", color: "var(--n-critical)" },
              ]}
              height={250}
            />
            <DistributionBar
              className="mt-4"
              segments={[
                { label: "Non-toxic", value: stats.nonToxic, color: "var(--n-good)" },
                { label: "Potentially toxic", value: stats.potentially, color: "var(--n-warning)" },
                { label: "Toxic", value: stats.toxic, color: "var(--n-critical)" },
              ]}
              showLegend={false}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Next steps" description="Clean-up workflow" />
          <CardBody className="space-y-2.5">
            <Step icon={<ShieldAlert className="h-4 w-4" />} tone="critical" title={`${review.length} domains to review`} text={`${toxicToReview} toxic and ${review.length - toxicToReview} potentially toxic domains are not reviewed yet.`} href={`${base}&tab=audit&class=${toxicToReview ? "toxic" : "potentially"}`} cta="Review" />
            <Step icon={<MailX className="h-4 w-4" />} tone="warning" title={`${byList.remove.length} in Remove list`} text={byList.remove.length ? `${removed} removed so far. Contact site owners before disavowing.` : "Ask site owners to take down links you can't vouch for."} href={`${base}&tab=remove`} cta="Open" />
            <Step icon={<Ban className="h-4 w-4" />} tone="neutral" title={`${byList.disavow.length} in Disavow list`} text="Download disavow.txt and upload it to Google Search Console." href={`${base}&tab=disavow`} cta="Open" />
            <Step icon={<ShieldCheck className="h-4 w-4" />} tone="good" title={`${byList.whitelist.length} whitelisted`} text="Whitelisted domains are excluded from the toxic score." href={`${base}&tab=audit`} cta="View" />
            {byList.disavow.length > 0 && (
              <Link href={`/api/backlinks/disavow?project=${projectId}`} className="inline-flex items-center gap-1.5 text-[13.5px] text-(--n-link) hover:underline">
                <Download className="h-3.5 w-3.5" /> Download disavow.txt
              </Link>
            )}
          </CardBody>
        </Card>
      </Grid>

      <Grid cols={2} className="mb-4">
        <Card>
          <CardHeader title="Top toxic markers" description="Why domains were flagged (hover for details)" />
          <CardBody>
            {markers.length ? (
              <ul className="space-y-2">
                {markers.slice(0, 10).map(([m, n]) => (
                  <li key={m} className="grid grid-cols-[minmax(0,1fr)_110px_40px] items-center gap-2.5 text-[14px] @2xl:grid-cols-[210px_1fr_48px]">
                    <span className="flex min-w-0 items-center gap-1 text-(--n-text-2)">
                      <span className="truncate">{m}</span> <InfoTip text={MARKER_INFO[m] ?? m} />
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-(--n-surface-3)">
                      <span className="block h-full rounded-full bg-(--n-serious)" style={{ width: `${(n / maxMarker) * 100}%` }} />
                    </span>
                    <span className="tabular-nums text-right font-medium">{n}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-[14px] text-(--n-text-3)">No toxic markers found.</p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Toxic domains trend" description="Per audit run" href={`${base}&tab=history`} />
          <CardBody>
            {trend.length >= 2 ? (
              <TrendChart
                data={trend}
                xKey="label"
                xFormat="raw"
                series={[
                  { key: "toxic", label: "Toxic", color: "var(--n-critical)" },
                  { key: "potentially", label: "Potentially toxic", color: "var(--n-warning)" },
                ]}
                height={230}
              />
            ) : (
              <EmptyState title="Trend builds up over time" description="Each audit adds a point. Re-run the audit after cleaning up, or let the weekly schedule run." className="py-8" />
            )}
          </CardBody>
        </Card>
      </Grid>

      <Card>
        <CardHeader title="Most toxic domains not yet reviewed" href={`${base}&tab=audit&class=toxic`} />
        <CardBody>
          <MiniTable
            empty="Nothing left to review. Nice work."
            columns={[{ header: "Domain" }, { header: "Toxicity" }, { header: "Markers" }, { header: "AS", align: "right" }, { header: "Backlinks", align: "right" }]}
            rows={review.slice(0, 8).map((r) => [
              <DomainLink key="d" domain={r.domain} className="max-w-[220px]" />,
              <ToxicityScore key="t" score={r.toxicity} />,
              <MarkerChips key="m" markers={r.markers} max={2} />,
              <AsBadge key="a" score={r.authorityScore} />,
              compact(r.backlinks),
            ])}
          />
        </CardBody>
        <CardFooter>
          <Link href={`${base}&tab=audit`} className="text-(--n-link) hover:underline">
            Review all referring domains →
          </Link>
        </CardFooter>
      </Card>
    </>
  );
}

function Step({ icon, tone, title, text, href, cta }: { icon: ReactNode; tone: "critical" | "warning" | "neutral" | "good"; title: string; text: string; href: string; cta: string }) {
  const toneCls = { critical: "bg-(--n-critical-soft) text-(--n-critical-ink)", warning: "bg-(--n-warning-soft) text-(--n-warning-ink)", neutral: "bg-(--n-surface-3) text-(--n-text-2)", good: "bg-(--n-good-soft) text-(--n-good-ink)" }[tone];
  return (
    <div className="flex items-start gap-3 rounded-md border border-(--n-border) p-2.5">
      <span className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${toneCls}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-medium text-(--n-text)">{title}</div>
        <div className="text-[13.5px] text-(--n-text-3)">{text}</div>
      </div>
      <ButtonLink href={href} size="sm" variant="ghost">
        {cta} <ArrowRight className="h-3.5 w-3.5" />
      </ButtonLink>
    </div>
  );
}

function History({ runs }: { runs: AuditRunRow[] }) {
  const trend = [...runs].reverse().map((r) => ({ label: dayLabel(r.createdAt), score: r.toxicScore, toxic: r.toxic, potentially: r.potentiallyToxic }));
  return (
    <>
      <Grid cols={2} className="mb-4">
        <Card>
          <CardHeader title="Overall toxic score" description="0–100, per audit" />
          <CardBody>
            {trend.length >= 2 ? <TrendChart data={trend} xKey="label" xFormat="raw" series={[{ key: "score", label: "Toxic score" }]} height={220} /> : <p className="py-10 text-center text-[14px] text-(--n-text-3)">The trend appears after the second audit.</p>}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Toxic domains" description="Per audit" />
          <CardBody>
            {trend.length >= 2 ? (
              <TrendChart
                data={trend}
                xKey="label"
                xFormat="raw"
                series={[
                  { key: "toxic", label: "Toxic", color: "var(--n-critical)" },
                  { key: "potentially", label: "Potentially toxic", color: "var(--n-warning)" },
                ]}
                height={220}
              />
            ) : (
              <p className="py-10 text-center text-[14px] text-(--n-text-3)">The trend appears after the second audit.</p>
            )}
          </CardBody>
        </Card>
      </Grid>
      <Card>
        <CardHeader title="Audit history" description={`${runs.length} audit${runs.length === 1 ? "" : "s"}`} />
        <CardBody>
          <MiniTable
            columns={[{ header: "Date" }, { header: "Trigger" }, { header: "Domains", align: "right" }, { header: "Toxic", align: "right" }, { header: "Potentially", align: "right" }, { header: "New toxic", align: "right" }, { header: "Toxic score", align: "right" }]}
            rows={runs.map((r) => [
              <span key="d" className="whitespace-nowrap">
                {dateTimeLabel(r.createdAt)}
              </span>,
              <Badge key="t" tone={r.trigger === "scheduled" ? "info" : "neutral"}>
                {r.trigger === "scheduled" ? "Weekly schedule" : r.trigger === "setup" ? "Setup" : "Manual"}
              </Badge>,
              compact(r.analyzed),
              <span key="x" className="text-(--n-critical-ink)">
                {r.toxic}
              </span>,
              <span key="p" className="text-(--n-warning-ink)">
                {r.potentiallyToxic}
              </span>,
              r.newToxic ? <Badge key="n" tone="critical">+{r.newToxic}</Badge> : "0",
              <span key="s" className={`font-medium ${LEVEL_META[r.level].ink}`}>
                {r.toxicScore} · {LEVEL_META[r.level].label}
              </span>,
            ])}
          />
        </CardBody>
      </Card>
    </>
  );
}
