import type { PageProps } from "../../router";
import { database } from "@/lib/demos/nerveseo-format";
import { listProjects } from "@/lib/demos/nerveseo-data";
import { useData } from "../../store";
import { ReportBuilder } from "../report-builder";
import { Page, PageHeader } from "../../shell/page";

export default function NewReportPage({ sp }: PageProps) {
  const projects = listProjects(useData());
  return (
    <Page>
      <PageHeader breadcrumbs={[{ label: "My Reports", href: "/reports" }, { label: "New report" }]} title="Create a report" description="Choose a template, the domain or project, the sections to include and your branding." />
      {/* A new address starts a new form */}
      <ReportBuilder
        key={`${sp.template}|${sp.project}|${sp.q}|${sp.db}`}
        projects={projects}
        defaults={{ template: sp.template, project: sp.project, domain: sp.q, db: sp.db ? database(sp.db).code : undefined }}
      />
    </Page>
  );
}
