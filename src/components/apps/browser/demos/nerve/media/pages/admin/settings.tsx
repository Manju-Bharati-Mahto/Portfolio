"use client";

import { useState, type ReactNode } from "react";
import { roleMeta, roleModules, type AdminData } from "@/lib/demos/nerve-media-admin";
import { RoleModules } from "../../forms/people";
import { k, useM } from "../../media-context";
import { B, Card, Switch } from "../../ui";

type Form = AdminData["settings"];
const Line = ({ t, s, children }: { t: string; s?: ReactNode; children: ReactNode }) => <div className={k("switch-row")}><div className={k("sr-txt")}><b>{t}</b>{s && <span>{s}</span>}</div><div className={k("small b")} style={{ maxWidth: "52%", textAlign: "right" }}>{children}</div></div>;
/** Text and numbers wait for Save settings; switches save at once, as the real page does. */
export function Settings() {
  const { d, change, modal, go, say } = useM();
  const saved = d.admin.settings, [f, setF] = useState(saved), start = Number(d.today.slice(0, 4));
  const sw = (key: string, label: string) => <Switch on={!!saved.on[key]} label={label} set={(on) => { setF((x) => ({ ...x, on: { ...x.on, [key]: on } })); change((now) => ({ admin: { ...now.admin, settings: { ...now.admin.settings, on: { ...now.admin.settings.on, [key]: on } } } }), `${label} ${on ? "on" : "off"}`, { kind: "other", what: `switched ${label} ${on ? "on" : "off"}`, before: on ? "Off" : "On", after: on ? "On" : "Off" }); }} />;
  const box = (key: "department" | "prefix", label: string, width: number) => <input className={k(`inp ${key === "prefix" ? "mono" : ""}`)} aria-label={label} style={{ maxWidth: width, height: 32 }} maxLength={key === "prefix" ? 6 : 60} value={f[key]} onChange={(e) => setF({ ...f, [key]: key === "prefix" ? e.target.value.toUpperCase() : e.target.value })} />;
  const pick = (key: "year" | "days" | "backfill", label: string, options: string[]) => <select className={k("inp")} aria-label={label} style={{ maxWidth: 210, height: 32 }} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}>{options.map((o) => <option key={o}>{o}</option>)}</select>;
  const num = (key: "window" | "sample", label: string, unit: string, max: number) => <div className={k("f ac gap1")} style={{ justifyContent: "flex-end" }}><input className={k("inp")} type="number" aria-label={label} min={key === "window" ? 1 : 0} max={max} style={{ maxWidth: 84, height: 32, textAlign: "right" }} value={f[key]} onChange={(e) => setF({ ...f, [key]: Number(e.target.value) })} /><span className={k("small mut")}>{unit}</span></div>;
  const save = () => {
    if (!f.department.trim() || !f.prefix.trim()) return say("The department name and the code prefix cannot be empty.", true);
    const next: Form = { ...f, window: Math.min(720, Math.max(1, f.window || 1)), sample: Math.min(100, Math.max(0, f.sample || 0)), on: saved.on };
    setF(next);
    // The auto-approval rule shows the same two numbers, so it moves with them
    change((now) => ({ admin: { ...now.admin, settings: next }, rules: now.rules.map((r) => (r.key === "AUTO-13" ? { ...r, settings: [{ label: "Window", value: `${next.window}h` }, { label: "Random sample", value: `${next.sample}%` }] } : r)) }), "Settings saved", { kind: "other", what: "changed the department settings" });
  };
  return (
    <>
      <div className={k("between wrap gap2 mb4")}><div className={k("note")} style={{ flex: 1, minWidth: 260, margin: 0 }}><b>Department &amp; system settings.</b> Changes saved here update linked automations and academic year records, and are recorded in the append-only audit log. In this demo they last until you reload.</div><B cls="primary" onClick={save}>Save settings</B></div>
      <div className={k("grid g2")}>
        <Card title="Department">
          <Line t="Department name" s="Primary operating department display name">{box("department", "Department name", 210)}</Line>
          <Line t="Current academic year" s="Default academic year for new projects and reporting">{pick("year", "Current academic year", [-1, 0, 1].map((n) => `${start + n}-${String(start + n + 1).slice(2)}`))}</Line>
          <Line t="Project code prefix" s={<>New project codes start with it, for example <span className={k("nowrap")}>{f.prefix || "MC"}-{f.year.slice(2, 4)}{f.year.slice(5)}-0142</span></>}>{box("prefix", "Project code prefix", 100)}</Line>
          <Line t="Working days" s="Non-working days are left out of consistency and capacity figures">{pick("days", "Working days", ["Monday to Saturday", "Monday to Friday", "Monday to Sunday"])}</Line>
        </Card>
        <Card title="Reporting policy">
          <Line t="Exception-based review" s="Unflagged reports are approved on their own after a delay">{sw("review", "Exception-based review")}</Line>
          <Line t="Auto-approve window" s="How long an unflagged report waits (hours)">{num("window", "Auto-approve window", "hours", 720)}</Line>
          <Line t="Random sample rate" s="Keeps the audit honest without reviewing everything. Synced with Report flag rules (AUTO-13)">{num("sample", "Random sample rate", "%", 100)}</Line>
          <Line t="Backfill window" s="After it, a Team Lead unlocks the report">{pick("backfill", "Backfill window", ["Until 23:59 the next day", "Same day only", "Within 48 hours", "Within 7 days"])}</Line>
          <Line t="Employee projects need approval" s="A project an Employee creates waits for a Team Lead or Admin">{sw("approval", "Employee projects need approval")}</Line>
          <Line t="Progress before and after on tasks" s="Optional, and a secondary signal only">{sw("progress", "Progress before and after on tasks")}</Line>
        </Card>
        <Card title="Integrations">
          <Line t="Nerve SSO" s="Source of truth for identity. Media Ops never manages passwords">{sw("sso", "Nerve SSO")}</Line>
          <Line t="Google Drive link validation" s="Read-only access to file details (synced with AUTO-5)">{sw("links", "Google Drive link validation")}</Line>
          <Line t="Google Drive folder provisioning" s="Automated project folder creation on Drive">{sw("folders", "Google Drive folder provisioning")}</Line>
          <Line t="ICS calendar feeds" s="A private, read-only feed per person">{sw("ics", "ICS calendar feeds")}</Line>
          <Line t="Monthly leadership email" s="Sent on the 1st of each month at 02:00 (synced with AUTO-11)">{sw("email", "Monthly leadership email")}</Line>
          <Line t="WhatsApp" s="Forms the crew fill in, and messages to them"><button type="button" className={k("sec-link")} onClick={() => go("/media/admin/whatsapp")}>Open WhatsApp</button></Line>
        </Card>
        <Card title="Default module access by role">
          <p className={k("small mut mb3")}>Configure which sidebar modules each role group receives by default when no per-person override is set.</p>
          {(["team_lead", "coordinator", "employee", "smc_member", "creator"] as const).map((r) => { const own = d.admin.defaults[r]; return <div key={r} className={k("switch-row")}><div className={k("sr-txt")}><b>{roleMeta[r].p}</b><span>{own ? `Custom default (${own.length} modules)` : `Role default (${roleModules(r).length} modules)`}</span></div><B cls="xs" onClick={() => modal(<RoleModules role={r} />, "wide")}>⚿ Configure</B></div>; })}
        </Card>
      </div>
    </>
  );
}
