"use client";
import { useState } from "react";
import { Briefcase, CalendarOff, ClipboardList, Download, type LucideIcon, Users } from "lucide-react";
import { columnOf, leaveEnd, leavesFor, nameOf, reportsFor, roleName } from "@/lib/demos/nerve-dept-branding";
import { monthStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { saveCsv, useData } from "../host";
import { Card, CardHead, cx, DS } from "../parts/admin";

/** Takes the department's records out as spreadsheets. */
export default function ExportData() {
  const data = useData((d) => d);
  const [from, setFrom] = useState(() => monthStart(today()));
  const [to, setTo] = useState(today);
  const name = (id: string | null) => (id ? nameOf(data, id) : "");
  const within = (day: string) => (!from || day >= from) && (!to || day <= to);
  const reports = reportsFor(data, { dateFrom: from, dateTo: to }), leaves = leavesFor(data).filter((l) => within(l.leave_date)), projects = data.projects.filter((p) => within(p.created_at.slice(0, 10)));
  const entries = reports.flatMap((r) => r.rows.map((x) => [r.report_date, r.user_name ?? "", x.sr_no, x.type_of_work, x.sub_category, x.specific_work, x.time_taken, x.collaborative_colleagues.map(name).join("; "), r.is_locked ? "Submitted" : "Draft"]));
  const sets: { title: string; text: string; icon: LucideIcon; rows: (string | number)[][]; file: string }[] = [
    { title: "Daily reports", text: "Every row filed in the period, with hours and collaborators", icon: ClipboardList, file: "branding-reports", rows: [["Date", "Name", "Sr no", "Type of work", "Sub-category", "Specific work", "Time taken", "Collaborators", "Status"], ...entries] },
    { title: "Leave requests", text: "Requests that start in the period, with the decision", icon: CalendarOff, file: "branding-leaves", rows: [["Name", "From", "To", "Half day", "Reason", "Status", "Transfer day"], ...leaves.map((l) => [l.user_name ?? "", l.leave_date, leaveEnd(l), l.is_half_day ? "Yes" : "No", l.reason, l.status, l.transfer_date ?? ""])] },
    { title: "Projects", text: "Projects created in the period and who works on them", icon: Briefcase, file: "branding-projects", rows: [["Project", "Type of work", "Sub-category", "Status", "Priority", "Deadline", "Lead", "People"], ...projects.map((p) => [p.name, p.type_of_work, p.sub_category, columnOf(p), p.priority, p.deadline ?? "", name(p.assigned_lead_id), p.assigned_user_ids.map(name).join("; ")])] },
    { title: "Team members", text: "Everyone in the department today", icon: Users, file: "branding-members", rows: [["Name", "Email", "Department", "Role", "Reports to", "Joined"], ...data.users.map((u) => [u.full_name, u.email, u.department, roleName(u.role), name(u.managed_by), u.joined])] },
  ];
  return (
    <div className="space-y-4">
      <Card title="Export Data" subtitle="Choose the period, then download each set as a CSV file for a spreadsheet.">
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 max-w-lg">
          <label className="block"><span className={DS.label}>From</span><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={DS.input} /></label>
          <label className="block"><span className={DS.label}>To</span><input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={DS.input} /></label>
        </div>
      </Card>
      <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-4">
        {sets.map((s) => {
          const n = s.rows.length - 1;
          return (
            <div key={s.title} className={cx(DS.card, DS.cardPad, "flex flex-col gap-4")}>
              <CardHead icon={s.icon} title={s.title} subtitle={s.text} action={<span className={DS.chip}>{n} row{n === 1 ? "" : "s"}</span>} />
              <button type="button" disabled={!n} onClick={() => saveCsv(s.file, s.rows)} className={cx(DS.btn, DS.btnSecondary, "mt-auto")}><Download className="w-4 h-4" /> Download {s.title.toLowerCase()}</button>
            </div>
          );
        })}
      </div>
      <p className={DS.hint}>KRA scores have their own export on the KRA Management page.</p>
    </div>
  );
}
