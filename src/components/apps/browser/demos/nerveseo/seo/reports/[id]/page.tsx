import type { PageProps } from "../../router";
import { Pencil } from "lucide-react";
import { NotFound } from "../../shell/not-found";
import { useData } from "../../store";
import { timeAgo } from "@/lib/demos/nerveseo-format";
import { findReport } from "@/lib/demos/nerveseo-reports-data";
import { loadReportData } from "@/lib/demos/nerveseo-reports-build";
import { templateById } from "@/lib/demos/nerveseo-reports-templates";
import { ReportDocument } from "../report-document";
import { Page, PageHeader } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { ButtonLink } from "../../ui/button";
import { PrintButton } from "../../ui/print-button";
import { DuplicateReportButton } from "./report-actions";

export default function ReportPage({ params }: PageProps) {
  const all = useData();
  const report = findReport(all.reports, all.projects, params.id);
  if (!report) return <NotFound />;
  const data = loadReportData(all, report);
  return (
    <Page>
      <div className="no-print">
        <PageHeader
          breadcrumbs={[{ label: "My Reports", href: "/reports" }, { label: report.title }]}
          title={report.title}
          meta={
            <>
              <Badge tone="brand">{templateById(report.template)?.name ?? report.template}</Badge>
              <span className="text-[13px] text-(--n-text-3)">
                {report.sections.length} sections · updated {timeAgo(report.updated_at)}
              </span>
            </>
          }
          actions={
            <>
              <ButtonLink href={`/reports/${report.id}/edit`}>
                <Pencil className="h-4 w-4" /> Edit
              </ButtonLink>
              <DuplicateReportButton id={report.id} />
              <PrintButton />
            </>
          }
        />
        <p className="-mt-2 mb-4 text-[13.5px] text-(--n-text-3)">The report renders with current data every time you open it. Use Export PDF and choose “Save as PDF” (A4) in the print dialog.</p>
      </div>
      <ReportDocument report={report} data={data} />
    </Page>
  );
}
