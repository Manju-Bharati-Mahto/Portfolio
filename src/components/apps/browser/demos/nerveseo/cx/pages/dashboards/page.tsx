"use client";

import { LayoutGrid } from "lucide-react";
import Link from "../../shim/link";
import { useReportPage } from "../../data/reports";
import { listDashboards } from "../../model/insights/dashboards";
import { SOURCES } from "../../model/insights/widget-defs";
import { dateLabel } from "../../base/format";
import { Hideable, ShowHidden } from "../../shell/hideable";
import { Page, PageHeader } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { Card } from "../../ui/card";
import { EmptyState } from "../../ui/feedback";
import { BrandMeta, cxHref } from "../../parts/insights/common";
import { NewDashboardButton } from "../../parts/insights/new-dashboard";

export default function DashboardsPage() {
  const { d: data, brand } = useReportPage();
  const list = listDashboards(data);
  const names = new Map(data.agents.map((a) => [a.id, a.name]));
  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX", href: cxHref("/cx", brand.id) }, { label: "Dashboards" }]}
        title="Dashboards"
        subject={brand.name}
        description="Build your own BI dashboards across tickets, messages, mentions, survey responses and quality reviews."
        meta={<BrandMeta switcher={[brand]} current={brand.id} />}
        actions={
          <>
            <ShowHidden scope="cx-dashboards" />
            <NewDashboardButton brand={brand.id} />
          </>
        }
      />
      {list.length === 0 ? (
        <Card>
          <EmptyState icon={<LayoutGrid className="h-5 w-5" />} title="No dashboards yet" description="Start from a template (support performance, voice of customer) or a blank canvas, then add and arrange widgets." action={<NewDashboardButton brand={brand.id} />} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 cmd:grid-cols-2 cxl:grid-cols-3">
          {list.map((d) => {
            const sources = [...new Set(d.widgets.map((w) => SOURCES[w.source].label))];
            return (
              <Hideable key={d.id} id={`cx-dashboards.${d.id}`} label={d.name}>
                <Link href={cxHref(`/cx/dashboards/${d.id}`, brand.id)} className="block h-full rounded-lg border border-border bg-surface p-4 shadow-card hover:border-border-strong">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold text-text">{d.name}</div>
                      <div className="mt-0.5 line-clamp-2 text-[13.5px] text-text-3">{d.description || "No description"}</div>
                    </div>
                    <Badge tone={d.shared ? "good" : "neutral"}>{d.shared ? "Shared" : "Private"}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {sources.length ? sources.map((s) => <Badge key={s}>{s}</Badge>) : <span className="text-[13px] text-text-3">No widgets</span>}
                  </div>
                  <div className="mt-3 text-[13px] text-text-3">
                    {d.widgets.length} widget{d.widgets.length === 1 ? "" : "s"} · updated {dateLabel(d.updated_at)}{names.has(d.created_by) ? ` · by ${names.get(d.created_by)}` : ""}
                  </div>
                </Link>
              </Hideable>
            );
          })}
        </div>
      )}
    </Page>
  );
}
