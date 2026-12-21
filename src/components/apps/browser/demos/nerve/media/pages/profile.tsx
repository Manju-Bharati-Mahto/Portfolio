"use client";

import { useState, type ReactNode } from "react";
import { mailOf } from "@/lib/demos/nerve-media-admin";
import { addDays, daysBetween } from "@/lib/demos/dates";
import { duties, roleNames } from "@/lib/demos/nerve-media-config";
import { activeStatuses, fmt, heldBy, hoursOf, onDeliv, onProject, plural, stillOpen, teamOf, userOf } from "@/lib/demos/nerve-media";
import { Ic } from "../icons";
import { k, useM } from "../media-context";
import { Av, B, Chip, Dialog, Field, Mark, Switch } from "../ui";

const Line = ({ l, children }: { l: string; children?: ReactNode }) => <div className={k("pf-row")}><span className={k("pf-l")}>{l}</span><span className={k("pf-v")}>{children || children === 0 ? children : <span className={k("mut3")}>—</span>}</span></div>;
const Sect = ({ title, children }: { title: string; children: ReactNode }) => <div className={k("card mb4")}><div className={k("card-head ruled")}><h3>{title}</h3></div><div className={k("card-body pad")}><div className={k("pf-grid")}>{children}</div></div></div>;
/** The fields a person fills in by hand; kept while the app is open */
const about = [["about", "About Me"], ["hobbies", "Hobbies"], ["vision", "My Vision"], ["countries", "Visited Countries"], ["languages", "Languages Known"]] as const;
let kept: Record<string, Record<string, string>> = {};

