"use client";

import { BarChart3, PlugZap } from "lucide-react";
import type { ReactNode } from "react";
import { Page, PageHeader } from "../../shell/page";
import { ShowHidden } from "../../shell/hideable";
import { ScopePicker } from "../scope-picker";
import { BrandSwitcher } from "../brand-switcher";
import { Badge } from "../../ui/badge";
import { ButtonLink } from "../../ui/button";
import { Card } from "../../ui/card";
import { EmptyState } from "../../ui/feedback";
import type { ReportCtx } from "../../model/reports/data";
import { ReportFilterBar, ReportProvider } from "./kit";

const cx = (path: string, brand: string) => `${path}?brand=${encodeURIComponent(brand)}`;

export function ReportFrame({
  ctx,
  page,
  title,
  description,
  source = "Source: stored mentions and tickets",
  mediaOptions = [],
  filters = { scope: true, media: true },
  actions,
  children,
}: {
  ctx: ReportCtx;

  page: string;
  title: string;
  description?: ReactNode;
  source?: string;
  mediaOptions?: { id: string; label: string; count?: number }[];
  filters?: { scope?: boolean; media?: boolean; basis?: boolean; date?: boolean };
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Page wide>
      <PageHeader
        className="mb-3"
        breadcrumbs={[{ label: "CX", href: cx("/cx", ctx.brandId) }, { label: "Reports", href: cx("/cx/reports", ctx.brandId) }, { label: title }]}
        title={title}
        description={description}
        meta={
          <>
            <BrandSwitcher brands={[ctx.d.brand]} current={ctx.brandId} />
            <Badge>{source}</Badge>
          </>
        }
        actions={
          <>
            {actions}
            <ShowHidden scope={`cx-reports.${page}`} />
          </>
        }
      />
      {filters.date !== false && (
        <ReportFilterBar
          scope={filters.scope ? <ScopePicker options={ctx.scope.options} placeholder={`All of ${ctx.brandName}`} /> : undefined}
          range={ctx.filters.range}
          today={ctx.today}
          media={ctx.filters.media}
          mediaOptions={mediaOptions}
          basis={ctx.filters.basis}
          showBasis={filters.basis}
          showMedia={filters.media}
        />
      )}
      <ReportProvider brand={ctx.brandId} ai>
        <div className="space-y-4">{children}</div>
      </ReportProvider>
    </Page>
  );
}

export function ReportEmpty({ brand, what, kind = "listening" }: { brand: string; what: string; kind?: "listening" | "tickets" | "tasks" | "surveys" }) {
  const cta =
    kind === "listening" ? (
      <div className="flex flex-wrap justify-center gap-2">
        <ButtonLink href={cx("/cx/listening/topics", brand)} variant="primary">Set up listening topics</ButtonLink>
        <ButtonLink href={cx("/cx/settings/channels", brand)}>Connect channels</ButtonLink>
      </div>
    ) : kind === "tickets" ? (
      <div className="flex flex-wrap justify-center gap-2">
        <ButtonLink href={cx("/cx/settings/channels", brand)} variant="primary">Connect a channel</ButtonLink>
        <ButtonLink href={cx("/cx/inbox", brand)}>Open tickets</ButtonLink>
      </div>
    ) : kind === "tasks" ? (
      <ButtonLink href={cx("/cx/tasks", brand)} variant="primary">Open tasks</ButtonLink>
    ) : (
      <ButtonLink href={cx("/cx/settings/surveys", brand)} variant="primary">Set up a survey</ButtonLink>
    );
  return (
    <Card>
      <EmptyState icon={kind === "listening" ? <BarChart3 className="h-5 w-5" /> : <PlugZap className="h-5 w-5" />} title="No data for this scope and period" description={`${what} Widen the date range or scope, or connect sources.`} action={cta} />
    </Card>
  );
}
