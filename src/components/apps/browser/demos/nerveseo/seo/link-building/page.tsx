import { ArrowRight, Crosshair, Link2, Mail, Search } from "lucide-react";
import { Link, type PageProps } from "../router";
import type { ReactNode } from "react";
import { demoCompetitors } from "@/lib/demos/nerveseo-backlinks-analytics";
import { getLinkBuilding } from "@/lib/demos/nerveseo-backlinks-data";
import { findProspects, linkBuildingCounts, VERIFY_JOB } from "@/lib/demos/nerveseo-backlinks-link-building";
import { DEFAULT_TEMPLATE, OUTREACH_LABELS, OUTREACH_STATUSES } from "@/lib/demos/nerveseo-backlinks-types";
import { gscSuggestions } from "@/lib/demos/nerveseo-content-data";
import { findProject, isActive, latestJob, listProjects, projectSchedules } from "@/lib/demos/nerveseo-data";
import { compact, database, displayUrl, timeAgo } from "@/lib/demos/nerveseo-format";
import { BarChart } from "../charts/bar-chart";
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
import { DistributionBar } from "../ui/progress";
import { TabsNav } from "../ui/tabs";
import { ShareList, Stars } from "../backlinks/bits";
import { JobProgress } from "../backlinks/job-progress";
import { LinkStatusBadge, MonitorTable, MonitorToolbar } from "../backlinks/lb-monitor";
import { PipelineTable, TemplateEditor } from "../backlinks/lb-pipeline";
import { ProspectsTable } from "../backlinks/lb-prospects";
import { LbSettingsButton, LbSetupForm } from "../backlinks/lb-setup";

const BREADCRUMBS = [{ label: "Link building" }, { label: "Link Building Tool", href: "/link-building" }];
const TABS = ["overview", "prospects", "in-progress", "monitor"] as const;
type Tab = (typeof TABS)[number];

function timeUntil(date: string) {
  const ms = new Date(date).getTime() - Date.now();
  if (ms <= 60_000) return "soon";
  const h = Math.round(ms / 3_600_000);
  return h < 24 ? `in ${Math.max(1, h)}h` : `in ${Math.round(h / 24)}d`;
}

