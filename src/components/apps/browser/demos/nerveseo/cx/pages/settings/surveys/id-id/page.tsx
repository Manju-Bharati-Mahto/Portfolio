"use client";

import { useBrand, useData } from "../../../../data/common";
import { ORIGIN } from "../../../../model/inbox/links";
import { Redirect } from "../../../../shim/nav";
import { KIND_META, agentSurveyReport, getSurvey, listInvites, listResponses, surveyStats } from "../../../../model/insights/surveys";
import { MiniTable } from "../../../../ui/mini-table";
import { AgentReportCsv, SurveySettingsButton } from "../../../../parts/insights/survey-settings";
import { num } from "../../../../base/format";
import { Grid, Page, PageHeader } from "../../../../shell/page";
import { BarChart } from "../../../../charts/bar-chart";
import { TrendChart } from "../../../../charts/trend-chart";
import { Badge } from "../../../../ui/badge";
import { Card, CardBody, CardHeader } from "../../../../ui/card";
import { Metric, MetricStrip } from "../../../../ui/metric";
import { DistributionBar } from "../../../../ui/progress";
import { BrandMeta, cxHref } from "../../../../parts/insights/common";
import { SurveyEditor } from "../../../../parts/insights/survey-editor";
import { SurveyResponsesTable, SurveySharePanel } from "../../../../parts/insights/survey-panels";

