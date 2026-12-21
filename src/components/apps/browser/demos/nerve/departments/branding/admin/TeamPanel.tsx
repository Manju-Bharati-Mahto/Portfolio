"use client";
import { useState } from "react";
import { CalendarDays, CheckCircle2, ChevronDown, ChevronUp, FolderKanban, ListTodo, Pencil, Plus, Trash2, UserPlus, Users, XCircle } from "lucide-react";
import { dayReport, filesReports, isAdmin, isLead, isManager, projectsFor, removeMember, removeProjects, roleName, updateMember } from "@/lib/demos/nerve-dept-branding";
import { type BrandingProject, type Person } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../../session";
import { ask, useSearchParams } from "../../../main/host";
import { dayMonthYear, useData, useMe } from "../host";
import { Avatar, Badge, BlockHeader, cx, DS, EmptyState, Segmented, StatusPill, type Tone } from "../parts/admin";
import { act } from "../store";
import { MemberDialog } from "./MemberDialog";
import { ProjectDialog } from "./ProjectDialog";
import { MemberTodos } from "./MemberTodos";
import { LiveReports } from "./LiveReports";
import { AllotTeam } from "./AllotTeam";

/** Members, projects and live reports for the admin, or for a lead's own team. */
type TabKey = "members" | "projects" | "live";
const STATUS_LABEL: Record<BrandingProject["status"], [string, Tone]> = { active: ["Active", "success"], completed: ["Completed", "info"], on_hold: ["On hold", "warning"] };

