import type { PageProps } from "../router";
import { CalendarClock, MapPin, Monitor, MonitorSmartphone, Smartphone, Target } from "lucide-react";
import { database } from "@/lib/demos/nerveseo-format";
import { timeAgo } from "@/lib/demos/nerveseo-format";
import { domainCompetitors } from "@/lib/demos/nerveseo-engine";
import { findProject, isActive, latestJob, listProjects } from "@/lib/demos/nerveseo-data";
import { campaignStatus, getCampaign, keywordSuggestions, listKeywords, listTags } from "@/lib/demos/nerveseo-position-tracking-data";
import { CHECK_JOB, MAX_KEYWORDS } from "@/lib/demos/nerveseo-position-tracking-types";
import { useData } from "../store";
import { loadContext } from "@/lib/demos/nerveseo-position-tracking-reports";
import { DataSourceBadge } from "../shared/source-badge";
import { Page, PageHeader } from "../shell/page";
import { ProjectSwitcher } from "../projects/project-switcher";
import { AddKeywordsButton } from "./add-keywords";
import { CheckProgress, UpdateNowButton } from "./check-progress";
import { ProjectPicker } from "./project-picker";
import { ReportToolbar } from "./report-toolbar";
import { SetupWizard } from "./setup-wizard";
import { CannibalizationTab } from "./tabs/cannibalization";
import { CompetitorsTab } from "./tabs/competitors";
import { DevicesTab } from "./tabs/devices";
import { FeaturesTab } from "./tabs/features";
import { LandscapeTab } from "./tabs/landscape";
import { OverviewTab } from "./tabs/overview";
import { PagesTab } from "./tabs/pages";
import { SettingsTab } from "./tabs/settings";
import { TagsTab } from "./tabs/tags";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { Callout, EmptyState } from "../ui/feedback";
import { TabsNav } from "../ui/tabs";

