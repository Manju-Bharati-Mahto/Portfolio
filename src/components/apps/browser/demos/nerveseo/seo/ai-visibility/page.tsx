import { Bot } from "lucide-react";
import { Link, type PageProps } from "../router";
import { database } from "@/lib/demos/nerveseo-format";
import { displayUrl, timeAgo } from "@/lib/demos/nerveseo-format";
import { findProject, isActive, latestJob, listProjects } from "@/lib/demos/nerveseo-data";
import { aiContextFor, competitorNames, getReadiness, listPrompts, liveResults } from "@/lib/demos/nerveseo-ai-visibility-data";
import { suggestPrompts } from "@/lib/demos/nerveseo-ai-visibility-engine";
import { ENGINES, LIVE_ENGINES, type ReadinessResult } from "@/lib/demos/nerveseo-ai-visibility-meta";
import { liveReport } from "@/lib/demos/nerveseo-ai-visibility-live-report";
import type { DataSource } from "@/lib/demos/nerveseo-format";
import { DomainAvatar } from "../shared/badges";
import { DataSourceBadge } from "../shared/source-badge";
import { Grid, Page, PageHeader } from "../shell/page";
import { ProjectGate } from "../projects/project-gate";
import { ProjectSwitcher } from "../projects/project-switcher";
import { BarChart } from "../charts/bar-chart";
import { TrendChart } from "../charts/trend-chart";
import { Badge } from "../ui/badge";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Callout, EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { Bar, ScoreRing } from "../ui/progress";
import { TabsNav } from "../ui/tabs";
import { JobProgress } from "../local/job-progress";
import { useData } from "../store";
import { AI_JOB } from "./jobs";
import { ReadinessView } from "./readiness-view";
import { LiveResultsTable, LiveRunButton, PromptManager, PromptSetup, PromptsTable, Ratio, ReadinessButton } from "./ai-ui";

const BREADCRUMBS = [{ label: "AI search" }, { label: "AI Visibility", href: "/ai-visibility" }];
const TREND_RANGES = [
  { id: "7d", label: "7D", points: 7 },
  { id: "30d", label: "30D", points: 30 },
];
const pctDelta = (cur: number, prev: number) => (prev ? ((cur - prev) / prev) * 100 : null);
const ratePct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);

