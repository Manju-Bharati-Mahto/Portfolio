import type { PageProps } from "../../../router";
import { NotFound } from "../../../shell/not-found";
import { useData } from "../../../store";
import { listProjects } from "@/lib/demos/nerveseo-data";
import { findReport } from "@/lib/demos/nerveseo-reports-data";
import { ReportBuilder } from "../../report-builder";
import { Page, PageHeader } from "../../../shell/page";

export default function EditReportPage({ params }: PageProps) {
  const data = useData();
  const report = findReport(data.reports, data.projects, params.id);
  if (!report) return <NotFound />;
  return (
    <Page>
      <PageHeader breadcrumbs={[{ label: "My Reports", href: "/reports" }, { label: report.title, href: `/reports/${report.id}` }, { label: "Edit" }]} title="Edit report" subject={report.title} />
      <ReportBuilder key={report.id} projects={listProjects(data)} initial={report} />
    </Page>
  );
}
