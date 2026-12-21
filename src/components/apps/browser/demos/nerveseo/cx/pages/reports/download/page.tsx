"use client";

import { useReportPage } from "../../../data/reports";
import { fieldColumns, listFiles, listSchedules, listTemplates } from "../../../model/insights/exports";
import { DownloadCentre } from "../../../parts/insights/download-centre";
import { ReportFrame } from "../../../parts/reports/frame";

export default function DownloadCentrePage() {
  const { d, ctx } = useReportPage();
  return (
    <ReportFrame
      ctx={ctx}
      page="download"
      title="Download centre"
      description="Export ticket and message data now, manage export templates, schedule emailed exports and re-download recent files."
      source="Source: stored tickets and messages"
      filters={{ date: false }}
    >
      <DownloadCentre templates={listTemplates(d)} schedules={listSchedules(d)} files={listFiles(d)} fieldColumns={fieldColumns(d)} />
    </ReportFrame>
  );
}