export default function SurveyPage({ id }: { id: string }) {
  const d = useData(), brand = useBrand(), survey = getSurvey(d, id);
  if (!survey) return <Redirect to="/cx/settings/surveys" />;
  const rows = listResponses(d, id), invites = listInvites(d, id), agentRows = agentSurveyReport(d, id, 90), s = surveyStats(survey, rows, 90);
  const scoreLabel = survey.kind === "nps" ? "NPS" : survey.kind === "csat" ? "CSAT" : "Average score";
  const score = survey.kind === "nps" ? s.nps.score : survey.kind === "csat" ? s.csat.score : s.avg;
  const fmtScore = score == null ? "n/a" : survey.kind === "csat" ? `${score.toFixed(0)}%` : survey.kind === "nps" ? score.toFixed(0) : score.toFixed(2);
  const commented = s.sentiment.positive + s.sentiment.neutral + s.sentiment.negative;
  const hasScale = survey.kind !== "custom" || survey.questions.some((q) => q.type === "rating5" || q.type === "nps");
  const answered = invites.filter((i) => i.responded_at).length;

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX", href: cxHref("/cx", brand.id) }, { label: "Settings", href: cxHref("/cx/settings", brand.id) }, { label: "Surveys", href: cxHref("/cx/settings/surveys", brand.id) }, { label: survey.name }]}
        title={survey.name}
        subject={KIND_META[survey.kind].label}
        description={survey.question || undefined}
        meta={
          <BrandMeta switcher={[brand]} current={brand.id}>
            <Badge tone={survey.status === "active" ? "good" : "warning"}>{survey.status === "active" ? "Collecting responses" : "Paused"}</Badge>
            {survey.auto_send && <Badge tone="info">Auto-send on</Badge>}
            <Badge>Last 90 days</Badge>
          </BrandMeta>
        }
        actions={
          <>
            <SurveySettingsButton
              brand={brand.id}
              surveyId={survey.id}
              kind={survey.kind}
              question={survey.question}
              settings={survey.settings}
              channels={[...new Set(d.tickets.map((t) => t.channel_kind))].sort()}
              classifications={d.settings.classes.filter((n) => !n.hidden).map((n) => ({ id: n.id, label: n.label }))}
              fields={d.settings.fields.filter((f) => f.scope === "ticket" && !f.hidden).map((f) => ({ key: f.key, label: f.label }))}
            />
            <SurveyEditor brand={brand.id} survey={survey} />
          </>
        }
      />
      <Card className="mb-4">
        <CardBody className="py-4">
          <MetricStrip>
            <Metric label={scoreLabel} value={fmtScore} sub={survey.kind === "csat" && s.csat.average != null ? `avg ${s.csat.average.toFixed(2)} / 5` : survey.kind === "nps" && s.nps.n ? `${s.nps.promoters} promoters · ${s.nps.detractors} detractors` : undefined} />
            <Metric label="Responses" value={num(s.n)} sub={`${num(rows.length)} all time`} />
            <Metric label="Response rate (personal links)" value={invites.length ? `${((answered / invites.length) * 100).toFixed(0)}%` : "n/a"} sub={invites.length ? `${answered} of ${invites.length} links answered` : "No personal links yet"} />
            <Metric label="Comments" value={num(commented)} sub={commented ? `${s.sentiment.negative} negative` : "No comments yet"} />
          </MetricStrip>
        </CardBody>
      </Card>
      <Grid cols={3} className="mb-4">
        <Card className="cxl:col-span-2">
          <CardHeader title={`${scoreLabel} trend`} description="Weekly score, last 90 days" />
          <CardBody>
            {hasScale && s.trend.filter((t) => t.score != null).length >= 2 ? (
              <TrendChart data={s.trend} xKey="day" xFormat="day" series={[{ key: "score", label: `${scoreLabel} (week of)` }]} yFormat={survey.kind === "csat" ? "percent" : "raw"} height={220} />
            ) : (
              <p className="py-16 text-center text-[14px] text-text-3">{s.n ? `All ${s.n} scored responses fall in one week (${fmtScore}). The weekly trend appears once responses span two or more weeks.` : "The trend appears after the first scored responses."}</p>
            )}
          </CardBody>
        </Card>
        <SurveySharePanel brand={brand.id} survey={survey} origin={ORIGIN} invites={invites} />
      </Grid>
      {s.n > 0 && (
        <Grid cols={2} className="mb-4">
          {hasScale && survey.kind !== "custom" && (
            <Card>
              <CardHeader title="Score distribution" />
              <CardBody>
                <BarChart data={s.distribution} xKey="score" series={[{ key: "count", label: "Responses" }]} height={200} valueLabels />
              </CardBody>
            </Card>
          )}
          <Card>
            <CardHeader title="Comment sentiment" description="Built-in sentiment analysis of written comments" />
            <CardBody>
              {commented ? (
                <DistributionBar
                  segments={[
                    { label: "Positive", value: s.sentiment.positive, color: "var(--good)" },
                    { label: "Neutral", value: s.sentiment.neutral, color: "var(--text-3)" },
                    { label: "Negative", value: s.sentiment.negative, color: "var(--critical)" },
                  ]}
                />
              ) : (
                <p className="py-6 text-center text-[14px] text-text-3">No written comments yet.</p>
              )}
            </CardBody>
          </Card>
        </Grid>
      )}
      <Card className="mb-4">
        <CardHeader title="Agent-wise CSAT sent" description="Per ticket assignee, last 90 days: survey links created, delivered by email/reply, answered, and scores." actions={agentRows.length ? <AgentReportCsv name={survey.name} rows={agentRows} /> : undefined} />
        <CardBody className="pt-1">
          <MiniTable
            empty="No survey links sent yet."
            columns={[{ header: "Agent" }, { header: "Sent", align: "right" }, { header: "Delivered", align: "right" }, { header: "Responses", align: "right" }, { header: "Response rate", align: "right" }, { header: "Avg score", align: "right" }, { header: "Satisfied", align: "right" }]}
            rows={agentRows.map((r) => [<span key="a" className="font-medium text-text">{r.agent}</span>, num(r.invites), num(r.delivered), num(r.responses), r.responseRate == null ? "n/a" : `${r.responseRate.toFixed(0)}%`, r.avg == null ? "n/a" : r.avg.toFixed(2), r.satisfiedPct == null ? "n/a" : `${r.satisfiedPct.toFixed(0)}%`])}
          />
        </CardBody>
      </Card>
      <SurveyResponsesTable brand={brand.id} survey={survey} rows={rows} />
    </Page>
  );
}
