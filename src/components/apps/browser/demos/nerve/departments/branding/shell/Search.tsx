"use client";
import { useMemo, useState, type ReactNode } from "react";
import { ClipboardList, Search } from "lucide-react";
import { dayReport, projectsFor, reportHours, reportsFor } from "@/lib/demos/nerve-dept-branding";
import { today } from "../../../../session";
import { Overlay, useNavigate } from "../../../main/host";
import { dayMonthYear, fmtHours, useData, useMe } from "../host";
import { Badge, cx, DS, L } from "../parts/admin";

/** Finds projects, people's reports and the pages themselves. */
export function SearchButton({ pages, reportsTo, projectsTo }: { pages: { to: string; label: string }[]; reportsTo: (userId: string) => string; projectsTo: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={L.iconGhost} aria-label="Search" title="Search reports, people and projects"><Search className="w-4 h-4" strokeWidth={1.75} /></button>
      {open && <SearchDialog pages={pages} reportsTo={reportsTo} projectsTo={projectsTo} onClose={() => setOpen(false)} />}
    </>
  );
}

function SearchDialog({ pages, reportsTo, projectsTo, onClose }: { pages: { to: string; label: string }[]; reportsTo: (userId: string) => string; projectsTo: string; onClose: () => void }) {
  const [q, setQ] = useState("");
  const { me, admin, can } = useMe();
  const data = useData((d) => d);
  const go = useNavigate();
  const found = useMemo(() => {
    const s = q.toLowerCase().trim(), has = (...texts: string[]) => !s || texts.some((t) => t.toLowerCase().includes(s));
    const everyone = admin || can("view_team_dashboard");
    const reports = reportsFor(data, everyone ? {} : { userIds: [me.id] }).filter((r) => has(r.user_name ?? "", dayMonthYear(r.report_date), ...r.rows.flatMap((x) => [x.type_of_work, x.specific_work])));
    return {
      pages: s ? pages.filter((p) => has(p.label)).slice(0, 4) : [],
      projects: projectsFor(data, me).filter((p) => has(p.name, p.description)).slice(0, 4),
      reports: reports.sort((a, b) => b.report_date.localeCompare(a.report_date)).slice(0, 6),
    };
  }, [q, data, me, admin, can, pages]);
  const pick = (to: string) => { onClose(); go(to); };
  const none = !found.pages.length && !found.projects.length && !found.reports.length;
  return (
    <Overlay onClose={onClose} onClick={onClose} className={cx(DS.overlay, "!pt-16 @max-2xl:!pt-4")}>
      <div className={cx(DS.dialog, "max-w-xl overflow-hidden")} onClick={(e) => e.stopPropagation()}>
        <h2 className="sr-only">Search</h2>
        <div className="flex items-center gap-3 px-4 h-12 border-b border-(--nv-border)">
          <Search className="w-4 h-4 text-(--nv-faint) shrink-0" strokeWidth={1.75} />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reports, people, projects…" aria-label="Search" className="min-w-0 flex-1 bg-transparent text-[13px] outline-hidden placeholder:text-(--nv-faint) text-(--nv-ink)" />
          <button type="button" onClick={onClose} className="text-[11px] font-medium text-(--nv-sub) bg-(--nv-canvas) border border-(--nv-border) rounded-[4px] px-2 h-7">Close</button>
        </div>
        <div className="max-h-[60cqh] overflow-y-auto">
          {none && <p className="px-4 py-8 text-center text-[12px] text-(--nv-sub)">Nothing matches &ldquo;{q}&rdquo;.</p>}
          <Part name="Pages" show={!!found.pages.length}>{found.pages.map((p) => <Hit key={p.to} onClick={() => pick(p.to)} title={p.label} />)}</Part>
          <Part name="Projects" show={!!found.projects.length}>
            {found.projects.map((p) => <Hit key={p.id} onClick={() => pick(projectsTo)} title={p.name} text={`${p.description || "No description"}${p.deadline ? ` · due ${dayMonthYear(p.deadline)}` : ""}`} />)}
          </Part>
          <Part name="Reports" show={!!found.reports.length}>
            {found.reports.map((r) => (
              <Hit key={r.id} icon onClick={() => pick(reportsTo(r.user_id))} title={`${r.user_name ?? "Report"} · ${dayMonthYear(r.report_date)}`} text={`${r.rows.length} row${r.rows.length === 1 ? "" : "s"} · ${fmtHours(reportHours(r))}`}>
                <Badge tone={r.is_locked ? "success" : "warning"}>{r.is_locked ? "Submitted" : "Draft"}</Badge>
              </Hit>
            ))}
          </Part>
        </div>
      </div>
    </Overlay>
  );
}
const Part = ({ name, show, children }: { name: string; show: boolean; children: ReactNode }) => (show ? <div className="py-2 border-t border-(--nv-border) first:border-t-0"><p className={cx(DS.eyebrow, "px-4 py-1.5")}>{name}</p>{children}</div> : null);
const Hit = ({ title, text, icon, onClick, children }: { title: string; text?: string; icon?: boolean; onClick: () => void; children?: ReactNode }) => (
  <button type="button" onClick={onClick} className="w-full text-left px-4 py-2.5 hover:bg-(--nv-canvas) transition-colors cursor-pointer flex items-center gap-3">
    {icon && <ClipboardList className="w-4 h-4 text-(--nv-faint) shrink-0" strokeWidth={1.75} />}
    <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-(--nv-ink) truncate">{title}</span>{text && <span className="block text-[12px] text-(--nv-sub) truncate">{text}</span>}</span>
    {children}
  </button>
);
/** The dot beside Daily Reports: green once today's is filed, amber until then. */
export function useTodayDot() {
  const { me } = useMe();
  const filed = useData((d) => dayReport(d, me.id, today())?.is_locked ?? false);
  return filed ? ({ dot: "green", hint: "Today's report is filed" } as const) : ({ dot: "amber", hint: "Today's report is not filed yet" } as const);
}