export default function TeamPanel() {
  const { me, admin } = useMe();
  const data = useData((d) => d);
  const [params, setParams] = useSearchParams();
  const lead = data.users.find((u) => u.id === params.get("lead")) ?? null;
  const asked = params.get("tab");
  const tab: TabKey = asked === "projects" || asked === "live" ? asked : "members";
  const setTab = (t: TabKey) => { const next = new URLSearchParams(params); if (t === "members") next.delete("tab"); else next.set("tab", t); setParams(next, { replace: true }); };
  const clearLead = () => { const next = new URLSearchParams(params); next.delete("lead"); setParams(next, { replace: true }); };
  const mine = (u: Person) => u.managed_by === me.id || data.users.some((x) => x.id === u.managed_by && x.managed_by === me.id);
  const people = data.users.filter((u) => !isAdmin(u) && (admin || u.id === me.id || mine(u)) && (!lead || u.managed_by === lead.id || u.id === lead.id));
  const ids = new Set(people.map((u) => u.id));
  const projects = projectsFor(data, me).filter((p) => (admin && !lead) || p.assigned_lead_id === (lead?.id ?? me.id) || p.created_by === (lead?.id ?? me.id) || p.assigned_user_ids.some((id) => ids.has(id)));
  const [day, setDay] = useState(today);
  const [editing, setEditing] = useState<Person | "new" | null>(null);
  const [todos, setTodos] = useState<Person | null>(null);
  const [allot, setAllot] = useState<Person | null>(null);
  const [project, setProject] = useState<BrandingProject | "new" | null>(null);
  const filers = people.filter(filesReports), filed = filers.filter((u) => dayReport(data, u.id, day)?.is_locked).length;
  const owners = people.filter((u) => isLead(u) || isManager(u));
  async function remove(u: Person) {
    if (await ask(`Remove ${u.full_name} from the branding team? Their reports, leave and scores go with them. This cannot be undone.`)) act((d) => removeMember(d, u.id), `${u.full_name} removed.`);
  }
  async function dropProject(p: BrandingProject) {
    if (await ask(`Delete "${p.name}"? It leaves the board for everyone. This cannot be undone.`)) act((d) => removeProjects(d, [p.id]), "Project deleted.");
  }
  const group = (label: string, list: Person[], manager?: boolean) => !list.length ? null : (
    <div>
      <BlockHeader title={label} subtitle={`${list.length} ${list.length === 1 ? "person" : "people"}`} />
      <div className="grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-3 @6xl:grid-cols-4 gap-4">
        {list.map((m) => (
          <MemberCard key={m.id} m={m} self={m.id === me.id} admin={admin} owners={owners.filter((o) => o.id !== m.id)} filed={filesReports(m) ? !!dayReport(data, m.id, day)?.is_locked : null} manager={manager}
            onEdit={() => setEditing(m)} onRemove={() => void remove(m)} onTodos={() => setTodos(m)} onAllot={() => setAllot(m)} />
        ))}
      </div>
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Segmented<TabKey> round={false} className="flex-1 max-w-md" ariaLabel="Team sections" value={tab} onChange={setTab}
          options={[{ id: "members", label: `Members (${people.length})` }, { id: "live", label: "Live Reports" }, { id: "projects", label: `Projects (${projects.length})` }]} />
        {admin && tab === "members" && <button type="button" onClick={() => setEditing("new")} className={cx(DS.btn, DS.btnPrimary)}><UserPlus className="w-4 h-4" />Add Member</button>}
        {tab === "projects" && <button type="button" onClick={() => setProject("new")} className={cx(DS.btn, DS.btnPrimary)}><Plus className="w-4 h-4" />New Project</button>}
      </div>
      {lead && (
        <div className={cx(DS.card, "px-4 py-3 flex items-center gap-3 flex-wrap bg-[var(--nerve-primary-soft)]")}>
          <Avatar url={lead.avatar_url} name={lead.full_name} size="sm" />
          <p className="text-sm text-(--nv-body) min-w-0">Showing <b className="text-(--nv-ink)">{lead.full_name}</b>&rsquo;s team only · {people.length} {people.length === 1 ? "person" : "people"}</p>
          <button type="button" onClick={clearLead} className={cx(DS.btn, DS.btnSecondary, DS.btnSm, "ml-auto")}>Show all teams</button>
        </div>
      )}
      {tab === "members" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-2 bg-(--nv-surface) border border-(--nv-border) rounded-[6px] px-3 h-10"><CalendarDays className="w-4 h-4 text-(--nv-faint)" /><span className="sr-only">Report date</span>
              <input type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value || today())} className="text-sm font-semibold text-(--nv-ink) bg-transparent outline-hidden cursor-pointer" /></label>
            <Badge tone="success" className="!h-8 !px-3"><CheckCircle2 className="w-3.5 h-3.5" />{filed} submitted</Badge>
            <Badge tone="danger" className="!h-8 !px-3"><XCircle className="w-3.5 h-3.5" />{filers.length - filed} pending</Badge>
          </div>
          {group("Managers", people.filter(isManager), true)}
          {group("Team leads", people.filter(isLead))}
          {group("Members", people.filter((u) => !isLead(u) && !isManager(u)))}
          {!people.length && <div className={DS.card}><EmptyState icon={Users} title={admin ? "No members yet. Use Add Member to start." : "No one reports to you yet."} /></div>}
        </div>
      )}
      {tab === "projects" && (
        <div className="space-y-3">
          {!projects.length && <div className={DS.card}><EmptyState icon={FolderKanban} title="No projects yet. Use New Project to create one." /></div>}
          {projects.map((p) => <ProjectCard key={p.id} p={p} canDelete={admin} onEdit={() => setProject(p)} onDelete={() => void dropProject(p)} />)}
        </div>
      )}
      {tab === "live" && <LiveReports people={people.filter((u) => u.id !== me.id)} />}
      {editing && <MemberDialog member={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      {project && <ProjectDialog project={project === "new" ? undefined : project} people={people} onClose={() => setProject(null)} />}
      {todos && <MemberTodos member={todos} onClose={() => setTodos(null)} />}
      {allot && <AllotTeam manager={allot} candidates={data.users.filter((u) => u.id !== allot.id && !isAdmin(u) && !isManager(u))} onClose={() => setAllot(null)} />}
    </div>
  );
}