const TABS = [
  { id: "landscape", label: "Landscape" },
  { id: "overview", label: "Overview" },
  { id: "competitors", label: "Competitors discovery" },
  { id: "pages", label: "Pages" },
  { id: "cannibalization", label: "Cannibalization" },
  { id: "features", label: "Featured snippets" },
  { id: "devices", label: "Devices & locations" },
  { id: "tags", label: "Tags" },
  { id: "settings", label: "Settings" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const DEVICE_META = {
  desktop: { label: "Desktop", icon: Monitor },
  mobile: { label: "Mobile", icon: Smartphone },
  both: { label: "Desktop & mobile", icon: MonitorSmartphone },
};

function parseImport(v: string | undefined) {
  if (!v) return [];
  return [...new Set(v.split(/[,\n]/).map((s) => s.trim().toLowerCase().replace(/\s+/g, " ")).filter((s) => s && s.length <= 255))].slice(0, MAX_KEYWORDS);
}

export default function PositionTrackingPage({ sp }: PageProps) {
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const data = useData();
  const pt = data.positionTracking;
  const projects = listProjects(data);
  const project = findProject(data, str("project"));
  const imported = parseImport(str("import"));
  const crumbs = [{ label: "Keyword research" }, { label: "Position Tracking", href: "/position-tracking" }];

  if (!project) {
    const status = campaignStatus(pt);
    return (
      <Page>
        <PageHeader breadcrumbs={crumbs} title="Position Tracking" description="Track daily Google rankings for your keywords, measure visibility and share of voice against competitors, and get alerted when positions change." />
        {imported.length > 0 && (
          <div className="mb-4 rounded-lg border border-(--n-link)/25 bg-(--n-info-soft) px-4 py-3 text-[14px] text-(--n-text-2)">
            <span className="font-semibold text-(--n-text)">
              {imported.length} keyword{imported.length === 1 ? "" : "s"} ready to track.
            </span>{" "}
            Choose the project to add {imported.length === 1 ? "it" : "them"} to.
          </div>
        )}
        <ProjectPicker projects={projects} status={status} extra={imported.length ? `&import=${encodeURIComponent(imported.join(","))}` : ""} />
      </Page>
    );
  }

  const switcher = <ProjectSwitcher projects={projects.map((p) => ({ id: p.id, name: p.name, domain: p.domain }))} current={project.id} />;
  const campaign = getCampaign(pt, project.id);

  if (!campaign) {
    return (
      <Page>
        <PageHeader
          breadcrumbs={[...crumbs, { label: project.name }]}
          title="Set up Position Tracking:"
          subject={project.domain}
          description="Choose where to track, who to compare against and which keywords matter. Rankings are then checked every day."
          meta={<DataSourceBadge source="dataforseo" />}
          actions={switcher}
        />
        <SetupWizard
          project={{ id: project.id, name: project.name, domain: project.domain, country: project.country, device: project.device, location: project.location }}
          projectCompetitors={project.competitors}
          suggestedCompetitors={domainCompetitors(project.domain, project.country, 8).map((c) => c.domain)}
          suggestions={keywordSuggestions(project.domain, project.country)}
          prefill={imported}
          sources={["dataforseo"]}
        />
      </Page>
    );
  }

  const keywords = listKeywords(pt, project.id);
  const tags = listTags(pt, project.id);
  const last = latestJob(data, project.id, CHECK_JOB);
  const job = isActive(last) ? last : null;
  const schedule = data.schedules.find((s) => s.project_id === project.id && s.kind === CHECK_JOB);
  const tab: TabId = TABS.some((t) => t.id === str("tab")) ? (str("tab") as TabId) : "landscape";
  const ctx = loadContext({ id: project.id, name: project.name, domain: project.domain }, campaign, keywords, tags, {
    device: str("device"),
    range: str("range"),
    tags: str("tags")?.split(",").filter(Boolean),
  });
  const db = database(campaign.db);
  const dev = DEVICE_META[campaign.device];
  const params = new URLSearchParams({ project: project.id });
  if (str("range")) params.set("range", str("range")!);
  if (str("device")) params.set("device", str("device")!);
  if (str("tags")) params.set("tags", str("tags")!);
  const base = `/position-tracking?${params.toString()}`;
  const hasData = ctx.days.length > 0;
  const reportTab = !["tags", "settings"].includes(tab);

  return (
    <Page>
      <PageHeader
        breadcrumbs={[...crumbs, { label: project.name }]}
        title="Position Tracking:"
        subject={project.domain}
        meta={
          <>
            <DataSourceBadge source={campaign.source} fetchedAt={campaign.lastCheckAt ?? undefined} />
            <Badge>
              {db.flag} {db.name} · Google
            </Badge>
            {campaign.location && (
              <Badge>
                <MapPin className="h-3 w-3" /> {campaign.location}
              </Badge>
            )}
            <Badge>
              <dev.icon className="h-3 w-3" /> {dev.label}
            </Badge>
            <Badge tone="brand">
              <Target className="h-3 w-3" /> {keywords.length.toLocaleString()} keyword{keywords.length === 1 ? "" : "s"}
            </Badge>
            <span className="inline-flex items-center gap-1 text-[13px] text-(--n-text-3)">
              <CalendarClock className="h-3.5 w-3.5" />
              {campaign.lastCheckAt ? `Updated ${timeAgo(campaign.lastCheckAt)}` : "Not checked yet"}
              {schedule?.enabled ? ` · ${schedule.cadence} updates` : " · automatic updates off"}
            </span>
          </>
        }
        actions={
          <>
            {switcher}
            <UpdateNowButton projectId={project.id} disabled={Boolean(job)} />
            <AddKeywordsButton
              projectId={project.id}
              existing={keywords.map((k) => k.keyword)}
              remaining={Math.max(0, MAX_KEYWORDS - keywords.length)}
              suggestions={keywordSuggestions(project.domain, campaign.db)}
              tagNames={tags.map((t) => t.name)}
              prefill={imported}
            />
          </>
        }
      />

      {job && <CheckProgress projectId={project.id} job={job} />}
      {!job && last?.status === "failed" && (
        <Callout tone="critical" className="mb-4" title="The last rank check failed" action={<UpdateNowButton projectId={project.id} />}>
          {last.error ?? "Unknown error."} {last.finished_at ? `(${timeAgo(new Date(last.finished_at).toISOString())})` : ""}
        </Callout>
      )}

      <TabsNav className="mb-4" items={TABS.map((t) => ({ href: `/position-tracking?tab=${t.id}`, label: t.label, count: t.id === "tags" ? tags.length || undefined : undefined }))} />

      {reportTab && (
        <ReportToolbar
          range={ctx.range}
          device={ctx.device}
          devices={ctx.devices}
          tags={tags.map((t) => ({ id: t.id, name: t.name }))}
          selectedTags={ctx.tagIds}
          startDay={ctx.startDay}
          endDay={ctx.endDay}
          showDevice={tab !== "devices"}
        />
      )}
      {tab === "tags" && <ReportToolbar range={ctx.range} device={ctx.device} devices={ctx.devices} tags={[]} selectedTags={[]} startDay={ctx.startDay} endDay={ctx.endDay} showTags={false} />}

      {reportTab && !hasData ? (
        <Card>
          <EmptyState
            icon={<Target className="h-5 w-5" />}
            title={job ? "Collecting your first rankings…" : "No rankings collected yet"}
            description={job ? "This usually takes a few seconds. The reports appear as soon as the check completes." : "Run a check to collect today's rankings for your keywords and competitors."}
            action={job ? undefined : <UpdateNowButton projectId={project.id} />}
          />
        </Card>
      ) : (
        <>
          {tab === "landscape" && <LandscapeTab ctx={ctx} base={base} />}
          {tab === "overview" && <OverviewTab ctx={ctx} initialKeyword={str("kw") ?? null} filter={str("filter") ?? null} />}
          {tab === "competitors" && <CompetitorsTab ctx={ctx} />}
          {tab === "pages" && <PagesTab ctx={ctx} domain={str("domain") ?? null} />}
          {tab === "cannibalization" && <CannibalizationTab ctx={ctx} />}
          {tab === "features" && <FeaturesTab ctx={ctx} base={base} />}
          {tab === "devices" && <DevicesTab ctx={ctx} />}
          {tab === "tags" && <TagsTab ctx={ctx} base={base} />}
          {tab === "settings" && <SettingsTab ctx={ctx} schedule={schedule ? { cadence: schedule.cadence, enabled: schedule.enabled, nextRunAt: new Date(schedule.next_run_at).toISOString() } : null} />}
        </>
      )}
    </Page>
  );
}
