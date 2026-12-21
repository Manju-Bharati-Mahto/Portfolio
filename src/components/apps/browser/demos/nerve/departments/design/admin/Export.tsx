"use client";
import { Download } from "lucide-react";
import { csv, hoursOf, round1 } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { saveFile } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { C, PageHead, many, useNames } from "../bits";
import { rowTime } from "../ReportDialog";
import { records, useDesign } from "../store";

export default function Export() {
  const { name } = useNames();
  const data = useDesign((s) => s.data);
  const rows = data.reports.reduce((n, r) => n + r.rows.length, 0);
  function json() {
    const { reports, projects, leaves, categories } = records();
    const named = reports.map((r) => ({ ...r, person: name(r.user_id), hours: round1(hoursOf(r.rows)) }));
    saveFile(`design-team-${today()}.json`, JSON.stringify({ reports: named, projects, leaves, categories }, null, 2), "application/json");
    say("JSON downloaded.");
  }
  function sheet() {
    const list = [...records().reports].sort((a, b) => b.report_date.localeCompare(a.report_date));
    saveFile(`design-team-${today()}.csv`, csv([["Date", "Person", "Status", "Type of work", "Sub-category", "Specific work", "Time", "Collaborators"], ...list.flatMap((r) => r.rows.map((w) => [r.report_date, name(r.user_id), r.is_locked ? "Submitted" : "Draft", w.type_of_work, w.sub_category, w.specific_work, rowTime(w), w.collaborative_colleagues.map((i) => name(i)).join("; ")]))]), "text/csv");
    say("CSV downloaded.");
  }
  const box = cx(C.card, "p-5");
  return (
    <div className="space-y-6 animate-fade-in">
      <PageHead title="Export data" sub={`Download the Design team's records: ${many(data.reports.length, "report")} with ${many(rows, "entry", "entries")}`} />
      <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-2">
        <section className={box}><h2 className="mb-1 font-semibold text-gray-800">Export as JSON</h2><p className="mb-4 text-sm text-gray-600">Reports, projects, leave and categories with every field. Best for backup.</p><button type="button" onClick={json} className={C.main}><Download className="h-4 w-4" /> Download JSON</button></section>
        <section className={box}><h2 className="mb-1 font-semibold text-gray-800">Export as CSV</h2><p className="mb-4 text-sm text-gray-600">One line for each piece of work. Open it in Excel or Google Sheets.</p><button type="button" onClick={sheet} className={C.plain}><Download className="h-4 w-4" /> Download CSV</button></section>
      </div>
    </div>
  );
}
