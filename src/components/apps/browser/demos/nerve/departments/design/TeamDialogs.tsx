"use client";
import { useState } from "react";
import { CAPABILITIES, addProject, editProject, removePerson, type DesignProject, type Person, type Role } from "@/lib/demos/nerve-dept-design";
import { today, uid } from "../../../session";
import { say } from "../../main/store";
import { C, Dialog, Field, PeoplePicker, useData, useMe } from "./bits";
import { change } from "./store";

/** The two people the demo's visitors sign in as */
const LOGINS = ["arjun", "zoya"];
const ROLES: [Role, string][] = [["user", "Designer"], ["sub_admin", "Team Lead"], ["task_owner", "Task Owner"], ["task_manager", "Task Manager"]];

export function MemberDialog({ person, onClose }: { person?: Person; onClose: () => void }) {
  const people = useData((d) => d.people);
  const [f, setF] = useState({ full_name: person?.full_name ?? "", department: person?.department ?? "", email: person?.email ?? "", password: "", role: person?.role ?? ("user" as Role), capabilities: person?.capabilities ?? [] });
  const [problem, setProblem] = useState("");
  const login = !!person && LOGINS.includes(person.id);
  function save() {
    const email = f.email.trim().toLowerCase();
    const wrong = !f.full_name.trim() ? "Name is required." : !email ? "Email is required." : !/^\S+@\S+\.\S+$/.test(email) ? "That email address doesn't look right." : people.some((p) => p.id !== person?.id && p.email === email) ? "Someone already uses that email address."
      : !person && !f.password ? "Password is required." : f.password && f.password.length < 6 ? "The password needs at least 6 characters." : "";
    if (wrong) return setProblem(wrong);
    const fields = { full_name: f.full_name.trim(), department: f.department.trim(), email, role: f.role, capabilities: f.capabilities };
    change((d) => ({
      ...d,
      people: person ? d.people.map((p) => (p.id === person.id ? { ...p, ...fields } : p)) : [...d.people, { ...fields, id: uid(), phone: "", managed_by: null, joined: today(), avatar_url: null }],
    }), person ? "Member updated." : `${fields.full_name} joined the team.`);
    onClose();
  }
  return (
    <Dialog title={person ? "Edit Member" : "Add Team Member"} width="max-w-md" onClose={onClose} footer={<><button type="button" onClick={onClose} className={C.plain}>Cancel</button><button type="button" onClick={save} className={C.main}>{person ? "Save Changes" : "Add Member"}</button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 @md:grid-cols-2"><Field label="Full name *"><input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} className={C.input} /></Field><Field label="Department"><input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} placeholder="Visual Design" className={C.input} /></Field></div>
        <Field label="Email *"><input type="email" value={f.email} disabled={login} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="name@nerve.demo" className={C.input} /></Field>
        <div><Field label={person ? "New password (leave blank to keep)" : "Password *"}><input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="At least 6 characters" className={C.input} /></Field><p className="mt-1 text-[11px] text-gray-500">The demo never stores this. {login ? "This account keeps its demo email and password." : "Only the demo accounts on the sign-in page can sign in."}</p></div>
        <Field label="Role *"><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })} className={C.input}>{ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Field>
        <fieldset><legend className={C.label}>Extra capabilities</legend><p className="mb-2 text-[11px] text-gray-500">Opens single admin pages without making someone an admin. Each one adds a link to their sidebar.</p>
          <div className="space-y-1.5">{Object.entries(CAPABILITIES).map(([key, c]) => <label key={key} className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-gray-200 px-3 py-2 hover:bg-gray-50"><input type="checkbox" checked={f.capabilities.includes(key)} onChange={() => setF({ ...f, capabilities: f.capabilities.includes(key) ? f.capabilities.filter((k) => k !== key) : [...f.capabilities, key] })} className="mt-0.5 h-4 w-4 shrink-0 accent-(--dz-fill)" /><span><span className="block text-xs font-semibold text-gray-800">{c.label}</span><span className="block text-[11px] text-gray-600">{c.description}</span></span></label>)}</div>
        </fieldset>
        {problem && <p role="alert" className="text-xs font-medium text-red-600">{problem}</p>}
      </div>
    </Dialog>
  );
}

export function RemoveDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const [sure, setSure] = useState(false);
  const login = LOGINS.includes(person.id);
  function remove() { change((d) => removePerson(d, person.id), `${person.full_name} was removed from the team.`); onClose(); }
  return (
    <Dialog title="Remove Member" width="max-w-sm" onClose={onClose} footer={<><button type="button" onClick={onClose} className={C.plain}>{login ? "Close" : "Cancel"}</button>{!login && <button type="button" onClick={sure ? remove : () => setSure(true)} className={C.danger}>{sure ? "Yes, Delete" : "Remove"}</button>}</>}>
      {login ? <p className="text-sm text-gray-700">{person.full_name} is one of the demo&apos;s sign-in accounts, so this profile can&apos;t be removed here.</p>
        : sure ? <p role="alert" className="text-sm font-medium text-red-600">Are you sure? This deletes the account with its reports, leave and scores.</p>
        : <p className="text-sm text-gray-700">Remove <strong>{person.full_name}</strong> from the design team? This can&apos;t be undone.</p>}
    </Dialog>
  );
}

export function ProjectDialog({ project, members, onClose }: { project?: DesignProject; members: Person[]; onClose: () => void }) {
  const me = useMe();
  const [f, setF] = useState({ name: project?.name ?? "", description: project?.description ?? "", deadline: project?.deadline ?? "", status: project?.status ?? ("active" as DesignProject["status"]), who: project?.assignments.map((a) => a.user_id) ?? [] });
  function save() {
    if (!f.name.trim()) return say("Project name is required.", true);
    if (project) change((d) => editProject(d, project.id, { name: f.name, description: f.description, deadline: f.deadline || null, status: f.status, assignees: f.who }, today()), "Project updated.");
    else change((d) => addProject(d, { name: f.name, description: f.description, deadline: f.deadline, type_of_work: "", sub_category: "", specific_work: "", assignees: f.who, by: me.id }, today(), uid), "Project created.");
    onClose();
  }
  return (
    <Dialog title={project ? "Edit Project" : "New Project"} width="max-w-lg" onClose={onClose} footer={<><button type="button" onClick={onClose} className={C.plain}>Cancel</button><button type="button" onClick={save} className={C.main}>{project ? "Save Changes" : "Create Project"}</button></>}>
      <div className="space-y-4">
        <Field label="Project name *"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Annual brochure design" className={C.input} /></Field>
        <Field label="Description"><textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={C.input} /></Field>
        <div className="grid grid-cols-1 gap-3 @md:grid-cols-2"><Field label="Deadline"><input type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} className={C.input} /></Field>{project && <Field label="Status"><select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as DesignProject["status"] })} className={C.input}><option value="active">Active</option><option value="on_hold">On Hold</option><option value="completed">Completed</option></select></Field>}</div>
        <PeoplePicker people={members} value={f.who} onChange={(who) => setF({ ...f, who })} label="Assign members" none="Select members…" />
      </div>
    </Dialog>
  );
}
