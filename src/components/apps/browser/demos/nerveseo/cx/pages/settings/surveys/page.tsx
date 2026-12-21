"use client";

import { clock, useBrand, useData } from "../../../data/common";
import { MessageSquareHeart } from "lucide-react";
import Link from "../../../shim/link";
import { csat, nps } from "../../../model/insights/metrics";
import { KIND_META, csatScores, listSurveys, npsScores } from "../../../model/insights/surveys";
import { dateLabel, num, timeAgo } from "../../../base/format";
import { Page, PageHeader } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { Card, CardBody, CardHeader } from "../../../ui/card";
import { EmptyState } from "../../../ui/feedback";
import { Metric, MetricStrip } from "../../../ui/metric";
import { BrandMeta, cxHref } from "../../../parts/insights/common";
import { SurveyEditor } from "../../../parts/insights/survey-editor";

export default function SurveysPage() {
  const d = useData(), brand = useBrand(), now = clock(), from = now - 90 * 86400000, prev = from - 90 * 86400000, surveys = listSurveys(d);
  const c = csat(csatScores(d, from, now)), cp = csat(csatScores(d, prev, from)), n = nps(npsScores(d, from, now)), npv = nps(npsScores(d, prev, from));
  const total = surveys.reduce((s, x) => s + x.responses, 0);
  const pts = (a: number | null, b: number | null) => (a == null || b == null ? null : `${a - b >= 0 ? "+" : ""}${(a - b).toFixed(1)} vs previous 90 days`);

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX", href: cxHref("/cx", brand.id) }, { label: "Settings", href: cxHref("/cx/settings", brand.id) }, { label: "Surveys" }]}
        title="Surveys"
        subject={brand.name}
        description="CSAT, NPS and custom feedback surveys with public links, per-ticket links and automatic sending after tickets are solved."
        meta={<BrandMeta switcher={[brand]} current={brand.id}><Badge>Last 90 days</Badge></BrandMeta>}
        actions={<SurveyEditor brand={brand.id} />}
      />
      <Card className="mb-4">
        <CardBody className="py-4">
          <MetricStrip>
            <Metric label="CSAT" value={c.score == null ? "n/a" : `${c.score.toFixed(0)}%`} sub={c.score == null ? "No ratings yet" : `${c.n} ratings · avg ${c.average?.toFixed(2)} / 5`} info="Share of 4–5 ratings (CSAT surveys plus ticket ratings)." />
            <Metric label="NPS" value={n.score == null ? "n/a" : n.score.toFixed(0)} sub={n.score == null ? "No NPS responses yet" : pts(n.score, npv.score) ?? `${n.n} responses`} info="% promoters (9–10) − % detractors (0–6)." />
            <Metric label="Promoters / detractors" value={n.n ? `${n.promoters} / ${n.detractors}` : "n/a"} sub={n.n ? `${n.passives} passives` : undefined} />
            <Metric label="CSAT trend" value={pts(c.score, cp.score) ? `${(c.score! - cp.score!) >= 0 ? "+" : ""}${(c.score! - cp.score!).toFixed(1)} pts` : "n/a"} sub="vs previous 90 days" />
            <Metric label="Responses (all time)" value={num(total)} sub={`${surveys.length} survey${surveys.length === 1 ? "" : "s"}`} />
          </MetricStrip>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Your surveys" />
        {surveys.length === 0 ? (
          <EmptyState icon={<MessageSquareHeart className="h-5 w-5" />} title="No surveys yet" description="Create a CSAT or NPS survey, share its public link or send a personal link per ticket. Responses and scores appear here." action={<SurveyEditor brand={brand.id} />} />
        ) : (
          <CardBody className="pt-1">
            <div className="divide-y divide-border">
              {surveys.map((s) => {
                const score = s.kind === "nps" ? nps(s.scores).score : s.kind === "csat" ? csat(s.scores).score : null;
                return (
                  <Link key={s.id} href={cxHref(`/cx/settings/surveys/${s.id}`, brand.id)} className="-mx-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md px-2 py-3 hover:bg-surface-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium text-text">{s.name}</span>
                        <Badge tone="brand">{KIND_META[s.kind].label}</Badge>
                        {s.status === "paused" && <Badge tone="warning">Paused</Badge>}
                        {s.auto_send && <Badge tone="info">Auto-send</Badge>}
                      </div>
                      <div className="truncate text-[13px] text-text-3">{s.question || `${s.questions.length} questions`} · created {dateLabel(s.created_at)}</div>
                    </div>
                    <div className="text-right text-[14px]">
                      <div className="font-semibold text-text">{score == null ? "n/a" : s.kind === "nps" ? score.toFixed(0) : `${score.toFixed(0)}%`}</div>
                      <div className="text-[13px] text-text-3">{s.kind === "custom" ? "custom" : `${KIND_META[s.kind].label}, 90 days`}</div>
                    </div>
                    <div className="w-28 text-right text-[14px]">
                      <div className="font-semibold text-text">{num(s.responses)}</div>
                      <div className="text-[13px] text-text-3">{s.last_response ? `last ${timeAgo(s.last_response)}` : "no responses"}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardBody>
        )}
      </Card>
    </Page>
  );
}
