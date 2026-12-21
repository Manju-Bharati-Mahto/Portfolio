import { FolderKanban, Plus } from "lucide-react";
import { Link, useUser, type PageProps } from "../router";
import { money } from "@/lib/demos/nerveseo-format";
import { dataSources, linkedGoogleProjects, listJobRows, listProjects, monthlySpend, onboardingSteps, projectSummaries } from "@/lib/demos/nerveseo-data";
import { useData } from "../store";
import { sensorMini } from "../sensor/data";
import { DataSourcesCard } from "./google-snapshot";
import { DismissOnboarding } from "./dismiss-onboarding";
import { HeroSearch } from "./hero-search";
import { OnboardingCard, ProjectCard, QuickToolsGrid, RecentJobsCard, SensorMiniCard, WelcomeBanner } from "./home-widgets";
import { NewProjectButton } from "../projects/project-form";
import { Page } from "../shell/page";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { Bar } from "../ui/progress";

const HOME_PROJECTS = 6;

export default function DashboardPage({ sp }: PageProps) {
  const data = useData();
  const user = useUser().name;
  const welcome = sp.welcome === "1";
  const projects = listProjects(data);
  const shown = projects.slice(0, HOME_PROJECTS);
  const summaries = projects.map((p) => projectSummaries(data, p));
  const sensor = sensorMini(data, projects[0]);
  const jobs = listJobRows(data, { limit: 6 });
  const spend = monthlySpend(data);
  const steps = onboardingSteps(data, projects, summaries);
  const allDone = steps.every((s) => s.done);
  const hidden = data.onboardingHidden;
  const budget = data.budget;
  const first = user.trim().split(/\s+/)[0];

  return (
    <Page>
      {welcome && <WelcomeBanner name={user} />}

      <Card className="mb-4 overflow-hidden">
        <div className="relative px-5 pt-5 pb-4 @2xl:px-6">
          <div className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-(--n-brand-soft) opacity-70 blur-2xl" aria-hidden />
          <div className="relative">
            <p className="text-[13.5px] font-medium text-(--n-text-3)">
              {welcome ? "Let's get started" : first ? `Welcome back, ${first}` : "Welcome back"}
            </p>
            <h1 className="mt-0.5 text-[23px] font-semibold tracking-tight text-(--n-text)">What do you want to analyze today?</h1>
            <p className="mt-1 mb-4 text-[14px] text-(--n-text-2)">Enter a domain or URL for Domain Overview, or a keyword for Keyword Overview.</p>
            <HeroSearch defaultDb={sensor.db} />
          </div>
        </div>
      </Card>

      {!allDone && !hidden && <OnboardingCard steps={steps} />}

      <div className="grid grid-cols-1 gap-4 @6xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 space-y-4" aria-labelledby="my-projects">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="my-projects" className="flex items-center gap-2 text-[17px] font-semibold text-(--n-text)">
              My projects
              {projects.length > 0 && <Badge>{projects.length}</Badge>}
            </h2>
            <div className="flex items-center gap-2">
              {projects.length > 0 && (
                <ButtonLink href="/projects" size="sm" variant="ghost">
                  All projects
                </ButtonLink>
              )}
              {projects.length > 0 && <NewProjectButton variant="secondary" label="New project" />}
            </div>
          </div>

          {projects.length === 0 ? (
            <Card>
              <EmptyState
                icon={<FolderKanban className="h-5 w-5" />}
                title="Create your first project"
                description="Projects monitor one website: Site Audit, Position Tracking, backlinks and AI Visibility. You can still analyze any domain or keyword without one."
                action={<NewProjectButton />}
              />
            </Card>
          ) : (
            <>
              {shown.map((p) => (
                <ProjectCard key={p.id} project={p} summaries={summaries[projects.indexOf(p)]} />
              ))}
              {projects.length > HOME_PROJECTS && (
                <Link href="/projects" className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-(--n-border-strong) py-3 text-[14px] text-(--n-link) hover:bg-(--n-surface)">
                  View all {projects.length} projects →
                </Link>
              )}
              {projects.length <= HOME_PROJECTS && projects.length < 3 && (
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-(--n-border-strong) px-4 py-5 text-center @2xl:flex-row @2xl:gap-4">
                  <span className="inline-flex items-center gap-1.5 text-[14px] text-(--n-text-2)">
                    <Plus className="h-4 w-4 text-(--n-text-3)" /> Track a competitor or another site you manage
                  </span>
                  <NewProjectButton variant="secondary" label="Add project" />
                </div>
              )}
            </>
          )}
        </section>

        <aside className="min-w-0 space-y-4">
          <DataSourcesCard rows={dataSources(linkedGoogleProjects(data))} />
          <SensorMiniCard data={sensor} />
          <RecentJobsCard jobs={jobs} />
          <Card>
            <CardHeader title="Data usage" description="Paid API spend this month" href="/activity?tab=usage" />
            <CardBody>
                                <div className="flex items-baseline justify-between text-[14px]">
                    <span className="text-[21px] font-semibold text-(--n-text)">{money(spend)}</span>
                    <span className="text-(--n-text-3)">of {money(budget)} budget</span>
                  </div>
                  <Bar value={spend} max={budget || 1} className="mt-2" color={spend / (budget || 1) > 0.9 ? "var(--n-critical)" : spend / (budget || 1) > 0.7 ? "var(--n-warning)" : "var(--n-brand)"} />
            </CardBody>
          </Card>
          {!allDone && hidden && (
            <div className="text-center">
              <DismissOnboarding show />
            </div>
          )}
        </aside>
      </div>

      <div className="mt-4">
        <QuickToolsGrid />
      </div>
    </Page>
  );
}
