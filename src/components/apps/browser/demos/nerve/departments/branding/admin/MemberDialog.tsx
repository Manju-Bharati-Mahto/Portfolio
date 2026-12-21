"use client";
import { type FormEvent, useState } from "react";
import { addMember, type PersonInput, updateMember } from "@/lib/demos/nerve-dept-branding";
import { type BrandRole, CAPABILITIES, OPS_CAPABILITIES, type Person } from "@/lib/demos/nerve-dept-branding-types";
import { useMe } from "../host";
import { Avatar, cx, DS, Modal } from "../parts/admin";
import { act } from "../store";

/** Adds someone to the department, or changes their details, role and permissions. */
const ROLES: [BrandRole, string, string][] = [
  ["user", "Designer", "Team"], ["sub_admin", "Team Lead", "Team"], ["task_owner", "Task Owner", "Team"], ["task_manager", "Task Manager", "Team"],
  ["brand_ops_manager", "Brand Ops Manager", "Managers (above leads)"], ["design_ops_manager", "Design Ops Manager", "Managers (above leads)"], ["inventory_manager", "Inventory Manager (Brand Operations)", "Other"],
];
const DESIGN_OPS = ["branding:view_team_dashboard", "branding:manage_categories", "branding:leave_calendar", "branding:assign_projects", "branding:view_kanban"];
const OPS = OPS_CAPABILITIES.map((c) => c.key);
const defaultsFor = (role: BrandRole) => (role === "brand_ops_manager" ? OPS : role === "design_ops_manager" ? DESIGN_OPS : []);

function Tick({ on, title, text, onToggle }: { on: boolean; title: string; text: string; onToggle: () => void }) {
  return (
    <label className={cx("flex items-start gap-3 px-3.5 py-3 rounded-[6px] border cursor-pointer transition-colors", on ? "bg-[var(--nerve-primary-soft)] border-[var(--nerve-primary-soft-border)]" : "bg-(--nv-surface) border-(--nv-border) hover:bg-(--nv-canvas)")}>
      <input type="checkbox" className="mt-0.5 w-4 h-4 shrink-0 accent-[var(--nerve-primary)]" checked={on} onChange={onToggle} />
      <span className="min-w-0"><span className="block text-[13px] font-semibold text-(--nv-ink)">{title}</span><span className="block text-[12px] text-(--nv-sub) leading-snug mt-0.5">{text}</span></span>
    </label>
  );
}

export function MemberDialog({ member, onClose }: { member?: Person; onClose: () => void }) {
  const { admin } = useMe();
  const [form, setForm] = useState<PersonInput>(() => member ? { full_name: member.full_name, email: member.email, department: member.department, role: member.role, capabilities: member.capabilities } : { full_name: "", email: "", department: "", role: "user", capabilities: [] });
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const set = (patch: Partial<PersonInput>) => setForm((f) => ({ ...f, ...patch }));
  const toggle = (key: string) => set({ capabilities: form.capabilities.includes(key) ? form.capabilities.filter((k) => k !== key) : [...form.capabilities, key] });
  const allOps = OPS.every((k) => form.capabilities.includes(k));
  function save(e: FormEvent) {
    e.preventDefault();
    if (!member && password.length < 6) return setErr("Give them a first password of at least 6 characters.");
    if (member && password && password.length < 6) return setErr("A new password needs at least 6 characters.");
    setErr("");
    if (act((d, now) => (member ? updateMember(d, member.id, form) : addMember(d, form, null, now)), member ? `${form.full_name.trim()} updated.` : `${form.full_name.trim()} added to the branding team.`)) onClose();
  }
  return (
    <Modal title={member ? "Edit Member" : "Add Team Member"} onClose={onClose} size="md"
      footer={<><button type="button" onClick={onClose} className={cx(DS.btn, DS.btnSecondary)}>Cancel</button><button type="submit" form="member-form" className={cx(DS.btn, DS.btnPrimary)}>{member ? "Save Changes" : "Add Member"}</button></>}>
      <div className="flex items-center gap-4 pb-5 mb-5 border-b border-(--nv-border)">
        <Avatar name={form.full_name} email={form.email} size="xl" />
        <div className="min-w-0">
          <p className="text-base font-semibold text-(--nv-ink) truncate">{form.full_name.trim() || (member ? "Unnamed" : "New member")}</p>
          <p className="text-sm text-(--nv-sub) truncate">{form.email.trim() || "Email address"}</p>
          <p className="text-[12px] text-(--nv-sub) mt-1">{member ? "Branding team" : "Joins the branding team"}</p>
        </div>
      </div>
      <form id="member-form" onSubmit={save} noValidate className="space-y-4">
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <label className="block"><span className={DS.label}>Full name *</span><input className={DS.input} value={form.full_name} onChange={(e) => set({ full_name: e.target.value })} placeholder="For example, Riya Shah" autoFocus /></label>
          <label className="block"><span className={DS.label}>Department</span><input className={DS.input} value={form.department} onChange={(e) => set({ department: e.target.value })} placeholder="Design" /></label>
        </div>
        <label className="block"><span className={DS.label}>Email *</span><input type="email" className={DS.input} value={form.email} onChange={(e) => set({ email: e.target.value })} placeholder="name@nerve.demo" /></label>
        <label className="block"><span className={DS.label}>{member ? "New password (leave blank to keep)" : "First password *"}</span>
          <input type="password" autoComplete="new-password" className={DS.input} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={member ? "Leave blank to keep the current one" : "At least 6 characters"} />
          <span className={DS.hint}>This demo checks it but does not keep it; the sign-ins stay as they are.</span></label>
        <label className="block"><span className={DS.label}>Role *</span>
          <select className={DS.select} value={form.role} onChange={(e) => { const role = e.target.value as BrandRole; set({ role, capabilities: [...new Set([...form.capabilities, ...defaultsFor(role)])] }); }}>
            {["Team", "Managers (above leads)", "Other"].map((g) => <optgroup key={g} label={g}>{ROLES.filter((r) => r[2] === g).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</optgroup>)}
          </select></label>
        {admin && (
          <div className="pt-1 space-y-5">
            <div>
              <p className={DS.eyebrow}>Extra permissions</p>
              <p className={cx(DS.hint, "mb-3")}>Open single admin pages to this person without making them an admin. Each one adds a link to their sidebar.</p>
              <div className="space-y-2">{CAPABILITIES.map((c) => <Tick key={c.key} on={form.capabilities.includes(c.key)} title={c.label} text={c.description} onToggle={() => toggle(c.key)} />)}</div>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className={DS.eyebrow}>Brand Operations tabs</p>
                <button type="button" onClick={() => set({ capabilities: allOps ? form.capabilities.filter((k) => !OPS.includes(k)) : [...new Set([...form.capabilities, ...OPS])] })} className={cx(DS.link, "text-[12px] h-8")}>{allOps ? "Clear all" : "Select all"}</button>
              </div>
              <p className={cx(DS.hint, "mb-3")}>The Brand Operations pages this person sees. An inventory manager with none ticked can sign in but has nothing to open.</p>
              <div className="space-y-2">{OPS_CAPABILITIES.map((c) => <Tick key={c.key} on={form.capabilities.includes(c.key)} title={c.label} text={c.description} onToggle={() => toggle(c.key)} />)}</div>
            </div>
          </div>
        )}
        {err && <p role="alert" className="text-[12px] font-semibold text-(--nv-dc2626)">{err}</p>}
      </form>
    </Modal>
  );
}
