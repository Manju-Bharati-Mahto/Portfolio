"use client";
import { ArrowRight, Briefcase } from "lucide-react";
import { projectHours, reportsFor } from "@/lib/demos/nerve-dept-branding";
import { monthStart } from "@/lib/demos/nerve-dept-branding-views";
import { today } from "../../../../session";
import { useNavigate } from "../../../main/host";
import { dayMonth, fmtHours, useData } from "../host";
import { Avatar, Badge, cx, DS, EmptyState, Modal, toneForStatus } from "../parts/admin";

/** Every project, who is on it and the hours they logged on it this month. */
export function ProjectsOverview({ onClose }: { onClose: () => void }) {
  const data = useData((d) => d);
  const go = useNavigate();
  const month = reportsFor(data, { dateFrom: monthStart(today()), dateTo: today() });
  const rows = data.projects.map((p) => {
    const hours = projectHours(p, month), ids = p.assigned_user_ids.length ? p.assigned_user_ids : [...hours.keys()];
    const people = ids.map((id) => ({ id, user: data.users.find((u) => u.id === id), ...(hours.get(id) ?? { hours: 0, last: "" }) }));
    return { p, people, total: people.reduce((n, x) => n + x.hours, 0) };
  }).sort((a, b) => Number(a.p.status !== "active") - Number(b.p.status !== "active") || b.total - a.total || a.p.name.localeCompare(b.p.name));
  const manage = () => { onClose(); go("/branding/members/manage?tab=projects"); };
  return (
    <Modal size="xl" onClose={onClose} title={<span className="flex items-center gap-2"><Briefcase className="w-5 h-5 text-[var(--nerve-primary-text)]" />Total Projects ({data.projects.length})</span>}
      subtitle="Who is on each project, and the hours logged on it this month" footer={<button type="button" onClick={manage} className={cx(DS.btn, DS.btnPrimary, DS.btnSm)}>Manage projects <ArrowRight className="w-3.5 h-3.5" /></button>}>
      <div className="space-y-3">
        {!rows.length ? <EmptyState icon={Briefcase} title="No projects yet." /> : rows.map(({ p, people, total }) => (
          <div key={p.id} className="bg-(--nv-surface) rounded-[6px] border border-(--nv-border) p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className={DS.h3}>{p.name}</h3>
                  <Badge tone={toneForStatus(p.status)}>{p.status === "on_hold" ? "On hold" : p.status === "active" ? "Active" : "Completed"}</Badge>
                  {p.deadline && <span className="text-[12px] font-medium text-(--nv-sub)">Due {dayMonth(p.deadline)}</span>}
                </div>
                {(p.specific_work || p.description) && <p className="text-[12px] text-(--nv-sub) mt-1 line-clamp-2">{p.specific_work || p.description}</p>}
              </div>
              <div className="text-right shrink-0"><p className="text-xl font-semibold leading-none text-(--nv-ink)">{fmtHours(total)}</p><p className={cx(DS.muted, "mt-0.5")}>this month</p></div>
            </div>
            {!people.length ? <p className="text-[12px] text-(--nv-sub)">No one assigned yet.</p> : (
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2">
                {people.map((m) => (
                  <div key={m.id} className="flex items-center gap-2 px-3 py-2 rounded-[6px] bg-(--nv-canvas) border border-(--nv-border)">
                    <Avatar url={m.user?.avatar_url} name={m.user?.full_name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-semibold text-(--nv-ink) truncate">{m.user?.full_name ?? "Former member"}</p>
                      <p className="text-[11px] text-(--nv-sub)">{m.hours > 0 ? `${fmtHours(m.hours)} logged · last ${dayMonth(m.last)}` : "No time logged this month"}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
