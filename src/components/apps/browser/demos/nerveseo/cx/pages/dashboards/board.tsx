"use client";

import { LayoutGrid } from "lucide-react";
import { useMemo } from "react";
import { dateTimeLabel } from "../../base/format";
import { useReportPage } from "../../data/reports";
import { listDashboards, runWidget } from "../../model/insights/dashboards";
import { BrandMeta, cxHref } from "../../parts/insights/common";
import { DashboardBoard } from "../../parts/insights/dashboard-board";
import { Page, PageHeader } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { ButtonLink } from "../../ui/button";
import { Card } from "../../ui/card";
import { EmptyState } from "../../ui/feedback";
import { PrintButton } from "../../ui/print-button";

export default function DashboardPage({ id }: { id: string }) {
  const { d, brand, sp } = useReportPage();
  const board = listDashboards(d).find((x) => x.id === id);
  const results = useMemo(() => Object.fromEntries((board?.widgets ?? []).map((w) => [w.id, runWidget(d, w, board?.filters)])), [d, board]);
  const options = useMemo(() => {
    const unique = (xs: string[]) => [...new Set(xs)].filter(Boolean).sort();
    return {
      channels: unique([...d.tickets.map((t) => t.channel_kind), ...d.mentions.map((m) => m.source)]),
      tags: unique([...d.tickets, ...d.mentions].flatMap((x) => x.tags)),
      fields: d.settings.fields.filter((f) => f.scope === "ticket" && !f.hidden && !f.encrypted).map((f) => ({ key: f.key, label: f.label, options: f.options ?? [] })),
      classifications: d.settings.classes.filter((n) => !n.hidden).map((n) => ({ id: n.id, label: n.label })),
    };
  }, [d]);
  const crumbs = [{ label: "CX", href: cxHref("/cx", brand.id) }, { label: "Dashboards", href: cxHref("/cx/dashboards", brand.id) }];
  if (!board)
    return (
      <Page>
        <PageHeader breadcrumbs={crumbs} title="Dashboard" />
        <Card>
          <EmptyState icon={<LayoutGrid className="h-5 w-5" />} title="Dashboard not found" description="It was deleted, or it is private to someone else." action={<ButtonLink href={cxHref("/cx/dashboards", brand.id)} variant="primary">All dashboards</ButtonLink>} />
        </Card>
      </Page>
    );
  const print = sp.print === "1";
  const creator = d.agents.find((a) => a.id === board.created_by)?.name;
  const shares = d.reports.shares.filter((s) => s.dashboard_id === board.id);
  return (
    <Page wide>
      <PageHeader
        breadcrumbs={[...crumbs, { label: board.name }]}
        title={board.name}
        subject={brand.name}
        description={board.description || undefined}
        meta={
          print ? (
            <Badge>Generated {dateTimeLabel(new Date())}</Badge>
          ) : (
            <BrandMeta switcher={[brand]} current={brand.id}>
              <Badge tone={board.shared ? "good" : "neutral"}>{board.shared ? "Shared with brand" : "Private"}</Badge>
              {creator && <Badge>By {creator}</Badge>}
              {shares.length > 0 && <Badge tone="info">{shares.length} public link{shares.length > 1 ? "s" : ""}</Badge>}
            </BrandMeta>
          )
        }
        actions={
          print ? (
            <>
              <ButtonLink href={cxHref(`/cx/dashboards/${board.id}`, brand.id)}>Back to editor</ButtonLink>
              <PrintButton label="Print / PDF" />
            </>
          ) : undefined
        }
      />
      <DashboardBoard brand={brand.id} meta={board} results={results} options={options} print={print} shares={shares} />
    </Page>
  );
}
