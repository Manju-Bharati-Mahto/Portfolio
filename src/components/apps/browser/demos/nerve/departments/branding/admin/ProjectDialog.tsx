"use client";
import { type FormEvent, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { addProject, isLead, roleName, updateProject } from "@/lib/demos/nerve-dept-branding";
import { type BrandingProject, type Person } from "@/lib/demos/nerve-dept-branding-types";
import { useMe } from "../host";
import { Avatar, cx, DS, EmptyState, Modal } from "../parts/admin";
import { act } from "../store";

/** Starts a project or changes one: name, dates, status and who works on it. */
export function ProjectDialog({ project, people, onClose }: { project?: BrandingProject; people: Person[]; onClose: () => void }) {
  const { me } = useMe();
  const [form, setForm] = useState({ name: project?.name ?? "", description: project?.description ?? "", deadline: project?.deadline ?? "", status: project?.status ?? ("active" as BrandingProject["status"]), assigned_user_ids: project?.assigned_user_ids ?? [] });
  const [open, setOpen] = useState(false);
  const toggle = (id: string) => setForm((f) => ({ ...f, assigned_user_ids: f.assigned_user_ids.includes(id) ? f.assigned_user_ids.filter((x) => x !== id) : [...f.assigned_user_ids, id] }));
  const names = people.filter((m) => form.assigned_user_ids.includes(m.id)).map((m) => m.full_name);
  function save(e: FormEvent) {
    e.preventDefault();
    const ok = act((d, now) => (project ? updateProject(d, project.id, form, me.id, now) : addProject(d, { ...form, assigned_lead_id: isLead(me) ? me.id : null }, me.id, now)), project ? "Project saved." : `${form.name.trim()} created.`);
    if (ok) onClose();
  }
  return (
    <Modal title={project ? "Edit Project" : "New Project"} onClose={onClose} size="lg"
      footer={<><button type="button" onClick={onClose} className={cx(DS.btn, DS.btnSecondary)}>Cancel</button><button type="submit" form="project-form" className={cx(DS.btn, DS.btnPrimary)}>{project ? "Save Changes" : "Create Project"}</button></>}>
      <form id="project-form" onSubmit={save} noValidate className="space-y-4">
        <label className="block"><span className={DS.label}>Project name *</span><input autoFocus className={DS.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="For example, Annual report layout" /></label>
        <label className="block"><span className={DS.label}>Description</span><textarea rows={3} className={cx(DS.textarea, "!resize-none")} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="What the project is for" /></label>
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <label className="block"><span className={DS.label}>Deadline</span><input type="date" className={DS.input} value={form.deadline} onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))} /></label>
          <label className="block"><span className={DS.label}>Status</span>
            <select className={DS.select} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as BrandingProject["status"] }))}><option value="active">Active</option><option value="on_hold">On hold</option><option value="completed">Completed</option></select></label>
        </div>
        <div>
          <span className={DS.label}>Assign members</span>
          <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cx(DS.input, "text-left flex justify-between items-center gap-2 cursor-pointer")}>
            <span className={cx("truncate", names.length ? "text-(--nv-ink)" : "text-(--nv-faint)")}>{names.length ? names.slice(0, 3).join(", ") + (names.length > 3 ? ` and ${names.length - 3} more` : "") : "Select members…"}</span>
            {open ? <ChevronUp className="w-4 h-4 shrink-0 text-(--nv-faint)" /> : <ChevronDown className="w-4 h-4 shrink-0 text-(--nv-faint)" />}
          </button>
          {open && (
            <div className="border border-(--nv-border) rounded-[6px] mt-2 max-h-52 overflow-y-auto bg-(--nv-surface) divide-y divide-(--nv-border)">
              {!people.length && <EmptyState compact title="No team members yet." />}
              {people.map((m) => (
                <label key={m.id} className={cx("flex items-center gap-3 px-3.5 min-h-11 cursor-pointer", form.assigned_user_ids.includes(m.id) ? "bg-[var(--nerve-primary-soft)]" : "hover:bg-(--nv-canvas)")}>
                  <input type="checkbox" checked={form.assigned_user_ids.includes(m.id)} onChange={() => toggle(m.id)} className="w-4 h-4 accent-[var(--nerve-primary)]" />
                  <Avatar url={m.avatar_url} name={m.full_name} size="xs" />
                  <span className="text-sm font-semibold truncate text-(--nv-ink)">{m.full_name}</span>
                  <span className="ml-auto text-[11px] font-semibold text-(--nv-sub) shrink-0">{roleName(m.role)}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