export default function ProfilePage() {
  const { d, me: self, go, modal, say, path } = useM();
  // An Admin can open anyone's profile from the Team pages, but only fill in their own
  const asked = Number(new URLSearchParams(path.split("?")[1]).get("user")), me = self.role === "admin" && d.users.some((u) => u.id === asked) ? userOf(d, asked) : self, own = me.id === self.id;
  const [mine, setMine] = useState<Record<string, string>>(kept[me.id] ?? { languages: "English, Hindi" });
  const save = (x: Record<string, string>) => { kept = { ...kept, [me.id]: x }; setMine(x); say("Profile saved"); };
  const t = teamOf(d, me.id), days = daysBetween(me.joined, d.today), years = Math.floor(days / 365.25), months = Math.floor((days % 365.25) / 30.44), service = `${plural(years, "year")} ${plural(months, "month")}`;
  const boss = t && t.lead !== me.id ? userOf(d, t.lead) : null, admin = d.users.find((u) => u.role === "admin" && u.id !== me.id), role = roleNames[me.role], joined = fmt(me.joined);
  const pct = Math.round(((11 + Object.values(mine).filter(Boolean).length) / 22) * 100), code = `MC-${String(me.id).padStart(3, "0")}`;
  const person = (u: { id: number; name: string }) => <div className={k("f ac gap2")}><Av id={u.id} cls="xs" /><span>{u.name}</span></div>;
  const tabs: [string, string, string][] = [["users", "Public team page", me.role === "employee" ? "/media/performance" : `/media/team/${me.id}`], ["trend", "Performance", own ? "/media/performance" : "/media/performance?tab=team"], ["target", "KRA", "/media/kra"], ["umbrella", "Leave", "/media/leave"]];
  return (
    <div className={k("pf-wrap")}>
      <div className={k("pf-hero card")}><div className={k("pf-hero-grid")}>
        <div className={k("pf-hero-left")}><button type="button" className={k("pf-avatar-wrap is-self")} title={own ? "Change profile photo" : me.name} aria-label={own ? "Change profile photo" : me.name} disabled={!own} onClick={() => say("This demo draws its portraits, so there is no photo to upload.")}><Av id={me.id} cls="xl" />{own && <span className={k("pf-avatar-edit")}><Ic n="camera" /><span>Change photo</span></span>}</button>
          <div className={k("pf-head-id")}><h1 className={k("page-title")}>{me.name}</h1><div className={k("pf-sub")}>{me.job}</div><div className={k("pf-chips f wrap gap2 mt3")}><Chip cls="sel">{role}</Chip>{t ? <Chip><Mark of={t.icon} /> {t.name}{t.lead === me.id && " · lead"}</Chip> : <Chip cls="mut">No primary team</Chip>}<Chip>Media Department</Chip><Chip>Riverside Campus</Chip><Chip>joined {joined}</Chip>{me.duties.map((x) => <Chip key={x} cls="sel">⚑ {duties[x].name}</Chip>)}</div></div></div>
        <div className={k("pf-hero-right")}><div className={k("pf-meter")}><div className={k("pf-meter-head")}><span>Profile Filled</span><b>{pct}%</b></div><div className={k("pf-meter-track")}><div className={k("pf-meter-fill")} style={{ width: `${pct}%` }} /></div><div className={k("pf-meter-foot small mut")}>{own ? "Press Edit to add what is missing." : "Only they can fill in the rest."}</div></div>
          {own && <div className={k("pf-actions f gap2 wrap")}><B icon="sliders" onClick={() => modal(<Preferences />)}>My Preference</B><B icon="edit" onClick={() => modal(<EditAbout start={mine} save={save} />)}>Edit</B><B icon="lock" onClick={() => say("Sign-in is not part of this demo, so there is no password to change.")}>Change Password</B></div>}</div>
      </div></div>
      <div className={k("pf-tabs mb4")}><button type="button" className={k("pf-tab on")} aria-current="page"><Ic n="user" /> {own ? "My Profile" : "Profile"}</button>{tabs.filter((x) => me.role !== "employee" || x[0] !== "users").map(([icon, label, to]) => <button key={label} type="button" className={k("pf-tab")} onClick={() => go(to)}><Ic n={icon} /> {label}</button>)}</div>
      <div className={k("pf-cols")}>
        <div className={k("pf-col-main")}>
          <Sect title="Personal Information"><Line l="Staff Name">{me.name}</Line><Line l="Staff Code"><span className={k("mono")}>{code}</span></Line><Line l="Short Name">{me.name.split(" ").map((x) => x[0]).join("")}</Line><Line l="Birth Date" /><Line l="Blood Group" /><Line l="Marital Status" /><Line l="Nationality" /><Line l="Home Town" /></Sect>
          <Sect title="Contact Information"><Line l="Mobile No.">{d.admin.wa.phones[me.id]}</Line><Line l="Email (Institute)">{mailOf(me)}</Line><Line l="Intercom" /><Line l="Office / Room / Cabin">Media Block, studio floor</Line><Line l="Emergency Contact" /><Line l="Fax" /></Sect>
          <Sect title="Address Information"><Line l="Present Address" /><Line l="Permanent Address" /></Sect>
          <Sect title="Academic Information"><Line l="Highest Degree" /><Line l="Education Qualification" /><Line l="Specialization Area">{me.skills.join(", ")}</Line><Line l="Current Activities">{me.job}</Line><Line l="Additional Role">{me.duties.map((x) => duties[x].name).join(", ")}</Line></Sect>
          <Sect title="Experience Details"><Line l="Total Experience">{service}</Line><Line l="Teaching" /><Line l="Industry" /><Line l="Research" /></Sect>
          <Sect title="Financial Information"><Line l="Bank" /><Line l="Account Number" /><Line l="PAN" /><Line l="UAN" /></Sect>
          <div className={k("hint small")}>HR, address and bank fields stay empty in this demo.</div>
        </div>
        <div className={k("pf-col-side")}>
          <Sect title="Institute Information"><Line l="Institute">Riverside University</Line><Line l="Department">Media Department</Line><Line l="Functional Department">{t?.name}</Line><Line l="Designation">{me.job}</Line><Line l="Employee Type">{role}</Line><Line l="Institute Joining Date">{joined}</Line></Sect>
          <Sect title="Reporting Authority"><Line l="First">{boss ? person(boss) : me.role === "admin" ? <span className={k("mut3")}>Self-reporting (Admin)</span> : null}</Line><Line l="Second">{admin && person(admin)}</Line><Line l="Third" /><Line l="Fourth" /></Sect>
          <Sect title="Work Summary (Media Ops)"><Line l="Active projects">{d.projects.filter((p) => onProject(p, me.id) && activeStatuses.includes(p.status)).length}</Line><Line l="Open deliverables">{d.deliverables.filter((x) => onDeliv(x, me.id) && stillOpen(x)).length}</Line><Line l="Hours (last 30 days)">{hoursOf(d, me.id, addDays(d.today, -30), d.today).toFixed(1)}h</Line><Line l="Reports filed">{d.reports.filter((r) => r.user === me.id).length}</Line><Line l="KRAs set">{d.kras.filter((x) => x.user === me.id).length}</Line><Line l="Equipment held">{heldBy(d, me.id).length}</Line><Line l="Performance snapshots">12</Line></Sect>
          <Sect title="Other Details">{about.map(([key, l]) => <Line key={key} l={l}>{mine[key]}</Line>)}</Sect>
        </div>
      </div>
    </div>
  );
}
function EditAbout({ start, save }: { start: Record<string, string>; save: (x: Record<string, string>) => void }) {
  const { closeModal } = useM();
  const [f, setF] = useState(start);
  return <Dialog title="Edit my profile" sub="These lines show on your own profile only." foot={<B cls="primary" onClick={() => { save(f); closeModal(); }}>Save</B>}>{about.map(([key, l]) => <Field key={key} label={l}><input className={k("inp")} value={f[key] ?? ""} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></Field>)}</Dialog>;
}
let prefs: Record<string, boolean> = { reminders: true, reviews: true, digest: true, shoots: true };
function Preferences() {
  const { closeModal, say } = useM();
  const [f, setF] = useState(prefs);
  return <Dialog title="My Preference" sub="What Nerve tells you about." foot={<B cls="primary" onClick={() => { prefs = f; closeModal(); say("Preferences saved"); }}>Save</B>}>{[["reminders", "Daily report reminder", "At 17:30 on days a report is expected"], ["reviews", "Reviews and approvals", "When someone reviews your work"], ["shoots", "Shoot reminders", "24 hours before, with call time and kit"], ["digest", "Weekly digest", "Every Monday morning"]].map(([key, l, s]) => <div key={key} className={k("switch-row")}><div className={k("sr-txt")}><b>{l}</b><span>{s}</span></div><Switch label={l} on={f[key]} set={(on) => setF({ ...f, [key]: on })} /></div>)}</Dialog>;
}
