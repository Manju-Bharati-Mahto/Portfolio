"use client";
import { useState } from "react";
import { CalendarDays, Check, CheckCircle2, ChevronDown, ChevronUp, FolderKanban, Pencil, Plus, Radio, Trash2, UserPlus, Users, XCircle } from "lucide-react";
import { isLead, leaveDays, reportFor, roleName, type DesignProject, type Person } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../session";
import { ask, useLocation, useNavigate, useSearchParams } from "../../main/host";
import { cx } from "../../main/ui";
import { ProjectFacts, ProjectPill } from "./admin/Projects";
import { Avatar, C, Pill, shortDay, useData, useMe, useNames, useTeam } from "./bits";
import { change } from "./store";
import { MemberDialog, ProjectDialog, RemoveDialog } from "./TeamDialogs";
import TeamLive from "./TeamLive";

type Tab = "members" | "live" | "projects";

function MemberCard({ person: m, day, leads, onEdit, onRemove }: { person: Person; day: string; leads: Person[]; onEdit: () => void; onRemove: () => void }) {
  const me = useMe();
  const data = useData((d) => d);
  const self = m.id === me.id, lead = isLead(m.role), admin = me.role === "admin";
  const sent = reportFor(data, m.id, day)?.is_locked;
  const away = !sent && data.leaves.some((l) => l.user_id === m.id && l.status === "approved" && leaveDays(l).includes(day));
  return (
    <article className={cx("flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-(--nv-surface) shadow-sm", self ? "border-(--bp-700) ring-2 ring-(--bp-200)" : "border-gray-100")}>
      <div className="flex h-32 items-center justify-center @2xl:h-48" style={{ background: lead ? "linear-gradient(135deg, var(--dz-from), var(--dz-mid))" : "linear-gradient(135deg, var(--dz-mid), #40916c)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture the visitor picked, held in memory */}
        {m.avatar_url ? <img src={m.avatar_url} alt={m.full_name} className="h-full w-full object-cover" /> : <Avatar person={m} size={88} tone="text-white" />}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-3 @2xl:px-4">
        <h3 className="flex flex-wrap items-center gap-1.5 text-sm font-bold leading-tight text-gray-800">{m.full_name}<span className={cx("flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-white", lead ? "bg-[#15803d]" : "bg-gray-400")} title={roleName(m.role)}><Check className="h-2.5 w-2.5" aria-label={roleName(m.role)} /></span>{self && <span className="rounded-md bg-(--dz-fill) px-1.5 py-0.5 text-[10px] text-(--nerve-on-primary)">You</span>}</h3>
        <p className="mt-0.5 text-xs text-gray-600">{m.department || roleName(m.role)}</p>
        {admin && !lead && <select aria-label={`Team lead for ${m.full_name}`} value={m.managed_by ?? ""} onChange={(e) => { const id = e.target.value || null; change((d) => ({ ...d, people: d.people.map((p) => (p.id === m.id ? { ...p, managed_by: id } : p)) }), id ? `${m.full_name} now reports to ${leads.find((l) => l.id === id)?.full_name}.` : `${m.full_name} has no team lead now.`); }} className={cx(C.input, "mt-2 !px-2 !py-1 text-xs")}><option value="">Unassigned</option>{leads.map((l) => <option key={l.id} value={l.id}>{l.full_name}</option>)}</select>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-1 pt-3">
          {sent ? <Pill tone="good"><CheckCircle2 className="h-3 w-3" /> Submitted</Pill> : away ? <Pill tone="info">On leave</Pill> : <Pill tone="bad"><XCircle className="h-3 w-3" /> Pending</Pill>}
          {admin && <span className="flex"><button type="button" onClick={onEdit} aria-label={`Edit ${m.full_name}`} className={C.icon}><Pencil className="h-3.5 w-3.5" /></button><button type="button" onClick={onRemove} aria-label={`Remove ${m.full_name}`} className={cx(C.icon, "hover:!bg-red-50 hover:!text-red-600")}><Trash2 className="h-3.5 w-3.5" /></button></span>}
        </div>
      </div>
    </article>
  );
}

function ProjectCard({ project: p, onEdit }: { project: DesignProject; onEdit: () => void }) {
  const { person, name } = useNames();
  const [open, setOpen] = useState(false);
  async function remove() {
    if (await ask(`Delete "${p.name}"? This can't be undone.`)) change((d) => ({ ...d, projects: d.projects.filter((x) => x.id !== p.id) }), "Project deleted.");
  }
  return (
    <article className={cx(C.card, "p-4 @2xl:p-5")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-gray-800">{p.name}</h3><ProjectPill status={p.status} /></div>{p.description && <p className="mt-1 text-xs text-gray-600">{p.description}</p>}<ProjectFacts project={p} /></div>
        <button type="button" onClick={onEdit} aria-label={`Edit ${p.name}`} className={C.icon}><Pencil className="h-3.5 w-3.5" /></button><button type="button" onClick={() => void remove()} aria-label={`Delete ${p.name}`} className={cx(C.icon, "hover:!bg-red-50 hover:!text-red-600")}><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 flex items-center gap-1 text-xs font-semibold text-(--bp-600) hover:underline @max-3xl:min-h-10">{open ? "Hide" : "Show"} people {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}</button>
      {open && <div className="mt-2 flex flex-wrap gap-2 border-t border-gray-100 pt-3">{p.assignments.map((a) => <span key={a.user_id} className="flex items-center gap-1.5 rounded-full bg-(--bp-50) px-2.5 py-1 text-xs text-(--bp-700)"><b className="font-medium">{name(a.user_id)}</b>{roleName(person(a.user_id)?.role ?? "user")}{a.status === "completed" && <><Check className="h-3 w-3" aria-hidden="true" /> done{a.completed_at && ` ${shortDay(a.completed_at)}`}</>}</span>)}{!p.assignments.length && <p className="text-xs text-gray-500">No members assigned.</p>}</div>}
    </article>
  );
}

export default function Team() {
  const me = useMe();
  const admin = me.role === "admin";
  const everyone = useTeam();
  const data = useData((d) => d);
  const go = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [day, setDay] = useState(today());
  const [member, setMember] = useState<Person | "new" | null>(null);
  const [removing, setRemoving] = useState<Person | null>(null);
  const [project, setProject] = useState<DesignProject | "new" | null>(null);
  const asked = params.get("tab");
  const tab: Tab = pathname !== "/design/user" && (asked === "live" || asked === "projects") ? asked : "members";
  const members = admin ? everyone : everyone.filter((p) => p.managed_by === me.id || p.id === me.id);
  const ids = new Set(members.map((m) => m.id));
  const projects = admin ? data.projects : data.projects.filter((p) => p.assigned_lead_id === me.id || p.created_by === me.id || p.assignments.some((a) => ids.has(a.user_id)));
  const leads = everyone.filter((p) => isLead(p.role));
  const sent = members.filter((m) => reportFor(data, m.id, day)?.is_locked).length;
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className={C.h1}>{admin ? "Team Management" : "My Team"}</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)">{admin ? "Design team: members and projects" : "Design team: members and daily report status"}</p></div>
        {admin && tab === "members" && <button type="button" onClick={() => setMember("new")} className={C.main}><UserPlus className="h-4 w-4" /> Add Member</button>}
        {tab === "projects" && <button type="button" onClick={() => setProject("new")} className={C.main}><Plus className="h-4 w-4" /> New Project</button>}
      </div>
      <div role="tablist" aria-label="Team" className="flex overflow-x-auto border-b border-gray-200 scrollbar-none">
        {([["members", Users, `Members (${members.length})`], ["live", Radio, "Live Reports"], ["projects", FolderKanban, `Projects (${projects.length})`]] as const).map(([id, Icon, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => go(id === "members" ? "/design/team" : `/design/team?tab=${id}`, { replace: true })} className={cx("flex min-h-10 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium @2xl:px-4", tab === id ? "border-(--bp-700) text-(--bp-700)" : "border-transparent text-gray-600 hover:text-gray-800")}><Icon className="h-4 w-4 @max-lg:hidden" />{label}</button>)}
      </div>
      {tab === "members" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3"><label className={cx(C.card, "flex items-center gap-2 px-3 py-2")}><CalendarDays className="h-4 w-4 text-(--bp-600)" /><span className="sr-only">Report date</span><input type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value || today())} className="bg-transparent text-sm text-(--bp-700) outline-hidden" /></label><Pill tone="good"><CheckCircle2 className="h-3.5 w-3.5" /> {sent} submitted</Pill><Pill tone="bad"><XCircle className="h-3.5 w-3.5" /> {members.length - sent} not submitted</Pill></div>
          {([["Team Leads", members.filter((m) => isLead(m.role))], ["Members", members.filter((m) => m.role === "user")]] as const).map(([label, list]) => !!list.length && (
            <section key={label}><h2 className="mb-3 text-[11px] font-bold uppercase tracking-widest text-(--bp-600)">{label}</h2><div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @2xl:gap-4 @5xl:grid-cols-4">{list.map((m) => <MemberCard key={m.id} person={m} day={day} leads={leads} onEdit={() => setMember(m)} onRemove={() => setRemoving(m)} />)}</div></section>
          ))}
        </div>
      )}
      {tab === "live" && <TeamLive members={members.filter((m) => m.id !== me.id)} />}
      {tab === "projects" && <div className="space-y-3">{projects.map((p) => <ProjectCard key={p.id} project={p} onEdit={() => setProject(p)} />)}{!projects.length && <p className={C.empty}>No projects yet. Choose New Project to create one.</p>}</div>}
      {member && <MemberDialog person={member === "new" ? undefined : member} onClose={() => setMember(null)} />}
      {removing && <RemoveDialog person={removing} onClose={() => setRemoving(null)} />}
      {project && <ProjectDialog project={project === "new" ? undefined : project} members={members} onClose={() => setProject(null)} />}
    </div>
  );
}
