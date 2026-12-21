import { FolderKanban } from "lucide-react";
import { jobCounts, listProjects, projectSummaries, scheduleCounts } from "@/lib/demos/nerveseo-data";
import { useData } from "../store";
import { widgetTool } from "../dashboard/tool-widget";
import { NewProjectButton } from "./project-form";
import { Page, PageHeader } from "../shell/page";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { ProjectsTable, type ProjectRow } from "./projects-table";

export default function ProjectsPage() {
  const data = useData();
  const projects = listProjects(data);
  const summaries = projects.map((p) => projectSummaries(data, p));
  const [jobs, schedules] = [jobCounts(data), scheduleCounts(data)];

  const width = Math.max(0, ...summaries.map((s) => s.length));
  const tools = Array.from({ length: width }, (_, index) => {
    const sample = summaries.map((s) => s[index]).find((s) => s && s.state !== "error");
    return { index, label: sample ? widgetTool(sample).label : "Tool" };
  });
  const rows: ProjectRow[] = projects.map((p, i) => ({
    id: p.id,
    name: p.name,
    domain: p.domain,
    country: p.country,
    device: p.device,
    location: p.location,
    competitors: p.competitors.length,
    created_at: p.created_at,
    summaries: summaries[i],
  }));
  const all = summaries.flat();
  const configured = all.filter((s) => s.state !== "empty").length;

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Home", href: "/dashboard" }, { label: "Projects" }]}
        title="Projects"
        description="Every website you monitor, with the status of each tool at a glance."
        actions={<NewProjectButton />}
      />
      {projects.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No projects yet"
            description="Create a project for your website to run Site Audit, Position Tracking, Backlink Audit, AI Visibility and more, all from one dashboard."
            action={<NewProjectButton />}
          />
        </Card>
      ) : (
        <>
          <Card className="mb-4">
            <MetricStrip>
              <Metric label="Projects" value={projects.length} sub={`${projects.reduce((s, p) => s + p.competitors.length, 0)} competitors tracked`} />
              <Metric label="Tools set up" value={`${configured} / ${all.length}`} sub="Across all projects" info="Tool widgets that are configured (ready, running or with an error)." />
              <Metric label="Jobs running" value={jobs.running + jobs.queued} sub={`${jobs.done24h} finished · ${jobs.failed24h} failed in 24h`} href="/activity" />
              <Metric label="Active schedules" value={schedules.enabled} sub={`${schedules.total} schedule${schedules.total === 1 ? "" : "s"} in total`} />
            </MetricStrip>
          </Card>
          <Card className="pt-3">
            <ProjectsTable rows={rows} tools={tools} />
          </Card>
        </>
      )}
    </Page>
  );
}
