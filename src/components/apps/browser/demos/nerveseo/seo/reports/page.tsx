import { BarChart3, FolderKanban, Globe, Link2, Plus, Swords } from "lucide-react";
import { Link } from "../router";
import { listReports } from "@/lib/demos/nerveseo-reports-data";
import { useData } from "../store";
import { TEMPLATES, type TemplateId } from "@/lib/demos/nerveseo-reports-templates";
import { Page, PageHeader } from "../shell/page";
import { ButtonLink } from "../ui/button";
import { Card, CardHeader } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { ReportsList } from "./reports-list";

const ICONS: Record<TemplateId, typeof Globe> = { domain: Globe, project: FolderKanban, backlinks: Link2, comparison: Swords };

export default function ReportsPage() {
  const data = useData();
  const reports = listReports(data.reports, data.projects);
  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Monitoring & reports" }, { label: "My Reports" }]}
        title="My Reports"
        description="Build branded, printable SEO reports from your data sources and export them to PDF."
        actions={
          <ButtonLink href="/reports/new" variant="primary">
            <span className="inline-flex items-center gap-1.5 text-white"><Plus className="h-4 w-4" /> New report</span>
          </ButtonLink>
        }
      />
      <h2 className="mb-2.5 text-[15px] font-semibold text-(--n-text)">Start from a template</h2>
      <div className="mb-6 grid gap-3 @2xl:grid-cols-2 @6xl:grid-cols-4">
        {TEMPLATES.map((t) => {
          const Icon = ICONS[t.id];
          return (
            <Link key={t.id} href={`/reports/new?template=${t.id}`} className="group flex flex-col rounded-lg border border-(--n-border) bg-(--n-surface) p-4 shadow-(--n-shadow-sm) transition-colors hover:border-(--n-brand)/40">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-(--n-brand-soft) text-(--n-brand-ink)">
                <Icon className="h-4.5 w-4.5" />
              </span>
              <span className="mt-3 text-[15px] font-semibold text-(--n-text) group-hover:text-(--n-link)">{t.name}</span>
              <span className="mt-1 flex-1 text-[13.5px] text-(--n-text-3)">{t.description}</span>
              <span className="mt-3 flex flex-wrap items-center gap-1.5 text-[13px] text-(--n-text-3)">
                {t.subject === "project" ? "For a project · Search Console, Site Audit, Position Tracking" : "For any domain"}
              </span>
            </Link>
          );
        })}
      </div>
      <Card className={reports.length ? "pt-0" : ""}>
        {reports.length ? (
          <>
            <CardHeader title="Saved reports" description={`${reports.length} report${reports.length === 1 ? "" : "s"}`} />
            <ReportsList reports={reports} />
          </>
        ) : (
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="No saved reports yet"
            description="Pick a template above, choose the sections you need and add your branding. Reports always render with fresh data and export to PDF."
            action={
              <ButtonLink href="/reports/new" variant="primary">
                <span className="inline-flex items-center gap-1.5 text-white"><Plus className="h-4 w-4" /> Create your first report</span>
              </ButtonLink>
            }
          />
        )}
      </Card>
    </Page>
  );
}
