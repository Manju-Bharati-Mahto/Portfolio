import { BarChart3, Globe, Settings2 } from "lucide-react";
import { Link, type PageProps } from "../../router";
import { compact, database, dateLabel } from "@/lib/demos/nerveseo-format";
import { dataSources, findProject, linkedGoogleProjects, listJobRows, listProjects, projectGoogle, projectSchedules, projectSummaries, type Schedule } from "@/lib/demos/nerveseo-data";
import type { Project } from "@/lib/demos/nerveseo-projects";
import type { ToolSummary } from "@/lib/demos/nerveseo-projects-summary-types";
import { jobKindLabel, type JobListRow } from "@/lib/demos/nerveseo-reports-kinds";
import { domainCompetitors } from "@/lib/demos/nerveseo-engine";
import { DataSourcesCard, GoogleSnapshotCard } from "../../dashboard/google-snapshot";
import { ProjectMeta, RecentJobsCard } from "../../dashboard/home-widgets";
import { JobsTable } from "../../dashboard/jobs-table";
import { ToolWidget } from "../../dashboard/tool-widget";
import { DomainAvatar, DomainLink } from "../../shared/badges";
import { NotFound } from "../../shell/not-found";
import { Grid, Page, PageHeader } from "../../shell/page";
import { useData } from "../../store";
import { Badge } from "../../ui/badge";
import { ButtonLink } from "../../ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "../../ui/card";
import { TabsNav } from "../../ui/tabs";
import { AddCompetitorButton } from "./add-competitor";
import { ProjectJump } from "./project-jump";
import { ProjectSettings } from "./project-settings";
import { SchedulesTable } from "./schedules-table";

export default function ProjectPage({ params, sp }: PageProps) {
  const data = useData();
  const tab = sp.tab === "settings" || sp.tab === "schedules" ? sp.tab : "overview";
  const project = findProject(data, params.id);
  if (!project) return <NotFound />;

  const info = database(project.country);
  const projects = listProjects(data);
  const jobs = listJobRows(data, { projectId: project.id, limit: tab === "schedules" ? 100 : 6 });
  const schedules = projectSchedules(data, project.id);
  const base = `/projects/${project.id}`;
  const doLink = `/domain-overview?q=${encodeURIComponent(project.domain)}&db=${project.country}`;

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: project.name }]}
        title={
          <span className="inline-flex items-center gap-2.5">
            <DomainAvatar domain={project.domain} size={28} />
            {project.name}
          </span>
        }
        meta={
          <>
            <ProjectMeta project={project} className="text-[13.5px]" />
            <Badge tone="brand">{project.competitors.length} competitors</Badge>
            <span className="text-[13px] text-(--n-text-3)">Created {dateLabel(project.created_at)}</span>
          </>
        }
        actions={
          <>
            {projects.length > 1 && <ProjectJump projects={projects.map((p) => ({ id: p.id, name: p.name, domain: p.domain }))} current={project.id} tab={tab} />}
            <ButtonLink href={doLink}>
              <Globe className="h-4 w-4" /> Domain Overview
            </ButtonLink>
            <ButtonLink href={`/reports/new?template=project&project=${project.id}`}>
              <BarChart3 className="h-4 w-4" /> Create report
            </ButtonLink>
            <ButtonLink href={`${base}?tab=settings`} variant="ghost" size="icon" aria-label="Project settings">
              <Settings2 className="h-4 w-4" />
            </ButtonLink>
          </>
        }
      />
      <TabsNav
        className="mb-4"
        items={[
          { href: base, label: "Overview" },
          { href: `${base}?tab=schedules`, label: "Schedules & jobs", count: schedules.length || undefined },
          { href: `${base}?tab=settings`, label: "Settings" },
        ]}
      />

      {tab === "overview" && <Overview project={project} summaries={projectSummaries(data, project)} jobs={jobs} schedules={schedules} />}

      {tab === "schedules" && (
        <div className="space-y-4">
          <Card>
            <CardHeader title="Recurring schedules" description="Turn a schedule off, change how often it runs, or run it now." />
            <SchedulesTable projectId={project.id} schedules={schedules} />
          </Card>
          <Card className="pt-3">
            <CardHeader title="Jobs for this project" description="Last 100 background jobs" className="pt-0" />
            <JobsTable rows={jobs} showProject={false} exportName={`${project.domain}-jobs`} emptyText="No jobs have run for this project yet." />
          </Card>
        </div>
      )}

      {tab === "settings" && (
        <ProjectSettings
          project={{ id: project.id, name: project.name, domain: project.domain, country: info.code, device: project.device, location: project.location, competitors: project.competitors, brand_terms: project.brand_terms }}
        />
      )}
    </Page>
  );
}