function MemberCard({ m, self, admin, owners, filed, manager, onEdit, onRemove, onTodos, onAllot }: { m: Person; self: boolean; admin: boolean; owners: Person[]; filed: boolean | null; manager?: boolean; onEdit: () => void; onRemove: () => void; onTodos: () => void; onAllot: () => void }) {
  return (
    <div className={cx(DS.card, DS.cardPad, "flex flex-col min-w-0", self && "ring-2 ring-[var(--nerve-primary-soft-border)]")}>
      <div className="flex items-start gap-3">
        <Avatar url={m.avatar_url} name={m.full_name} size="lg" className="!rounded-[6px]" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap"><span className="text-sm font-semibold text-(--nv-ink) truncate">{m.full_name}</span>{self && <Badge tone="accent">You</Badge>}</div>
          <p className="text-[12px] text-(--nv-sub) truncate mt-0.5">{m.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap mt-3"><Badge tone="info">{roleName(m.role)}</Badge><span className="text-[12px] text-(--nv-sub) truncate">{m.department}</span></div>
      {admin && !manager && (
        <label className="mt-3 block"><span className="sr-only">Reports to</span>
          <select value={m.managed_by ?? ""} onChange={(e) => act((d) => updateMember(d, m.id, { managed_by: e.target.value || null }), e.target.value ? `${m.full_name} now reports to ${owners.find((o) => o.id === e.target.value)?.full_name}.` : `${m.full_name} is not on a team now.`)} className={cx(DS.select, "!text-[12px] font-semibold")}>
            <option value="">Not on a team</option>
            {owners.map((o) => <option key={o.id} value={o.id}>Reports to {o.full_name}</option>)}
          </select></label>
      )}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-(--nv-border) gap-2 flex-wrap">
        {filed === null ? <span className="text-[12px] text-(--nv-sub)">Files no reports</span> : <StatusPill tone={filed ? "success" : "warning"}>{filed ? "Submitted" : "Pending"}</StatusPill>}
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={onTodos} className={DS.iconBtnSm} title="Schedule and to-dos" aria-label={`${m.full_name}'s to-dos`}><ListTodo className="w-3.5 h-3.5" /></button>
          {admin && manager && <button type="button" onClick={onAllot} className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}><Users className="w-3.5 h-3.5" /> Allot team</button>}
          {admin && <>
            <button type="button" onClick={onEdit} className={DS.iconBtnSm} title="Edit" aria-label={`Edit ${m.full_name}`}><Pencil className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={onRemove} className={cx(DS.iconBtnSm, "hover:!text-(--nv-dc2626) hover:!border-(--nv-fecaca)")} title="Remove" aria-label={`Remove ${m.full_name}`}><Trash2 className="w-3.5 h-3.5" /></button>
          </>}
        </div>
      </div>
    </div>
  );
}

function ProjectCard({ p, canDelete, onEdit, onDelete }: { p: BrandingProject; canDelete: boolean; onEdit: () => void; onDelete: () => void }) {
  const users = useData((d) => d.users);
  const [open, setOpen] = useState(false);
  const people = users.filter((u) => p.assigned_user_ids.includes(u.id));
  const late = !!p.deadline && p.status !== "completed" && p.deadline < today();
  const [label, tone] = STATUS_LABEL[p.status];
  return (
    <div className={cx(DS.card, DS.cardPad)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap"><h3 className={DS.h3}>{p.name}</h3><StatusPill tone={tone}>{label}</StatusPill></div>
          {(p.description || p.specific_work) && <p className={cx(DS.sub, "mt-1 line-clamp-2")}>{p.description || p.specific_work}</p>}
          <div className="flex items-center gap-4 mt-2 text-[12px] text-(--nv-sub) flex-wrap">
            {p.deadline && <span className={cx("inline-flex items-center gap-1.5", late && "text-(--nv-dc2626) font-semibold")}><CalendarDays className="w-3.5 h-3.5" />{dayMonthYear(p.deadline)}{late && " · Overdue"}</span>}
            <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 h-8 hover:text-(--nv-ink) cursor-pointer"><Users className="w-3.5 h-3.5" />{people.length} assigned{open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}</button>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={onEdit} className={DS.iconBtnSm} title="Edit project" aria-label={`Edit ${p.name}`}><Pencil className="w-3.5 h-3.5" /></button>
          {canDelete && <button type="button" onClick={onDelete} className={cx(DS.iconBtnSm, "hover:!text-(--nv-dc2626) hover:!border-(--nv-fecaca)")} title="Delete project" aria-label={`Delete ${p.name}`}><Trash2 className="w-3.5 h-3.5" /></button>}
        </div>
      </div>
      {open && (
        <div className="mt-3 pt-3 border-t border-(--nv-border)">
          {!people.length ? <EmptyState compact icon={Users} title="No members assigned." /> : (
            <div className="flex flex-wrap gap-2">{people.map((m) => <span key={m.id} className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-[var(--nerve-primary-soft)] text-[12px] font-semibold text-[var(--nerve-primary-text)]"><Avatar url={m.avatar_url} name={m.full_name} size="xs" />{m.full_name}<span className="font-medium opacity-70">{roleName(m.role)}</span></span>)}</div>
          )}
        </div>
      )}
    </div>
  );
}