export default function LinkBuildingPage({ sp }: PageProps) {
  const data = useData();
  const projects = listProjects(data);
  const project = findProject(data, sp.project);

  if (!project) {
    const status = Object.fromEntries(
      projects.flatMap((p) => {
        const state = getLinkBuilding(data, p.id);
        if (!state.settings) return [];
        const c = linkBuildingCounts(state);
        return [[p.id, <span key={p.id} className="text-(--n-text-2)">{c.inProgress} in progress · {c.links.active} active links</span>]];
      }),
    );
    return (
      <Page className="overflow-x-clip">
        <PageHeader breadcrumbs={BREADCRUMBS} title="Link Building Tool" description="Find link prospects from your competitors' backlinks and your target keywords, run outreach and monitor the links you earn." />
        <ProjectGate projects={projects} basePath="/link-building" title="the Link Building Tool" description="Pick the project you want to build links for." status={status} />
      </Page>
    );
  }

  const db = database(project.country).code;
  const tabParam = sp.tab ?? "overview";
  const tab: Tab = (TABS as readonly string[]).includes(tabParam) ? (tabParam as Tab) : "overview";
  const state = getLinkBuilding(data, project.id);
  const { settings, pipeline, links } = state;
  const switcher = <ProjectSwitcher projects={projects.map((p) => ({ id: p.id, name: p.name, domain: p.domain }))} current={project.id} />;

  const suggested = demoCompetitors(project.domain).slice(0, 8).map((c) => c.domain);
  const competitorOptions = [
    ...project.competitors.map((d) => ({ domain: d, note: "Project competitor" })),
    ...suggested.filter((d) => !project.competitors.includes(d)).map((d) => ({ domain: d, note: "Backlink competitor" })),
  ];
  const brand = project.domain.split(".")[0];
  const keywordSuggestions = [...new Set((gscSuggestions(data, project, 60) ?? []).map((p) => p.keyword).filter((k) => !k.includes(brand)))].slice(0, 12);
  const setupProps = {
    projectId: project.id,
    initialKeywords: settings?.keywords ?? [],
    initialCompetitors: settings?.competitors ?? project.competitors.slice(0, 10),
    competitorOptions,
    keywordSuggestions,
  };

  if (!settings)
    return (
      <Page className="overflow-x-clip">
        <PageHeader breadcrumbs={BREADCRUMBS} title="Link Building Tool:" subject={project.domain} meta={<DataSourceBadge source="dataforseo" />} actions={switcher} />
        <Grid cols={2} className="@4xl:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardHeader title="Set up link building" description="Tell us what you want to rank for and who you compete with. We'll find sites likely to link to you." />
            <CardBody>
              <LbSetupForm {...setupProps} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="How it works" />
            <CardBody>
              <ol className="space-y-3 text-[14px]">
                <HowStep icon={<Search className="h-4 w-4" />} title="Find prospects" text="Sites that link to your competitors but not to you, and sites ranking for your keywords – rated 1–5 stars." />
                <HowStep icon={<Mail className="h-4 w-4" />} title="Run outreach" text="Move good prospects to In progress, write a template with merge fields and copy personalized emails." />
                <HowStep icon={<Link2 className="h-4 w-4" />} title="Monitor links" text="Add the URLs of links you earn. We crawl each page daily and alert you if a link disappears." />
              </ol>
            </CardBody>
          </Card>
        </Grid>
      </Page>
    );

  const job = latestJob(data, project.id, VERIFY_JOB);
  const schedule = projectSchedules(data, project.id).find((x) => x.kind === VERIFY_JOB);
  const acted = new Set(pipeline.map((p) => p.domain));
  const prospects = findProspects(project, settings).filter((p) => !acted.has(p.domain));
  const inProgress = pipeline.filter((p) => p.state === "in_progress");
  const rejected = pipeline.filter((p) => p.state === "rejected");
  const running = isActive(job);
  const { byStatus, links: linkCounts, lastCheck } = linkBuildingCounts(state);
  const base = `/link-building?project=${project.id}`;

  return (
    <Page className="overflow-x-clip">
      <PageHeader
        breadcrumbs={BREADCRUMBS}
        title="Link Building Tool:"
        subject={project.domain}
        meta={
          <>
            {tab === "monitor" ? (
              <DataSourceBadge source="crawler" fetchedAt={lastCheck ?? undefined} note="Links verified by crawling the source pages" />
            ) : tab === "in-progress" ? (
              <DataSourceBadge source="user" note="your outreach pipeline" />
            ) : (
              <DataSourceBadge source="dataforseo" />
            )}
            <Badge>
              {settings.keywords.length} keyword{settings.keywords.length === 1 ? "" : "s"}
            </Badge>
            <Badge>
              {settings.competitors.length} competitor{settings.competitors.length === 1 ? "" : "s"}
            </Badge>
            {schedule?.enabled && <Badge tone="info">Daily link checks · next {timeUntil(schedule.next_run_at)}</Badge>}
          </>
        }
        actions={
          <>
            {switcher}
            <LbSettingsButton {...setupProps} />
          </>
        }
      />

      <Card className="mb-4">
        <MetricStrip className="@2xl:grid-flow-row @2xl:grid-cols-3 @4xl:grid-flow-col @4xl:grid-cols-none">
          <Metric label="Prospects" value={compact(prospects.length)} sub={`${prospects.filter((p) => p.rating >= 4).length} rated 4★ or more`} href={`${base}&tab=prospects`} />
          <Metric label="In progress" value={inProgress.length} sub={`${byStatus.to_contact} to contact`} href={`${base}&tab=in-progress`} />
          <Metric label="Emails sent" value={byStatus.sent + byStatus.replied + byStatus.acquired} sub={`${byStatus.replied + byStatus.acquired} replied`} />
          <Metric label="Links acquired" value={<span className="text-(--n-good-ink)">{byStatus.acquired}</span>} sub={`${byStatus.rejected} declined`} />
          <Metric label="Active links" value={linkCounts.active} sub={lastCheck ? `Verified ${timeAgo(lastCheck)}` : "Not checked yet"} href={`${base}&tab=monitor`} />
          <Metric label="Lost links" value={<span className={linkCounts.lost ? "text-(--n-critical-ink)" : undefined}>{linkCounts.lost}</span>} sub={`${linkCounts.unknown} unknown`} href={`${base}&tab=monitor`} />
        </MetricStrip>
      </Card>

      <TabsNav
        className="mb-4"
        items={[
          { href: "/link-building", label: "Overview" },
          { href: "/link-building?tab=prospects", label: "Prospects", count: prospects.length },
          { href: "/link-building?tab=in-progress", label: "In progress", count: inProgress.length },
          { href: "/link-building?tab=monitor", label: "Monitor", count: links.length },
        ]}
      />

      {tab === "overview" && (
        <>
          <Grid cols={2} className="mb-4">
            <Card>
              <CardHeader title="Outreach pipeline" description="Prospects in progress by status" href={`${base}&tab=in-progress`} />
              <CardBody>
                {inProgress.length ? (
                  <ShareList items={OUTREACH_STATUSES.map((st) => ({ key: st, label: OUTREACH_LABELS[st], value: byStatus[st], share: (byStatus[st] / inProgress.length) * 100 }))} format={compact} labelWidth="w-28" />
                ) : (
                  <EmptyState icon={<Crosshair className="h-5 w-5" />} title="No outreach yet" description="Move your best prospects to In progress to start building the pipeline." action={<ButtonLink href={`${base}&tab=prospects`} size="sm" variant="primary">Browse prospects</ButtonLink>} className="py-6" />
                )}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Prospects by rating" description={`${compact(prospects.length)} prospects not yet reviewed`} href={`${base}&tab=prospects`} />
              <CardBody>
                <BarChart data={[5, 4, 3, 2, 1].map((r) => ({ rating: `${r}★`, prospects: prospects.filter((p) => p.rating === r).length }))} xKey="rating" valueLabels series={[{ key: "prospects", label: "Prospects", color: "var(--n-series-4)" }]} height={210} />
              </CardBody>
            </Card>
          </Grid>
          <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.5fr_1fr]">
            <Card>
              <CardHeader title="Top prospects" description="Highest rated sites to contact next" href={`${base}&tab=prospects`} />
              <CardBody>
                <MiniTable
                  empty="No prospects found. Add more keywords or competitors in Settings."
                  columns={[{ header: "Prospect" }, { header: "Rating" }, { header: "AS", align: "right" }, { header: "Why" }]}
                  rows={prospects.slice(0, 8).map((p) => [
                    <DomainLink key="d" domain={p.domain} db={db} className="max-w-[200px]" />,
                    <Stars key="s" value={p.rating} reason={p.reason} size={12} />,
                    <AsBadge key="a" score={p.authorityScore} />,
                    <span key="w" className="block max-w-[320px] truncate text-[13px] text-(--n-text-3)" title={p.reason}>
                      {p.reason}
                    </span>,
                  ])}
                />
              </CardBody>
              <CardFooter>
                <Link href={`${base}&tab=prospects`} className="text-(--n-link) hover:underline">
                  View all prospects →
                </Link>
              </CardFooter>
            </Card>
            <Card>
              <CardHeader title="Where prospects come from" info="Prospects can link to several competitors and rank for your keywords at the same time." />
              <CardBody>
                <DistributionBar
                  segments={[
                    { label: "Link to competitors", value: prospects.filter((p) => p.source === "competitors").length, color: "var(--n-series-1)" },
                    { label: "Rank for your keywords", value: prospects.filter((p) => p.source === "keywords").length, color: "var(--n-series-2)" },
                    { label: "Both", value: prospects.filter((p) => p.source === "both").length, color: "var(--n-series-3)" },
                  ]}
                  format={(v) => compact(v)}
                />
                {settings.competitors.length > 0 && (
                  <div className="mt-4 border-t border-(--n-border) pt-3">
                    <div className="mb-2 text-[13.5px] font-medium text-(--n-text-2)">Prospects linking to each competitor</div>
                    <ShareList
                      items={settings.competitors.map((c) => {
                        const n = prospects.filter((p) => p.competitors.includes(c)).length;
                        return { key: c, label: c, value: n, share: prospects.length ? (n / prospects.length) * 100 : 0 };
                      })}
                      format={compact}
                      labelWidth="w-36"
                    />
                  </div>
                )}
              </CardBody>
            </Card>
          </Grid>
          <Card>
            <CardHeader title="Monitored links" description="Latest verification results (live crawl)" href={`${base}&tab=monitor`} actions={<ButtonLink href={`${base}&tab=monitor`} size="sm" variant="ghost">Monitor <ArrowRight className="h-3.5 w-3.5" /></ButtonLink>} />
            <CardBody>
              <MiniTable
                empty="No monitored links yet. When you acquire a link, add its page URL in the Monitor tab."
                columns={[{ header: "Status" }, { header: "Source page" }, { header: "Anchor" }, { header: "Last checked", align: "right" }]}
                rows={links.slice(0, 6).map((l) => [
                  <LinkStatusBadge key="s" status={l.status} />,
                  <Link key="u" href={l.sourceUrl} className="block max-w-[360px] truncate text-(--n-link) hover:underline">
                    {displayUrl(l.sourceUrl)}
                  </Link>,
                  <span key="a" className="block max-w-[220px] truncate text-(--n-text-2)">
                    {l.anchor || "–"}
                  </span>,
                  l.lastCheckedAt ? timeAgo(l.lastCheckedAt) : "Pending",
                ])}
              />
            </CardBody>
          </Card>
        </>
      )}

      {tab === "prospects" && (
        <Card>
          <CardHeader title="Prospects" description={`From ${settings.competitors.length} competitors' referring domains and the live top 30 results for ${settings.keywords.length} keywords; excludes sites already linking to ${project.domain}.`} />
          <ProspectsTable projectId={project.id} prospects={prospects} rejected={rejected} competitorCount={settings.competitors.length} db={db} domain={project.domain} />
        </Card>
      )}

      {tab === "in-progress" && (
        <>
          <Card className="mb-4">
            <CardHeader title="Outreach" description="Track each prospect from first contact to acquired link. Emails are composed here and sent from your own mail app." />
            <PipelineTable projectId={project.id} rows={inProgress} template={{ subject: settings.templateSubject || DEFAULT_TEMPLATE.subject, body: settings.templateBody || DEFAULT_TEMPLATE.body, senderName: settings.senderName }} ourSite={project.domain} monitored={links.map((l) => l.prospectDomain ?? "").filter(Boolean)} />
          </Card>
          <TemplateEditor projectId={project.id} initial={{ subject: settings.templateSubject, body: settings.templateBody, senderName: settings.senderName }} ourSite={project.domain} />
        </>
      )}

      {tab === "monitor" && (
        <>
          {running && job && <JobProgress jobId={job.id} title="Verifying links" className="mb-4" />}
          <Card>
            <CardHeader
              title="Monitored links"
              description={`Each source page is crawled (robots.txt respected) to confirm it still links to ${project.domain}.${schedule?.enabled ? ` Checked daily – next ${timeUntil(schedule.next_run_at)}.` : ""}`}
              actions={<MonitorToolbar projectId={project.id} prospects={inProgress.map((p) => p.domain)} running={running} count={links.length} />}
            />
            <MonitorTable projectId={project.id} rows={links} domain={project.domain} running={running} />
          </Card>
        </>
      )}
    </Page>
  );
}

function HowStep({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-(--n-brand-soft) text-(--n-brand-ink)">{icon}</span>
      <span>
        <span className="block font-medium text-(--n-text)">{title}</span>
        <span className="text-(--n-text-2)">{text}</span>
      </span>
    </li>
  );
}
