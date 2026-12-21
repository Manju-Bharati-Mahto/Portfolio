"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, Download, Lock } from "lucide-react";
import { csv, hoursOf, inRange, round1, type DailyReport, type Person } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { saveFile } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { Avatar, C, Dialog, Field, PeoplePicker, Pill, clock, many, useData, useNames, useTeam, weekDay } from "../bits";
import { ReportTable, rowTime } from "../ReportDialog";

interface Total { person: Person; hours: number; reports: number }
export function PersonCard({ person, hours, reports, onClick }: Total & { onClick?: () => void }) {
  const look = cx(C.card, "block w-full min-w-0 bg-linear-to-br from-(--nv-surface) to-(--bp-50) p-4 text-left");
  const inside = (
    <>
      <span className="flex items-center gap-3"><Avatar person={person} size={40} /><span className="min-w-0"><span className="block truncate text-sm font-bold text-(--bp-700)">{person.full_name}</span><span className="block truncate text-[11px] text-gray-500">{person.email}</span></span></span>
      <span className="mt-3 block text-2xl font-bold leading-none text-(--bp-700)">{round1(hours)}<span className="ml-1 text-sm font-semibold text-gray-500">hrs</span></span><span className="mt-1 block text-[11px] text-(--bp-600)">{many(reports, "report")}</span>
    </>
  );
  return onClick ? <button type="button" onClick={onClick} className={cx(look, "hover:border-(--bp-400) hover:shadow-md")}>{inside}</button> : <div className={look}>{inside}</div>;
}

function PersonReports({ person, reports, onClose }: { person: Person; reports: DailyReport[]; onClose: () => void }) {
  const [open, setOpen] = useState<string[]>([]);
  return (
    <Dialog width="max-w-4xl" onClose={onClose} icon={<Avatar person={person} size={44} />} title={person.full_name} sub={`${many(reports.length, "report")}, ${round1(reports.reduce((s, r) => s + hoursOf(r.rows), 0))} hrs, ${person.email}`}>
      <div className="space-y-2">{reports.map((r) => {
        const on = open.includes(r.id), Arrow = on ? ChevronUp : ChevronDown;
        return (
          <div key={r.id} className="overflow-hidden rounded-xl border border-gray-100">
            <button type="button" aria-expanded={on} onClick={() => setOpen(on ? open.filter((x) => x !== r.id) : [...open, r.id])} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50">
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-gray-800">{weekDay(r.report_date)}</span><span className="block text-xs text-gray-500">{many(r.rows.length, "row")}, {round1(hoursOf(r.rows))}h{r.submitted_at && `, submitted ${clock(r.submitted_at)}`}</span></span>
              {r.is_locked ? <Pill tone="good"><Lock className="h-2.5 w-2.5" /> Submitted</Pill> : <Pill tone="warn">Draft</Pill>}<Arrow className="h-4 w-4 shrink-0 text-gray-400" />
            </button>
            {on && <div className="border-t border-gray-100 p-4"><ReportTable rows={r.rows} /></div>}
          </div>
        );
      })}</div>
      {!reports.length && <p className={C.empty}>No reports from {person.full_name.split(" ")[0]} match these filters.</p>}
    </Dialog>
  );
}

export default function AllReports({ from, onClose }: { from: string; onClose: () => void }) {
  const team = useTeam();
  const { name } = useNames();
  const data = useData((d) => d);
  const [f, setF] = useState({ who: [] as string[], from, to: today(), type: "", sub: "" });
  const [open, setOpen] = useState<string | null>(null);
  const fits = (r: DailyReport["rows"][number]) => (!f.type || r.type_of_work === f.type) && (!f.sub || r.sub_category === f.sub);
  const reports = inRange(data.reports, f.from || "0", f.to || "9").filter((r) => !f.who.length || f.who.includes(r.user_id)).map((r) => ({ ...r, rows: r.rows.filter(fits) })).filter((r) => r.rows.length).sort((a, b) => b.report_date.localeCompare(a.report_date));
  const cards: Total[] = team.filter((p) => !f.who.length || f.who.includes(p.id)).map((person) => { const mine = reports.filter((r) => r.user_id === person.id); return { person, hours: mine.reduce((s, r) => s + hoursOf(r.rows), 0), reports: mine.length }; }).sort((a, b) => b.hours - a.hours || a.person.full_name.localeCompare(b.person.full_name));
  const person = team.find((p) => p.id === open);
  const subs = data.categories.find((c) => c.name === f.type)?.sub_categories ?? [];
  function download() {
    saveFile(`design-reports-${today()}.csv`, csv([["Date", "User", "Sr", "Type of Work", "Sub Category", "Specific Work", "Time Taken", "Collaborators"], ...reports.flatMap((r) => r.rows.map((w) => [r.report_date, name(r.user_id), w.sr_no, w.type_of_work, w.sub_category, w.specific_work, rowTime(w), w.collaborative_colleagues.map((i) => name(i)).join("; ")]))]), "text/csv");
    say(`CSV downloaded with ${many(reports.length, "report")}.`);
  }
  return (
    <>
      <Dialog width="max-w-5xl" onClose={onClose} title="All Reports" sub={`${many(cards.length, "contributor")}. Choose a card for the full breakdown.`} actions={<button type="button" onClick={download} className={C.smallPlain}><Download className="h-3 w-3" /> Export CSV</button>}>
        <div className="mb-4 grid grid-cols-1 items-start gap-3 border-b border-gray-100 pb-4 @lg:grid-cols-2 @5xl:grid-cols-5">
          <PeoplePicker people={team} value={f.who} onChange={(who) => setF({ ...f, who })} label="Users" none="All users" all="All users" />
          <Field label="From"><input type="date" value={f.from} max={f.to} onChange={(e) => setF({ ...f, from: e.target.value })} className={C.input} /></Field>
          <Field label="To"><input type="date" value={f.to} min={f.from} onChange={(e) => setF({ ...f, to: e.target.value })} className={C.input} /></Field>
          <Field label="Type of work"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, sub: "" })} className={C.input}><option value="">All types</option>{data.categories.map((c) => <option key={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Sub-category"><select value={f.sub} disabled={!f.type} onChange={(e) => setF({ ...f, sub: e.target.value })} className={C.input}><option value="">All sub-categories</option>{subs.map((s) => <option key={s.id}>{s.name}</option>)}</select></Field>
        </div>
        <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @5xl:grid-cols-4">{cards.map((c) => <PersonCard key={c.person.id} {...c} onClick={() => setOpen(c.person.id)} />)}</div>
      </Dialog>
      {person && <PersonReports person={person} reports={reports.filter((r) => r.user_id === person.id)} onClose={() => setOpen(null)} />}
    </>
  );
}
