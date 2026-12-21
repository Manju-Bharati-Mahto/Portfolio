import { BarChart3 } from "lucide-react";
import { ProjectSections } from "./project-sections";
import { DomainSections } from "./domain-sections";
import { BacklinkSections, ComparisonSections } from "./link-sections";
import type { CSSProperties } from "react";
import { database } from "@/lib/demos/nerveseo-format";
import { dateLabel } from "@/lib/demos/nerveseo-format";
import type { ReportData } from "@/lib/demos/nerveseo-reports-build";
import { accentColor, type ReportRecord, templateById } from "@/lib/demos/nerveseo-reports-templates";
import { SOURCE_LABELS } from "@/lib/demos/nerveseo-format";
import { DataSourceBadge } from "../shared/source-badge";

export function ReportDocument({ report, data }: { report: ReportRecord; data: ReportData }) {
  const t = templateById(report.template);
  const info = database(report.db);
  const accent = accentColor(report.branding.accent);
  const subject = report.template === "comparison" ? `${report.subject} vs ${(report.options.competitors ?? []).join(", ")}` : report.subject;
  const source = data.template === "missing" ? null : data.source;
  return (
    <article className="report-doc mx-auto w-full max-w-[760px] overflow-hidden rounded-lg border border-(--n-border) bg-(--n-surface) shadow-(--n-shadow-sm)" style={{ "--report-accent": accent } as CSSProperties}>
      <div className="h-2" style={{ background: accent }} aria-hidden />
      <header className="report-cover px-6 pt-7 pb-6 @2xl:px-8">
        <div className="flex items-center gap-2 text-[13px] font-semibold tracking-wider text-(--n-text-2) uppercase">
          <span className="flex h-6 w-6 items-center justify-center rounded text-white" style={{ background: accent }}>
            <BarChart3 className="h-3.5 w-3.5" />
          </span>
          {report.branding.company || "Nerve Signal"}
        </div>
        <h1 className="mt-5 text-[29px] leading-tight font-semibold tracking-tight text-(--n-text)">{report.title}</h1>
        <p className="mt-1 text-[16px] text-(--n-text-2)">{subject}</p>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-(--n-border) pt-4 text-[13.5px] @2xl:grid-cols-4">
          <div>
            <dt className="text-(--n-text-3)">Report</dt>
            <dd className="font-medium text-(--n-text)">{t?.name ?? report.template}</dd>
          </div>
          <div>
            <dt className="text-(--n-text-3)">Prepared for</dt>
            <dd className="font-medium text-(--n-text)">{report.branding.preparedFor || "n/a"}</dd>
          </div>
          <div>
            <dt className="text-(--n-text-3)">Database</dt>
            <dd className="font-medium text-(--n-text)">
              {info.flag} {info.name}
            </dd>
          </div>
          <div>
            <dt className="text-(--n-text-3)">Date</dt>
            <dd className="font-medium text-(--n-text)">{dateLabel(new Date())}</dd>
          </div>
        </dl>
        {source && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <DataSourceBadge source={source} fetchedAt={"fetchedAt" in data ? data.fetchedAt : undefined} />
          </div>
        )}
        {report.branding.intro && <p className="mt-5 rounded-md border-l-[3px] bg-(--n-surface-2) px-4 py-3 text-[14.5px] leading-relaxed whitespace-pre-line text-(--n-text-2)" style={{ borderColor: accent }}>{report.branding.intro}</p>}
      </header>
      <div className="report-body border-t border-(--n-border) px-6 py-7 @2xl:px-8">
        {data.template === "missing" && <p className="py-10 text-center text-[14px] text-(--n-text-3)">{data.reason}</p>}
        {data.template === "domain" && <DomainSections o={data.overview} sections={report.sections} db={info.code} />}
        {data.template === "project" && <ProjectSections d={data} sections={report.sections} />}
        {data.template === "backlinks" && <BacklinkSections b={data.backlinks} sections={report.sections} />}
        {data.template === "comparison" && <ComparisonSections rows={data.domains} sections={report.sections} db={info.code} />}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-(--n-border) px-6 py-3 text-[12.5px] text-(--n-text-3) @2xl:px-8">
        <span>
          {report.branding.company ? `${report.branding.company} · ` : ""}Generated with Nerve Signal on {dateLabel(new Date())}
        </span>
        {source && <span>Data: {SOURCE_LABELS[source]}</span>}
      </footer>
    </article>
  );
}
