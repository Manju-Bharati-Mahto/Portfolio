import type { PageProps } from "../../router";
import { useData } from "../../store";
import { AgentAudit } from "../agents/agent-audit";
import { FindingCard } from "../finding-card";
import { OptimizerEmpty, OptimizerHeader } from "../page-parts";
import { FixItList, SectionRewriter } from "../panels/ai";
import { BriefGenerator } from "../panels/planning";
import { BeforeAfter, IssuesTable, Recommendations } from "../panels/reporting";
import { SchemaPanel } from "../panels/schema";
import { AuthorForm, CtaForm, LinkCheckPanel, ResearchPanel, SerpPreview, SitePagesPanel, TechnicalForm } from "../panels/settings";
import { Blockers, Checklist, ExportCard, HistoryTable, WorkflowSteps } from "../panels/workflow";
import { ScoreCard } from "../score-card";
import { ScoreFlash } from "../score-flash";
import { Bar10 } from "../ui";
import { Grid, Page } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { Card, CardBody } from "../../ui/card";
import { featuresOf, moduleById } from "@/lib/demos/nerveseo-optimizer-features";
import { moduleScores, workflowState } from "@/lib/demos/nerveseo-optimizer-progress";
import { listBriefs } from "@/lib/demos/nerveseo-optimizer-store";
import type { ModuleId } from "@/lib/demos/nerveseo-optimizer-types";
import OptimizerDashboard from "../page";
import { optimizerState } from "@/lib/demos/nerveseo-optimizer-seed";
import { loadAgentAudit, loadOptimizer, verifiedScore } from "../data";

export default function OptimizerModulePage({ params, sp }: PageProps) {
  const all = useData();
  const mod = moduleById(params.module);
  if (!mod) return <OptimizerDashboard params={params} sp={sp} />;
  const id = mod.id as ModuleId;
  const data = loadOptimizer(all, sp, { revisions: id === "workflow" || id === "reporting" });
  const basePath = `/optimizer/${id}`;
  const header = <OptimizerHeader data={data} title={mod.label} description={mod.description} basePath={basePath} />;

  if (id === "content-planning") {
    const briefs = listBriefs(optimizerState(all));
    return (
      <Page>
        {header}
        <BriefGenerator
          key={`${sp.q ?? ""}|${sp.db ?? ""}`}
          briefs={briefs}
          aiOn={data.aiOn}
          serpOn={data.serpOn}
          defaultKeyword={data.draft?.keyword}
          defaultDb={data.draft?.meta.db}
          query={{ q: sp.q, db: sp.db }}
        />
        <ScoreFlash />
      </Page>
    );
  }

  const { draft, report, bundle } = data;
  if (!draft || !report || !bundle)
    return (
      <Page>
        {header}
        <OptimizerEmpty />
      </Page>
    );

  const checks = featuresOf(id).filter((f) => f.kind === "check");
  const score = moduleScores(report).find((m) => m.id === id)!;
  const findingOf = (fid: string) => report.findings.find((f) => f.feature === fid)!;
  const agents = id === "reporting" ? loadAgentAudit(all, draft, bundle, report) : null;

  const panels: Partial<Record<ModuleId, React.ReactNode>> = {
    "search-intent": <ResearchPanel draft={draft} research={bundle.research} serpOn={data.serpOn} />,
    "on-page": <SerpPreview draft={draft} />,
    eeat: <AuthorForm draft={draft} />,
    "links-ux": <LinkCheckPanel draftId={draft.id} links={bundle.links} />,
    "internal-linking": <SitePagesPanel draft={draft} />,
    conversion: <CtaForm draft={draft} />,
    schema: <SchemaPanel key={draft.updatedAt} draft={draft} />,
    technical: <TechnicalForm key={draft.updatedAt} draft={draft} live={bundle.live} />,
    ux: <TechnicalForm key={draft.updatedAt} draft={draft} live={bundle.live} />,
    workflow: (
      <div className="space-y-4">
        <Grid cols={2}>
          <WorkflowSteps steps={workflowState(draft, report, bundle, data.revisions.map((r) => r.kind))} />
          <div className="space-y-4">
            <Blockers report={report} draftId={draft.id} />
            <ExportCard draftId={draft.id} />
          </div>
        </Grid>
        <Checklist draft={draft} report={report} />
        <HistoryTable draftId={draft.id} revisions={data.revisions} />
      </div>
    ),
    reporting: (
      <div className="space-y-4">
        <Grid cols={2}>
          <ScoreCard report={report} draftId={draft.id} baseline={draft.baselineScore} verified={agents && verifiedScore(agents)} />
          <BeforeAfter revisions={data.revisions} report={report} />
        </Grid>
        {agents && <AgentAudit draftId={draft.id} {...agents} />}
        <Recommendations report={report} ai={data.aiStale ? null : bundle.ai} draftId={draft.id} />
        <Card>
          <CardBody className="pt-4">
            <IssuesTable report={report} draftId={draft.id} />
          </CardBody>
        </Card>
      </div>
    ),
    "ai-optimization": (
      <div className="space-y-4">
        <FixItList report={report} draftId={draft.id} aiOn={data.aiOn} />
        <SectionRewriter draft={draft} aiOn={data.aiOn} />
      </div>
    ),
  };

  return (
    <Page wide>
      {header}
      {checks.length > 0 && (
        <Card className="mb-4">
          <CardBody className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4">
            <div className="min-w-[200px] flex-1">
              <div className="text-[13px] text-(--n-text-3)">{mod.label} score</div>
              <Bar10 value={score.score} className="max-w-sm" />
            </div>
            <div className="flex flex-wrap gap-1.5 text-[13px]">
              <Badge tone={score.critical ? "critical" : "neutral"}>{score.critical} critical</Badge>
              <Badge tone={score.issues ? "warning" : "good"}>{score.issues} issues</Badge>
              <Badge>
                {score.measured}/{score.checks} checks measured
              </Badge>
              <Badge tone="brand">Overall {report.overall?.toFixed(1) ?? "n/a"}/10</Badge>
            </div>
          </CardBody>
        </Card>
      )}
      {panels[id] && <div className="mb-4">{panels[id]}</div>}
      {checks.length > 0 && (
        <div className="space-y-3">
          {checks.map((def) => (
            <FindingCard key={def.id} def={def} finding={findingOf(def.id)} draftId={draft.id} aiOn={data.aiOn} />
          ))}
        </div>
      )}
      <ScoreFlash />
    </Page>
  );
}
