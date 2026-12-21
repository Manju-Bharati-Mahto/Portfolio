import { ArrowRight, CircleCheck, Globe, Monitor, PartyPopper, Radar, Search, Smartphone, X } from "lucide-react";
import { Link } from "../router";
import { database } from "@/lib/demos/nerveseo-format";
import { timeAgo } from "@/lib/demos/nerveseo-format";
import type { Project } from "@/lib/demos/nerveseo-projects";
import type { ToolSummary } from "@/lib/demos/nerveseo-projects-summary-types";
import { jobKindLabel, type JobListRow } from "@/lib/demos/nerveseo-reports-kinds";
import type { OnboardingStep } from "@/lib/demos/nerveseo-data";
import { bandFor } from "@/lib/demos/nerveseo-sensor-bands";
import type { DataSource } from "@/lib/demos/nerveseo-format";
import { cn } from "@/lib/cn";
import { NAV, NAV_HOME_GROUP, navGroupTitle } from "../shell/nav";
import { DomainAvatar } from "../shared/badges";
import { DataSourceBadge } from "../shared/source-badge";
import { NewProjectButton } from "../projects/project-form";
import { VolatilityStrip } from "../sensor/volatility-strip";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "../ui/card";
import { Gauge } from "../ui/progress";
import { DismissOnboarding } from "./dismiss-onboarding";
import { JobStatusBadge } from "./job-status";
import { ToolWidget, widgetTool } from "./tool-widget";