export default function AiVisibilityPage({ sp }: PageProps) {
  const data = useData();
  const projects = listProjects(data);
  const project = findProject(data, sp.project);

  if (!project)
    return (
      <Page>
        <PageHeader breadcrumbs={BREADCRUMBS} title="AI Visibility" description="Track how often ChatGPT, Gemini, Perplexity, Google AI Overviews and Claude mention and cite your brand, and whether AI crawlers can reach your site." />
        {sp.project && <Callout tone="warning" className="mb-4">That project was not found. Choose one of your projects below.</Callout>}
        <ProjectGate projects={projects} basePath="/ai-visibility" title="AI Visibility" description="Choose the brand to track in AI answers." />
      </Page>
    );

  const tab = sp.tab ?? "overview";
  const ctx = aiContextFor(data, project);
  const prompts = listPrompts(data, project.id);
  const readiness = getReadiness(data, project.id);
  const live = liveResults(data, project.id);
  const names = competitorNames(data, project.id);
  const liveJob = latestJob(data, project.id, AI_JOB);
  const liveRunning = isActive(liveJob);
  const engineStatus = LIVE_ENGINES.map((e) => ({ id: e.id, name: e.name, enabled: true, model: e.model }));
  const connected = engineStatus.filter((e) => e.enabled);
  const ENGINE_SOURCE: Record<string, DataSource> = { chatgpt: "openai", gemini: "gemini", perplexity: "perplexity", "google-aio": "dataforseo", claude: "anthropic" };

  const tabs = [
    { href: "/ai-visibility?tab=overview", label: "Overview" },
    { href: "/ai-visibility?tab=prompts", label: "Prompts", count: prompts.length },
    { href: "/ai-visibility?tab=sources", label: "Cited sources" },
    { href: "/ai-visibility?tab=readiness", label: "AI crawler readiness" },
    { href: "/ai-visibility?tab=live", label: "Live answers", count: live.length || undefined },
  ];
  const liveBadges = live.some((r) => !r.error) ? (
    <>
      {[...new Set(live.filter((r) => !r.error).map((r) => r.engine))].map((engine) => {
        const latest = live.find((r) => r.engine === engine && !r.error)!;
        return <DataSourceBadge key={engine} source={ENGINE_SOURCE[engine] ?? "anthropic"} fetchedAt={latest.createdAt} note={latest.model} />;
      })}
    </>
  ) : live.length ? (
    <Badge tone="critical">No successful live answers yet</Badge>
  ) : (
    <Badge>{`${connected.length} engines connected · no checks yet`}</Badge>
  );
  const sourceBadge = tab === "readiness" ? <DataSourceBadge source="crawler" fetchedAt={readiness?.checkedAt} /> : liveBadges;
  const header = (
    <PageHeader
      breadcrumbs={BREADCRUMBS}
      title="AI Visibility:"
      subject={ctx.brand}
      meta={
        <>
          {sourceBadge}
          <Badge>
            {database(project.country).flag} {database(project.country).name}
          </Badge>
          <Badge>{ctx.category[0].toUpperCase() + ctx.category.slice(1)}</Badge>
          {prompts.length > 0 && (
            <Badge>
              {prompts.length} prompts × {connected.length} engines
            </Badge>
          )}
        </>
      }
      actions={
        <>
          <ProjectSwitcher projects={projects} current={project.id} />
          {tab === "readiness" && <ReadinessButton projectId={project.id} label={readiness ? "Re-run check" : "Run check"} />}
          {tab !== "readiness" && prompts.length > 0 && <LiveRunButton projectId={project.id} engines={engineStatus.map(({ id, name, enabled }) => ({ id, name, enabled }))} enabled running={liveRunning} />}
        </>
      }
    >
      <TabsNav items={tabs} />
    </PageHeader>
  );

  if (tab === "readiness")
    return (
      <Page>
        {header}
        <ReadinessView domain={project.domain} data={readiness} projectId={project.id} />
      </Page>
    );

  if (tab === "live") {
    const latestRun = liveJob ? live.filter((r) => r.createdAt >= new Date(liveJob.started_at ?? liveJob.created_at).toISOString()) : [];
    const run = latestRun.length ? latestRun : live.filter((r) => r.createdAt.slice(0, 13) === live[0]?.createdAt.slice(0, 13));
    const perEngine = engineStatus
      .map((e) => {
        const rows = run.filter((r) => r.engine === e.id);
        const ok = rows.filter((r) => !r.error);
        const positions = ok.filter((r) => r.position);
        return {
          ...e,
          checked: rows.length,
          answered: ok.length,
          errors: rows.length - ok.length,
          mentioned: ok.filter((r) => r.mentioned).length,
          cited: ok.filter((r) => r.cited).length,
          avgPosition: positions.length ? positions.reduce((s, r) => s + (r.position ?? 0), 0) / positions.length : null,
        };
      })
      .filter((e) => e.enabled || e.checked);
    const ok = run.filter((r) => !r.error);
    return (
      <Page>
        {header}
        <Card className="mb-4">
          <CardHeader title="Connected AI engines" description="Live checks ask each connected engine your tracked prompts with web search turned on." />
          <CardBody>
            <MiniTable
              columns={[{ header: "Engine" }, { header: "Status" }, { header: "Model" }]}
              rows={engineStatus.map((e) => [
                <span key="n" className="font-medium text-(--n-text)">{e.name}</span>,
                <Badge key="s" tone="good">Connected</Badge>,
                <span key="m" className="text-[13.5px] text-(--n-text-2)">{e.model}</span>,
              ])}
            />
            <p className="mt-3 text-[13px] text-(--n-text-3)">API answers can differ from what people see in the consumer apps (personalisation, app-only features). The answers in this demo are invented.</p>
          </CardBody>
        </Card>
        {liveRunning && liveJob && <JobProgress jobId={liveJob.id} title="Asking AI engines your prompts" className="mb-4" />}
        {!liveRunning && liveJob?.status === "failed" && (
          <Callout tone="critical" className="mb-4" title="The last live check failed">
            {liveJob.error}
          </Callout>
        )}
        {live.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Bot className="h-5 w-5" />}
              title={"No live checks yet"}
              description={prompts.length ? `Run a live check to ask ${connected.map((e) => e.name).join(", ")} your ${prompts.length} tracked prompts.` : "Add prompts first, then run a live check."}
            />
          </Card>
        ) : (
          <>
            <Card className="mb-4">
              <MetricStrip>
                <Metric label="Mention rate (latest run)" value={`${ratePct(ok.filter((r) => r.mentioned).length, ok.length)}%`} sub={`${ok.filter((r) => r.mentioned).length} of ${ok.length} answers`} />
                <Metric label="Citation rate" value={`${ratePct(ok.filter((r) => r.cited).length, ok.length)}%`} sub={`${ok.filter((r) => r.cited).length} of ${ok.length} answers cite ${project.domain}`} />
                <Metric label="Engines checked" value={new Set(run.map((r) => r.engine)).size} sub={`${run.length - ok.length} error(s) in the latest run`} />
                <Metric label="Last run" value={timeAgo(live[0].createdAt)} sub={`${live.length} results stored`} />
              </MetricStrip>
            </Card>
            <Card className="mb-4">
              <CardHeader title="By engine (latest run)" description="Rates use answered prompts as the denominator." />
              <CardBody>
                <MiniTable
                  columns={[{ header: "Engine" }, { header: "Answered", align: "right" }, { header: "Mentioned", align: "right" }, { header: "Cited", align: "right" }, { header: "Avg. position", align: "right" }, { header: "Errors", align: "right" }]}
                  rows={perEngine.map((e) => [
                    <span key="n" className="font-medium text-(--n-text)">{e.name}</span>,
                    `${e.answered} / ${e.checked}`,
                    e.answered ? `${ratePct(e.mentioned, e.answered)}% (${e.mentioned})` : "n/a",
                    e.answered ? `${ratePct(e.cited, e.answered)}% (${e.cited})` : "n/a",
                    e.avgPosition != null ? e.avgPosition.toFixed(1) : "n/a",
                    e.errors,
                  ])}
                />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Answers" description="Responses with web search. Click a prompt to read the answer and its sources." />
              <LiveResultsTable rows={live} brand={ctx.brand} engines={engineStatus.map(({ id, name }) => ({ id, name }))} />
            </Card>
          </>
        )}
      </Page>
    );
  }

  if (!prompts.length)
    return (
      <Page>
        {header}
        <Grid cols={2} className="@4xl:grid-cols-[1.5fr_1fr]">
          <Card>
            <CardHeader title="Choose prompts to track" description="Prompts are the questions customers ask AI assistants. Live checks ask each connected engine every prompt." />
            <CardBody>
              <PromptSetup projectId={project.id} suggestions={suggestPrompts(ctx, project)} />
            </CardBody>
          </Card>
          <div className="space-y-4">
            <Card>
              <CardHeader title="What you'll measure" />
              <CardBody>
                <ul className="space-y-2 text-[14px] text-(--n-text-2)">
                  <li>
                    <span className="font-medium text-(--n-text)">Mention rate</span>: share of AI answers that name {ctx.brand}.
                  </li>
                  <li>
                    <span className="font-medium text-(--n-text)">Citation rate</span>: share of answers linking to {project.domain}.
                  </li>
                  <li>
                    <span className="font-medium text-(--n-text)">Share of voice</span>: your mentions vs competitors&apos;.
                  </li>
                  <li>
                    <span className="font-medium text-(--n-text)">Cited sources</span>: the sites AI engines cite for your prompts.
                  </li>
                </ul>
              </CardBody>
            </Card>
            <Callout tone="info" title="One set of answers">
              Connected: {connected.map((e) => e.name).join(", ")}. Every number on this page is computed from their stored answers.
            </Callout>
          </div>
        </Grid>
      </Page>
    );

  const r = liveReport(ctx, prompts, live);
  const cur = r.current;
  const prev = r.previous;
  const noAnswers = cur.answers === 0;
  const runHint = (
    <Card>
      <EmptyState
        icon={<Bot className="h-5 w-5" />}
        title={r.results ? "No successful answers in the last 7 days" : "No live checks yet"}
        description={`Run a live check to ask ${connected.map((e) => e.name).join(", ")} your ${prompts.length} tracked prompts. Overview and cited sources are computed from those answers.`}
        action={<LiveRunButton projectId={project.id} engines={engineStatus.map(({ id, name, enabled }) => ({ id, name, enabled }))} enabled running={liveRunning} />}
      />
    </Card>
  );

  if (tab === "prompts")
    return (
      <Page>
        {header}
        <Card className="mb-4">
          <CardHeader title="Manage prompts" description="Add the questions your customers ask; remove ones that are not relevant." />
          <CardBody>
            <PromptManager projectId={project.id} count={prompts.length} competitorNames={names.length ? names : ctx.competitors.filter((c) => c.domain && project.competitors.includes(c.domain)).map((c) => c.name)} namesSource={names.length ? "ai" : "domains"} />
          </CardBody>
        </Card>
        <Card className="mb-4">
          <CardHeader title="Prompt-level results" description="Latest live answer per engine and the last 7 days. Click a prompt for the answer." />
          <PromptsTable projectId={project.id} rows={r.prompts} brand={ctx.brand} />
        </Card>
      </Page>
    );

  if (tab === "sources")
    return (
      <Page>
        {header}
        {noAnswers ? (
          runHint
        ) : (
          <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.5fr_1fr]">
            <Card>
              <CardHeader title="Cited sources" description={`Domains cited in ${cur.answers} live AI answers over the last 7 days`} info="Share = answers citing the domain ÷ answers with an AI response." />
              <CardBody>
                <MiniTable
                  empty="The answers cited no sources."
                  columns={[{ header: "Domain" }, { header: "Cited in", className: "w-44" }, { header: "Engines", align: "right" }, { header: "Type", align: "right" }]}
                  rows={r.sources.slice(0, 25).map((s) => [
                    <span key="d" className="inline-flex min-w-0 items-center gap-2">
                      <DomainAvatar domain={s.domain} />
                      <Link href={`/domain-overview?q=${s.domain}&db=${project.country}`} className={s.type === "you" ? "font-semibold text-(--n-link) hover:underline" : "text-(--n-link) hover:underline"}>
                        {s.domain}
                      </Link>
                    </span>,
                    <div key="b" className="flex items-center gap-2">
                      <Bar value={s.share} className="w-20" color={s.type === "you" ? "var(--n-series-1)" : "var(--n-text-3)"} />
                      <span className="tabular-nums text-[13px] text-(--n-text-2)">
                        {s.answers}/{cur.answers}
                      </span>
                    </div>,
                    `${s.engines.length}/${r.engines.length}`,
                    s.type === "you" ? <Badge key="t" tone="brand">You</Badge> : s.type === "competitor" ? <Badge key="t" tone="warning">Competitor</Badge> : <span key="t" className="text-(--n-text-3)">Other</span>,
                  ])}
                />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Your cited pages" description={`${cur.cited} of ${cur.answers} answers cite ${project.domain}`} />
              <CardBody>
                <MiniTable
                  empty="Your pages were not cited in the last 7 days."
                  columns={[{ header: "Page" }, { header: "Citations", align: "right" }]}
                  rows={r.pages.map((p) => [
                    <Link key="u" href={p.url} target="_blank" rel="noopener noreferrer" className="block max-w-[300px] truncate text-(--n-link) hover:underline" title={p.url}>
                      {displayUrl(p.url)}
                    </Link>,
                    p.citations,
                  ])}
                />
                <p className="mt-3 text-[13px] text-(--n-text-3)">Pages that AI engines cite tend to answer questions directly, with clear headings, facts and structured data. Check yours with the readiness tab and Site Audit.</p>
              </CardBody>
            </Card>
          </Grid>
        )}
      </Page>
    );

  if (noAnswers)
    return (
      <Page>
        {header}
        {runHint}
        {readiness && <div className="mt-4"><ReadinessStrip data={readiness.result} projectId={project.id} /></div>}
      </Page>
    );
  const avgPos = cur.positionN ? (cur.positionSum / cur.positionN).toFixed(1) : "n/a";
  const prevAvgPos = prev.positionN ? prev.positionSum / prev.positionN : null;
  const lowest = [...r.prompts].filter((p) => p.answers > 0).sort((a, b) => a.score - b.score).slice(0, 5);
  const seen = ENGINES.filter((e) => r.engines.some((x) => x.id === e.id));
  return (
    <Page>
      {header}
      <Card className="mb-4">
        <MetricStrip>
          <div className="flex items-center gap-3">
            <ScoreRing value={r.score} size={64} stroke={7} label={String(r.score)} color="var(--n-series-1)" />
            <Metric label="AI visibility score" value={`${r.score}/100`} delta={r.prevScore != null ? pctDelta(r.score, r.prevScore) : null} deltaLabel="vs prior 7d" info="50% mention rate + 30% citation rate + 20% prominence (1 ÷ position) across live AI answers in the last 7 days." />
          </div>
          <Metric label="Mention rate" value={`${ratePct(cur.mentioned, cur.answers)}%`} delta={prev.answers ? pctDelta(ratePct(cur.mentioned, cur.answers), ratePct(prev.mentioned, prev.answers)) : null} sub={`${cur.mentioned} of ${cur.answers} answers`} />
          <Metric label="Citation rate" value={`${ratePct(cur.cited, cur.answers)}%`} delta={prev.answers ? pctDelta(ratePct(cur.cited, cur.answers), ratePct(prev.cited, prev.answers)) : null} sub={`${cur.cited} of ${cur.answers} answers cite your site`} />
          <Metric label="Avg. position" value={avgPos} delta={prevAvgPos && cur.positionN ? pctDelta(cur.positionSum / cur.positionN, prevAvgPos) : null} upIsGood={false} sub={`Across ${cur.positionN} answers naming you`} />
          <Metric label="Share of voice" value={`${r.sov}%`} delta={r.prevSov != null ? pctDelta(r.sov, r.prevSov) : null} sub={`${cur.brandMentions[ctx.brand] ?? 0} of ${Object.values(cur.brandMentions).reduce((s, v) => s + v, 0)} brand mentions`} />
        </MetricStrip>
      </Card>

      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Mention rate by engine" description="Share of live answers naming your brand, per day with checks" />
          <CardBody>
            <TrendChart data={r.trend} xKey="day" xFormat="day" yFormat="percent" ranges={TREND_RANGES} defaultRange="30d" series={seen.map((e) => ({ key: e.id, label: e.name }))} height={250} yDomain={[0, 100]} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Share of voice" description={`Brand mentions in ${cur.answers} answers, last 7 days`} />
          <CardBody>
            <BarChart data={r.sovRows.map((s) => ({ name: s.name, mentions: s.mentions }))} xKey="name" layout="bars" series={[{ key: "mentions", label: "Mentions" }]} yFormat="number" valueLabels highlight={ctx.brand} categoryWidth={120} height={Math.max(170, r.sovRows.length * 40)} />
          </CardBody>
        </Card>
      </Grid>

      <Card className="mb-4">
        <CardHeader title="Engines" description="Last 7 days · denominators are answers where the engine returned an AI response" />
        <CardBody>
          <MiniTable
            columns={[{ header: "Engine" }, { header: "Answers", align: "right" }, { header: "Mentioned", align: "right" }, { header: "Cited", align: "right" }, { header: "Avg. pos.", align: "right" }, { header: "Share of voice", align: "right" }, { header: "Score", align: "right" }]}
            rows={r.engines.map((e) => [
              <span key="n" className="font-medium">
                {e.name}
              </span>,
              <span key="a" className="tabular-nums">
                {e.answers}
                {e.answers < e.checks && <span className="ml-1 text-[12.5px] text-(--n-text-3)">of {e.checks} checks</span>}
              </span>,
              <Ratio key="m" n={e.mentioned} d={e.answers} />,
              <Ratio key="c" n={e.cited} d={e.answers} />,
              e.avgPosition?.toFixed(1) ?? "n/a",
              e.answers ? `${e.sov}%` : "n/a",
              <span key="s" className="tabular-nums font-semibold">
                {e.answers ? e.score : "n/a"}
              </span>,
            ])}
          />
        </CardBody>
      </Card>

      <Grid cols={2} className="mb-4">
        <Card>
          <CardHeader title="Top cited sources" description="Where AI engines get their answers" href={`/ai-visibility?project=${project.id}&tab=sources`} />
          <CardBody>
            <MiniTable
              empty="The answers cited no sources."
              columns={[{ header: "Domain" }, { header: "Cited in", align: "right" }, { header: "Type", align: "right" }]}
              rows={r.sources.slice(0, 7).map((s) => [
                <span key="d" className="inline-flex items-center gap-2">
                  <DomainAvatar domain={s.domain} />
                  <span className={s.type === "you" ? "font-semibold" : ""}>{s.domain}</span>
                </span>,
                <span key="c" className="tabular-nums">
                  {s.answers}/{cur.answers} <span className="text-[12.5px] text-(--n-text-3)">{s.share}%</span>
                </span>,
                s.type === "you" ? <Badge key="t" tone="brand">You</Badge> : s.type === "competitor" ? <Badge key="t" tone="warning">Competitor</Badge> : <span key="t" className="text-(--n-text-3)">Other</span>,
              ])}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Biggest opportunities" description="Prompts where AI engines rarely mention you" href={`/ai-visibility?project=${project.id}&tab=prompts`} />
          <CardBody>
            <MiniTable
              empty="No answered prompts in the last 7 days."
              columns={[{ header: "Prompt" }, { header: "Mentioned", align: "right" }, { header: "Top competitor", align: "right" }]}
              rows={lowest.map((p) => [<span key="p" className="block max-w-[190px] truncate" title={p.prompt}>{p.prompt}</span>, <Ratio key="m" n={p.mentioned} d={p.answers} />, <span key="c" className="text-(--n-text-2)">{p.topCompetitor ?? "n/a"}</span>])}
            />
          </CardBody>
        </Card>
      </Grid>
      {readiness && <ReadinessStrip data={readiness.result} projectId={project.id} />}
      <p className="text-[13px] text-(--n-text-3)">
        Every number is computed from the stored answers of {seen.map((e) => e.name).join(", ")} with web search (last live check {r.lastAt ? timeAgo(r.lastAt) : "n/a"}). API answers can differ from the consumer apps.
      </p>
    </Page>
  );
}

function ReadinessStrip({ data, projectId }: { data: ReadinessResult; projectId: string }) {
  const blocked = data.bots.filter((b) => b.status === "blocked");
  return (
    <Callout tone={blocked.length ? "warning" : "good"} className="mb-4" title="AI crawler readiness (live check)" action={<Link href={`/ai-visibility?project=${projectId}&tab=readiness`} className="text-[13.5px] text-(--n-link) hover:underline">Details →</Link>}>
      {blocked.length ? `${blocked.length} of ${data.bots.length} AI crawlers are blocked by robots.txt (${blocked.map((b) => b.agent).join(", ")}).` : `All ${data.bots.length} AI crawlers can access ${data.domain}.`} llms.txt {data.llms.found ? "is present" : "is missing"}.
    </Callout>
  );
}
