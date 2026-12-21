"use client";

import { useReportPage } from "../../../data/reports";
import { mediaLabel } from "../../../model/ops/model";
import { rangeLabel } from "../../../model/reports/model";
import { oneClickPreview } from "../../../model/reports/one-click";
import { ReportEmpty, ReportFrame } from "../../../parts/reports/frame";
import { OneClickReport } from "../../../parts/reports/one-click";


export default function OneClickReportPage() {
  const { brand, ctx } = useReportPage();
  const preview = oneClickPreview(ctx);
  const f = ctx.filters;
  const filters: Record<string, string> = { from: f.range.from, to: f.range.to, basis: f.basis, interval: f.interval, ...f.scope };
  if (f.media.length) filters.media = f.media.join(",");
  const hasData = preview.conversations + preview.tickets > 0;

  return (
    <ReportFrame
      ctx={ctx}
     
      page="one-click"
      title="One-Click Report"
      description="Download Share of Voice, Sentiment Analysis or Ticketing as one Excel workbook for the selected period and scope."
      mediaOptions={preview.mediaOptions}
      filters={{ scope: true, media: true }}
    >
      {!hasData && <ReportEmpty brand={brand.id} what="A one-click report bundles every widget of a report (listening mentions and tickets) into one workbook." />}
      <OneClickReport
        filters={filters}
        summary={{
          period: rangeLabel(f.range),
          scope: ctx.scope.isDefault ? `All of ${brand.name}` : ctx.scope.label,
          media: f.media.length ? f.media.map(mediaLabel).join(", ") : "All",
          basis: f.basis === "created" ? "Created date" : "Publish date",
        }}
        counts={{ conversations: preview.conversations, tickets: preview.tickets }}
        downloadHref={`/cx/reports/download?brand=${encodeURIComponent(brand.id)}`}
        hasData={hasData}
      />
    </ReportFrame>
  );
}