export function WelcomeBanner({ name }: { name: string }) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const actions = [
    { icon: Globe, title: "Analyze a domain", text: "Traffic, keywords and backlinks of any site.", href: "/domain-overview" },
    { icon: Search, title: "Research keywords", text: "Volume, difficulty and intent for any topic.", href: "/keyword-magic-tool" },
    { icon: Radar, title: "Check SERP volatility", text: "See how much Google results moved today.", href: "/sensor" },
  ];
  return (
    <Card className="relative mb-4 overflow-hidden border-(--n-brand)/30">
      <div className="absolute inset-y-0 left-0 w-1 bg-(--n-brand)" aria-hidden />
      <Link href="/dashboard" className="absolute top-3 right-3 rounded p-1 text-(--n-text-3) hover:bg-(--n-surface-3) hover:text-(--n-text)" aria-label="Dismiss welcome message">
        <X className="h-4 w-4" />
      </Link>
      <div className="grid gap-4 p-5 @4xl:grid-cols-[1.1fr_2fr] @4xl:items-center">
        <div className="flex items-start gap-3 pr-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--n-brand-soft) text-(--n-brand-ink)">
            <PartyPopper className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[18px] font-semibold text-(--n-text)">Welcome to Nerve Signal, {first}!</h2>
            <p className="mt-1 text-[14px] text-(--n-text-2)">Your account is ready. Create a project for your website to unlock audits, rank tracking and monitoring, or jump straight into research.</p>
            <div className="mt-3">
              <NewProjectButton label="Create your first project" />
            </div>
          </div>
        </div>
        <div className="grid gap-2 @2xl:grid-cols-3">
          {actions.map((a) => (
            <Link key={a.href} href={a.href} className="group rounded-lg border border-(--n-border) bg-(--n-surface-2) p-3 hover:border-(--n-brand)/40 hover:bg-(--n-surface)">
              <a.icon className="h-4 w-4 text-(--n-brand-ink)" />
              <div className="mt-1.5 flex items-center gap-1 text-[14px] font-semibold text-(--n-text) group-hover:text-(--n-link)">
                {a.title} <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <p className="mt-0.5 text-[13px] text-(--n-text-3)">{a.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function OnboardingCard({ steps }: { steps: OnboardingStep[] }) {
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  return (
    <Card className="mb-4">
      <CardHeader
        title="Get started checklist"
        description={`${done} of ${steps.length} steps complete`}
        actions={<DismissOnboarding />}
      />
      <div className="px-4">
        <div className="h-1.5 overflow-hidden rounded-full bg-(--n-surface-3)" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={steps.length} aria-label="Setup progress">
          <div className="h-full rounded-full bg-(--n-good) transition-[width]" style={{ width: `${(done / steps.length) * 100}%` }} />
        </div>
      </div>
      <ol className="mt-2 divide-y divide-(--n-border)">
        {steps.map((s, i) => (
          <li key={s.id} className={cn("flex items-center gap-3 px-4 py-2.5", s.id === next?.id && "bg-(--n-surface-2)")}>
            {s.done ? (
              <CircleCheck className="h-5 w-5 shrink-0 text-(--n-good)" aria-label="Done" />
            ) : (
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-(--n-border-strong) text-[11.5px] font-semibold text-(--n-text-3)">{i + 1}</span>
            )}
            <div className="min-w-0 flex-1">
              <div className={cn("text-[14px] font-medium", s.done ? "text-(--n-text-3) line-through decoration-(--n-text-3)/50" : "text-(--n-text)")}>{s.label}</div>
              {!s.done && <div className="text-[13px] text-(--n-text-3)">{s.description}</div>}
            </div>
            {!s.done &&
              (s.id === "project" ? (
                <NewProjectButton variant={s.id === next?.id ? "primary" : "secondary"} label={s.cta} />
              ) : (
                <ButtonLink href={s.href ?? "/projects"} size="sm" variant={s.id === next?.id ? "primary" : "secondary"}>
                  <span className={s.id === next?.id ? "text-white" : undefined}>{s.cta}</span>
                </ButtonLink>
              ))}
          </li>
        ))}
      </ol>
    </Card>
  );
}

export type SensorMini = {
  db: string;
  device: "desktop" | "mobile";
  market: { score: number; change: number | null; series: number[]; fetchedAt: string | null } | null;
  marketAvailable: boolean;
  personal: { score: number; change: number; series: number[]; keywords: number; source: DataSource } | null;
  ptHref: string;
};

export function SensorMiniCard({ data }: { data: SensorMini }) {
  const info = database(data.db);
  const main = data.market ?? data.personal;
  const band = main ? bandFor(main.score) : null;
  const href = `/sensor?db=${data.db}&device=${data.device}`;
  return (
    <Card>
      <CardHeader title="SERP Sensor" description={`${data.market ? "Google volatility" : "Your rankings' volatility"} · ${info.flag} ${info.code} · ${data.device === "mobile" ? "Mobile" : "Desktop"}`} href={href} />
      <CardBody>
        {main && band ? (
          <div className="flex items-center gap-4">
            <Gauge value={main.score * 10} color={band.color} size={116} label={main.score.toFixed(1)} sub="of 10" />
            <div className="min-w-0 flex-1">
              <Badge tone={band.tone}>{band.label} volatility</Badge>
              {main.change != null && (
                <div className="mt-1.5 text-[13px] text-(--n-text-3)">
                  <span className={cn("font-medium", main.change === 0 ? "text-(--n-text-2)" : main.change > 0 ? "text-(--n-serious-ink)" : "text-(--n-good-ink)")}>
                    {main.change > 0 ? "+" : ""}
                    {main.change.toFixed(1)}
                  </span>{" "}
                  vs previous day
                </div>
              )}
              <VolatilityStrip values={main.series} width={150} height={26} className="mt-2" />
              <div className="text-[12px] text-(--n-text-3)">{data.market ? "Market panel" : `${data.personal?.keywords ?? 0} tracked keywords`}</div>
            </div>
          </div>
        ) : (
          <p className="py-3 text-[13.5px] text-(--n-text-2)">
            {data.marketAvailable ? "The market score appears after two daily snapshots. " : "Market volatility needs DataForSEO. "}
            <Link href={data.ptHref} className="text-(--n-link) hover:underline">
              Track keywords
            </Link>{" "}
            to see how your own rankings move.
          </p>
        )}
      </CardBody>
      <CardFooter className="flex items-center justify-between gap-2">
        {data.market ? <DataSourceBadge source="dataforseo" fetchedAt={data.market.fetchedAt ?? undefined} /> : data.personal ? <DataSourceBadge source={data.personal.source} /> : <span className="text-(--n-text-3)">No data yet</span>}
        <Link href={href} className="text-(--n-link) hover:underline">
          Open Sensor →
        </Link>
      </CardFooter>
    </Card>
  );
}

export function RecentJobsCard({ jobs, title = "Recent jobs", showProject = true, className }: { jobs: JobListRow[]; title?: string; showProject?: boolean; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader title={title} description="Background audits, rank checks and exports" href="/activity" />
      {jobs.length === 0 ? (
        <CardBody>
          <p className="py-5 text-center text-[13.5px] text-(--n-text-3)">No background jobs yet. They appear here when you run a Site Audit, a rank check or another long task.</p>
        </CardBody>
      ) : (
        <ul className="divide-y divide-(--n-border) border-t border-(--n-border)">
          {jobs.map((j) => {
            const k = jobKindLabel(j.kind);
            return (
              <li key={j.id} className="flex items-center gap-3 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] text-(--n-text)">
                    <span className="font-medium">{k.tool}</span> <span className="text-(--n-text-2)">· {k.action}</span>
                  </div>
                  <div className="truncate text-[12.5px] text-(--n-text-3)">
                    {showProject && j.project_domain ? `${j.project_domain} · ` : ""}
                    {timeAgo(j.created_at)}
                    {j.status === "running" && j.message ? ` · ${j.message}` : ""}
                  </div>
                </div>
                <JobStatusBadge status={j.status} />
              </li>
            );
          })}
        </ul>
      )}
      <CardFooter>
        <Link href="/activity" className="text-(--n-link) hover:underline">
          View all activity →
        </Link>
      </CardFooter>
    </Card>
  );
}

export function QuickToolsGrid() {
  const groups = NAV.map((g) =>
    g.id === NAV_HOME_GROUP ? { ...g, label: "Create", items: g.items.filter((i) => i.href !== "/dashboard" && i.href !== "/projects") } : { ...g, label: navGroupTitle(g) },
  ).filter((g) => g.items.length);
  return (
    <Card>
      <CardHeader title="All tools" description="Jump to any tool, grouped like the sidebar" />
      <CardBody className="grid gap-x-6 gap-y-5 @2xl:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-5">
        {groups.map((g) => (
          <div key={g.id} className="min-w-0">
            <div className="mb-1.5 text-[12px] font-semibold tracking-wider text-(--n-text-3) uppercase">{g.label}</div>
            <ul className="space-y-0.5">
              {g.items.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} title={t.description} className="group flex items-center gap-2 rounded-md px-1.5 py-1 text-[14px] text-(--n-text-2) hover:bg-(--n-surface-3) hover:text-(--n-text)">
                    <t.icon className="h-4 w-4 shrink-0 text-(--n-text-3) group-hover:text-(--n-brand-ink)" />
                    <span className="truncate">{t.label}</span>
                    {t.badge && <Badge tone="brand" className="ml-auto h-4 px-1 text-[11px]">{t.badge}</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}

export function ProjectMeta({ project, className }: { project: Pick<Project, "domain" | "country" | "device" | "location">; className?: string }) {
  const info = database(project.country);
  const DeviceIcon = project.device === "mobile" ? Smartphone : Monitor;
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-(--n-text-3)", className)}>
      <span className="truncate">{project.domain}</span>
      <span aria-hidden>·</span>
      <span title={info.name}>
        {info.flag} {info.code}
      </span>
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-1 capitalize">
        <DeviceIcon className="h-3 w-3" /> {project.device}
      </span>
      {project.location && (
        <>
          <span aria-hidden>·</span>
          <span className="truncate">{project.location}</span>
        </>
      )}
    </span>
  );
}

export function ProjectCard({ project, summaries }: { project: Project; summaries: ToolSummary[] }) {
  const active = summaries.filter((s) => s.state !== "empty");
  const empty = summaries.filter((s) => s.state === "empty");
  const fillers = empty.slice(0, active.length ? active.length % 2 : 2);
  const chips = empty.slice(fillers.length);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-(--n-border) px-4 py-3">
        <DomainAvatar domain={project.domain} size={30} />
        <div className="min-w-[180px] flex-1">
          <Link href={`/projects/${project.id}`} className="block truncate text-[15.5px] font-semibold text-(--n-text) hover:text-(--n-link)">
            {project.name}
          </Link>
          <ProjectMeta project={project} />
        </div>
        <div className="flex items-center gap-1.5">
          <ButtonLink href={`/domain-overview?q=${encodeURIComponent(project.domain)}&db=${project.country}`} size="sm" variant="ghost" className="hidden @2xl:inline-flex">
            Domain Overview
          </ButtonLink>
          <ButtonLink href={`/projects/${project.id}`} size="sm">
            Open project
          </ButtonLink>
        </div>
      </div>
      <div className="grid gap-3 p-4 @2xl:grid-cols-2">
        {active.map((s, i) => (
          <ToolWidget key={`${s.tool}-${i}`} summary={s} />
        ))}
        {fillers.map((s, i) => (
          <ToolWidget key={`${s.tool}-f${i}`} summary={s} className="hidden @2xl:flex" />
        ))}
        {active.length === 0 && <p className="text-[13.5px] text-(--n-text-3) @2xl:hidden">No tools set up yet for this project.</p>}
      </div>
      {empty.length > 0 && (
        <div className={cn("flex flex-wrap items-center gap-2 border-t border-(--n-border) px-4 py-2.5 text-[13.5px]", chips.length === 0 && "@2xl:hidden")}>
          <span className="text-(--n-text-3)">Set up:</span>
          {empty.map((s, i) => {
            const m = widgetTool(s);
            return (
              <Link key={`${s.tool}-${i}`} href={s.href} className={cn("inline-flex items-center gap-1.5 rounded-full border border-(--n-border) px-2.5 py-0.5 text-(--n-text-2) hover:border-(--n-brand)/40 hover:text-(--n-link)", i < fillers.length && "@2xl:hidden")}>
                <m.icon className="h-3.5 w-3.5 text-(--n-text-3)" />
                {m.label}
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
