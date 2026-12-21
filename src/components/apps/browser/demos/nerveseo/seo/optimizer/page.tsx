import { CheckCircle2, Circle, CircleDot } from "lucide-react";
import { Link, type PageProps } from "../router";
import { AgentAudit } from "./agents/agent-audit";
import { DraftEditor } from "./editor";
import { OptimizerEmpty, OptimizerHeader } from "./page-parts";
import { ScoreFlash } from "./score-flash";
import { Bar10, fmt10, SeverityBadge, tone10 } from "./ui";
import { Grid, Page } from "../shell/page";
import { useData } from "../store";
import { Badge } from "../ui/badge";
import { Card, CardBody, CardHeader } from "../ui/card";
import { timeAgo } from "@/lib/demos/nerveseo-format";
import { bySeverity } from "@/lib/demos/nerveseo-optimizer-analyze";
import { featureById } from "@/lib/demos/nerveseo-optimizer-features";
import { moduleScores, workflowState } from "@/lib/demos/nerveseo-optimizer-progress";
import { cn } from "@/lib/cn";
import { loadAgentAudit, loadOptimizer, verifiedScore } from "./data";

export default function OptimizerDashboard({ sp }: PageProps) {
  const all = useData();
  const data = loadOptimizer(all, sp, { revisions: true });
  const { draft, report, bundle } = data;
  if (!draft || !report || !bundle)
    return (
      <Page>
        <OptimizerHeader data={data} title="Dashboard" description="AI Pre-Publish SEO & Content Optimizer: audit → explain → recommend → apply → re-score → publish." basePath="/optimizer" />
        <OptimizerEmpty />
      </Page>
    );
  const agents = loadAgentAudit(all, draft, bundle, report);
  const steps = workflowState(draft, report, bundle, data.revisions.map((r) => r.kind));
  const modules = moduleScores(report);
  const issues = report.findings.filter((f) => f.severity).sort(bySeverity).slice(0, 12);
  const q = `?doc=${draft.id}`;
  // Fixes and restores change the text from outside the editor, so it starts again with the new text.
  const textVersion = data.revisions.filter((r) => r.kind !== "edit").at(-1)?.id ?? "";
  return (
    <Page wide>
      <OptimizerHeader data={data} title="Dashboard" description="Write or paste the article, watch the score, then work through the module tabs above." basePath="/optimizer" />
      <DraftEditor key={`${draft.id}:${textVersion}`} draft={draft} bundle={bundle} others={data.others} verified={verifiedScore(agents)} />

      <div className="mt-4">
        <AgentAudit draftId={draft.id} {...agents} />
      </div>

      <Card className="mt-4">
        <CardHeader title="Workflow" description="Brief → write → audit → score → prioritize → optimize → apply → re-score → pre-publish check → publish" />
        <CardBody>
          <ol className="grid gap-2 @2xl:grid-cols-2 @4xl:grid-cols-5">
            {steps.map((s) => (
              <li key={s.n} className={cn("rounded-md border px-3 py-2", s.current ? "border-(--n-brand) bg-(--n-brand-soft)" : "border-(--n-border)")}>
                <div className="flex items-center gap-1.5 text-[14px] font-medium text-(--n-text)">
                  {s.done ? <CheckCircle2 className="h-4 w-4 text-(--n-good-ink)" /> : s.current ? <CircleDot className="h-4 w-4 text-(--n-brand-ink)" /> : <Circle className="h-4 w-4 text-(--n-text-3)" />}
                  {s.n}. {s.label}
                </div>
                <div className="mt-0.5 text-[13px] text-(--n-text-3)">{s.detail}</div>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>

      <h2 className="mt-6 mb-2 text-[16px] font-semibold text-(--n-text)">Modules</h2>
      <Grid cols={4}>
        {modules.map((m) => (
          <Link key={m.id} href={`/optimizer/${m.id}${q}`} className="rounded-lg border border-(--n-border) bg-(--n-surface) p-3 shadow-(--n-shadow-sm) hover:border-(--n-brand)">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14.5px] font-semibold text-(--n-text)">{m.label}</span>
              {m.checks ? <Badge tone={tone10(m.score)}>{fmt10(m.score)}</Badge> : <Badge tone="brand">Tools</Badge>}
            </div>
            {m.checks ? (
              <>
                <Bar10 value={m.score} className="mt-2" />
                <div className="mt-1 text-[13px] text-(--n-text-3)">
                  {m.issues ? `${m.issues} issue${m.issues === 1 ? "" : "s"}${m.critical ? `, ${m.critical} critical` : ""}` : "No issues"} · {m.measured}/{m.checks} checks measured
                </div>
              </>
            ) : (
              <div className="mt-2 text-[13px] text-(--n-text-3)">{m.id === "workflow" ? "Checklist, blockers, history, publish" : m.id === "reporting" ? "Scores, severity, before vs after" : m.id === "ai-optimization" ? "Fix-it list, apply & re-score" : "Content briefs before writing"}</div>
            )}
          </Link>
        ))}
      </Grid>

      <Grid cols={2} className="mt-4">
        <Card>
          <CardHeader title="Priority issues" description="Most severe first. Open one to see the fix." href={`/optimizer/reporting${q}`} />
          <CardBody>
            {issues.length ? (
              <ul className="divide-y divide-(--n-border)">
                {issues.map((f) => {
                  const def = featureById(f.feature)!;
                  return (
                    <li key={f.feature} className="py-2">
                      <Link href={`/optimizer/${def.module}${q}#${def.id}`} className="group block">
                        <div className="flex items-center gap-2">
                          <SeverityBadge severity={f.severity} />
                          <span className="text-[14px] font-medium text-(--n-text) group-hover:text-(--n-link)">{def.name}</span>
                        </div>
                        <div className="mt-0.5 text-[13.5px] text-(--n-text-2)">{f.blocker ?? f.summary}</div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[14px] text-(--n-text-2)">No open issues.</p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="All drafts" description={`${data.drafts.length} draft${data.drafts.length === 1 ? "" : "s"}`} />
          <CardBody>
            <ul className="divide-y divide-(--n-border)">
              {data.drafts.slice(0, 12).map((d) => (
                <li key={d.id} className="flex items-center gap-2 py-2">
                  <Link href={`/optimizer?doc=${d.id}`} className={cn("min-w-0 flex-1", d.id === draft.id && "font-medium")}>
                    <span className="block truncate text-[14px] text-(--n-text) hover:text-(--n-link)">{d.title || "Untitled draft"}</span>
                    <span className="block truncate text-[12.5px] text-(--n-text-3)">
                      {d.keyword || "no keyword"} · {d.status} · {timeAgo(d.updatedAt)}
                    </span>
                  </Link>
                  {d.baselineScore != null && d.score != null && d.baselineScore !== d.score && <span className="text-[12.5px] text-(--n-text-3) tabular-nums">{d.baselineScore.toFixed(1)} →</span>}
                  <Badge tone={tone10(d.score)}>{fmt10(d.score)}</Badge>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </Grid>
      <ScoreFlash />
    </Page>
  );
}
