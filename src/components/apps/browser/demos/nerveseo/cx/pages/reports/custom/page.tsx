"use client";

import { useReportPage } from "../../../data/reports";
import { FileSpreadsheet, LayoutGrid } from "lucide-react";
import Link from "../../../shim/link";
import { listDashboards } from "../../../model/insights/dashboards";
import { listTemplates } from "../../../model/insights/exports";
import { SOURCES } from "../../../model/insights/widget-defs";
import { dateLabel } from "../../../base/format";
import { NewDashboardButton } from "../../../parts/insights/new-dashboard";
import { ReportFrame } from "../../../parts/reports/frame";
import { Badge } from "../../../ui/badge";
import { ButtonLink } from "../../../ui/button";
import { Card, CardBody, CardHeader } from "../../../ui/card";
import { EmptyState } from "../../../ui/feedback";
import { MiniTable } from "../../../ui/mini-table";


export default function CustomReportsPage() {
  const { brand, ctx } = useReportPage();
  const list = listDashboards(ctx.d);
  const templates = listTemplates(ctx.d);
  const names = new Map(ctx.d.agents.map((a) => [a.id, a.name]));
  const q = `?brand=${encodeURIComponent(brand.id)}`;

  return (
    <ReportFrame
      ctx={ctx}
     
      page="custom"
      title="Custom Reports"
      description="Build your own reports from widgets over tickets, messages, mentions, surveys and quality reviews. Custom reports are saved as dashboards."
      source="Source: stored CX records"
      filters={{ date: false }}
      actions={<NewDashboardButton brand={brand.id} />}
    >
      <Card>
        <CardHeader title={`Your custom reports (${list.length})`} description="Shared reports and your private ones. Open a report to add widgets, filter it, share it or export it." />
        <CardBody className="pt-1">
          {list.length === 0 ? (
            <EmptyState
              icon={<LayoutGrid className="h-5 w-5" />}
              title="No custom reports yet"
              description="Start from a template (support performance, voice of customer) or a blank canvas, then add and arrange widgets."
              action={<NewDashboardButton brand={brand.id} />}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 cmd:grid-cols-2 cxl:grid-cols-3">
              {list.map((d) => {
                const sources = [...new Set(d.widgets.map((w) => SOURCES[w.source].label))];
                return (
                  <Link key={d.id} href={`/cx/dashboards/${d.id}${q}`} className="block min-w-0 rounded-md border border-border bg-surface p-3 hover:border-border-strong hover:bg-surface-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-semibold text-text">{d.name}</div>
                        <div className="mt-0.5 line-clamp-2 text-[13.5px] text-text-3">{d.description || "No description"}</div>
                      </div>
                      <Badge tone={d.shared ? "good" : "neutral"}>{d.shared ? "Shared" : "Private"}</Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {sources.length ? sources.map((s) => <Badge key={s}>{s}</Badge>) : <span className="text-[13px] text-text-3">No widgets</span>}
                    </div>
                    <div className="mt-2 text-[13px] text-text-3">
                      {d.widgets.length} widget{d.widgets.length === 1 ? "" : "s"} · updated {dateLabel(d.updated_at)}
                      {names.has(d.created_by) ? ` · by ${names.get(d.created_by)}` : ""}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title={`Export templates (${templates.length})`}
          description="Custom column sets for ticket and message exports. Create, edit and schedule them in the Download centre."
        />
        <CardBody className="pt-1">
          <MiniTable
            columns={[{ header: "Template" }, { header: "Data" }, { header: "Columns", align: "right" }, { header: "TAT hours", className: "hidden csm:table-cell" }]}
            rows={templates.map((t) => [
              <span key="n" className="flex min-w-0 items-center gap-1.5 font-medium text-text">
                <span className="truncate">{t.name}</span>
                {t.builtin && <Badge>Built-in</Badge>}
              </span>,
              t.source === "messages" ? "Messages" : "Tickets",
              t.columns.length,
              t.basis === "business" ? "Business" : "Calendar",
            ])}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <ButtonLink size="sm" variant="primary" href={`/cx/reports/download${q}`}>
              Open Download centre
            </ButtonLink>
            <ButtonLink size="sm" href={`/cx/reports/one-click${q}`}>
              <FileSpreadsheet className="h-3.5 w-3.5" /> One-click report
            </ButtonLink>
          </div>
        </CardBody>
      </Card>
    </ReportFrame>
  );
}