function Overview({ project, summaries, jobs, schedules }: { project: Project; summaries: ToolSummary[]; jobs: JobListRow[]; schedules: Schedule[] }) {
  const data = useData();
  const db = database(project.country).code;
  const google = projectGoogle(data, project);
  const linked = linkedGoogleProjects(data);
  const suggestions = project.competitors.length < 10 ? domainCompetitors(project.domain, db, 8).filter((c) => !project.competitors.includes(c.domain)).slice(0, 3) : [];
  const ready = summaries.filter((s) => s.state !== "empty").length;

  return (
    <>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-semibold text-(--n-text)">Tools</h2>
        <span className="text-[13.5px] text-(--n-text-3)">
          {ready} of {summaries.length} set up
        </span>
      </div>
      <div className="mb-5 grid gap-3 @2xl:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-4">
        {summaries.map((s, i) => (
          <ToolWidget key={`${s.tool}-${i}`} summary={s} />
        ))}
      </div>

      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.55fr_1fr]">
        <GoogleSnapshotCard state={google} projectId={project.id} domain={project.domain} />

        <Card>
          <CardHeader title="Competitors" description={project.competitors.length ? `${project.competitors.length} tracked competitors` : "No competitors added yet"} href={`/projects/${project.id}?tab=settings`} />
          <CardBody>
            {project.competitors.length > 0 ? (
              <ul className="divide-y divide-(--n-border)">
                {[project.domain, ...project.competitors].map((d) => (
                  <li key={d} className="flex items-center justify-between gap-2 py-1.5 text-[14px]">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <DomainLink domain={d} db={db} className={d === project.domain ? "font-semibold" : ""} />
                      {d === project.domain && <Badge tone="brand" className="h-4 px-1 text-[11px]">You</Badge>}
                    </span>
                    <Link href={`/domain-overview?q=${encodeURIComponent(d)}&db=${db}`} className="shrink-0 text-[13px] text-(--n-link) hover:underline">
                      Overview
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-3 text-[13.5px] text-(--n-text-3)">Add the domains you compete with in the project settings. They are used by Position Tracking, Keyword Gap, AI Visibility and reports.</p>
            )}
            {suggestions.length > 0 && (
              <div className={project.competitors.length ? "mt-4 border-t border-(--n-border) pt-3" : ""}>
                <div className="mb-2 text-[13.5px] font-medium text-(--n-text-2)">Suggested competitors</div>
                <ul className="space-y-2">
                  {suggestions.map((c) => (
                    <li key={c.domain} className="flex items-center justify-between gap-2 text-[14px]">
                      <div className="min-w-0">
                        <DomainLink domain={c.domain} db={db} />
                        <div className="text-[12.5px] text-(--n-text-3)">{compact(c.commonKeywords)} common keywords · demo data</div>
                      </div>
                      <AddCompetitorButton projectId={project.id} domain={c.domain} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardBody>
          <CardFooter>
            <Link href={`/keyword-gap?q=${[project.domain, ...project.competitors.slice(0, 4)].join(",")}&db=${db}`} className="text-(--n-link) hover:underline">
              Compare keywords in Keyword Gap →
            </Link>
          </CardFooter>
        </Card>
      </Grid>

      <Grid cols={3} className="mb-4">
        <DataSourcesCard rows={dataSources(linked)} />
        <RecentJobsCard jobs={jobs} title="Recent jobs" showProject={false} />
        <Card>
          <CardHeader title="Schedules" description="Recurring checks for this project" href={`/projects/${project.id}?tab=schedules`} />
          {schedules.length === 0 ? (
            <CardBody>
              <p className="py-5 text-center text-[13.5px] text-(--n-text-3)">No recurring schedules yet. Set up Site Audit or Position Tracking to monitor this site automatically.</p>
            </CardBody>
          ) : (
            <ul className="divide-y divide-(--n-border) border-t border-(--n-border)">
              {schedules.slice(0, 6).map((s) => {
                const k = jobKindLabel(s.kind);
                return (
                  <li key={s.kind} className="flex items-center gap-3 px-4 py-2 text-[14px]">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-(--n-text)">{k.tool}</div>
                      <div className="truncate text-[12.5px] text-(--n-text-3)">
                        {k.action} · {s.cadence}
                      </div>
                    </div>
                    <Badge tone={s.enabled ? "good" : "neutral"}>{s.enabled ? "On" : "Paused"}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
          <CardFooter>
            <Link href={`/projects/${project.id}?tab=schedules`} className="text-(--n-link) hover:underline">
              Manage schedules →
            </Link>
          </CardFooter>
        </Card>
      </Grid>
    </>
  );
}

