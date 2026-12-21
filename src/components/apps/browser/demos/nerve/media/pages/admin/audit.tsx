"use client";

import { useState } from "react";
import { fmt, projectOf, userOf } from "@/lib/demos/nerve-media";
import { roleNames } from "@/lib/demos/nerve-media-config";
import type { Log, Rule } from "@/lib/demos/nerve-media-types";
import { ExportForm } from "../../forms";
import { k, useM } from "../../media-context";
import { Av, B, Card, Chip, Dialog, Field, Switch, TableWrap } from "../../ui";

const kinds: Record<Log["kind"], string> = { approve: "review.approved", upload: "deliverable.submitted", checkout: "equipment.transaction", report: "report.submitted", complete: "deliverable.delivered", create: "record.created", status: "project.status_changed", damage: "equipment.damage_reported", other: "record.updated" };
const entity = (l: Log) => (l.kind === "checkout" || l.kind === "damage" ? "equipment" : l.kind === "report" ? "daily_report" : l.kind === "upload" || l.kind === "approve" || l.kind === "complete" ? "deliverable" : l.project ? "project" : "settings");
export function Audit() {
  const { d, modal } = useM();
  const [f, setF] = useState({ actor: "", action: "", entity: "" });
  const rows = d.log.filter((l) => (!f.actor || l.user === Number(f.actor)) && (!f.action || kinds[l.kind] === f.action) && (!f.entity || entity(l) === f.entity)), uses = <T,>(list: T[]) => [...new Set(list)];
  return (
    <>
      <div className={k("note mb4")}><b>Append-only.</b> Audit entries are never edited or deleted, and are kept for at least 3 years. Exports of personal data are audited too.</div>
      <Card cls="mb4" body="tight"><div className={k("f wrap gap2 ac")}>
        <select className={k("inp")} style={{ maxWidth: 200 }} aria-label="Actor" value={f.actor} onChange={(e) => setF({ ...f, actor: e.target.value })}><option value="">All actors</option>{d.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
        <select className={k("inp")} style={{ maxWidth: 220 }} aria-label="Action" value={f.action} onChange={(e) => setF({ ...f, action: e.target.value })}><option value="">All actions</option>{uses(d.log.map((l) => kinds[l.kind])).map((x) => <option key={x}>{x}</option>)}</select>
        <select className={k("inp")} style={{ maxWidth: 200 }} aria-label="Entity" value={f.entity} onChange={(e) => setF({ ...f, entity: e.target.value })}><option value="">All entities</option>{uses(d.log.map(entity)).map((x) => <option key={x}>{x}</option>)}</select>
        <span className={k("ml-auto small mut3")}>{rows.length} entries</span><B cls="sm" icon="download" onClick={() => modal(<ExportForm what="the audit log" rows={rows.length} />)}>Export CSV</B>
      </div></Card>
      <Card body="flush" foot="Audited actions: report submit/edit/unlock · approvals (report, deliverable, project, leave) · equipment transactions · project create/status/assignment · role and team changes · category/config changes · logins from Nerve SSO events · data exports.">
        <TableWrap label="Audit log" head={<><th>When</th><th>Actor</th><th>Role</th><th>Action</th><th>Entity</th><th>Before → after</th><th>Device</th></>}>
          {rows.map((l) => { const u = userOf(d, l.user); return <tr key={l.id}><td className={k("small mono nowrap")}>{fmt(l.date)}, {l.time}</td><td><div className={k("f ac gap2")}><Av id={l.user} cls="xs" /><span className={k("small")}>{u.name}</span></div></td><td><Chip>{roleNames[u.role]}</Chip></td><td className={k("mono small")}>{kinds[l.kind]}</td><td className={k("small")} style={{ minWidth: 200 }}>{entity(l)} <span className={k("mut3")}>#{l.project ?? l.id}</span><div className={k("t-sub")}>{l.what}{l.project ? ` · ${projectOf(d, l.project)?.name ?? ""}` : ""}</div></td><td>{l.before || l.after ? <div className={k("diff")}>{l.before && <div className={k("dl a")}>− {l.before}</div>}{l.after && <div className={k("dl b")}>+ {l.after}</div>}</div> : <span className={k("mut3")}>—</span>}</td><td className={k("xsmall mut3")}>{l.user % 3 ? "Web app" : "Phone app"}</td></tr>; })}
          {!rows.length && <tr><td colSpan={7} className={k("tbl-empty")}>No entry matches these filters.</td></tr>}
        </TableWrap>
      </Card>
    </>
  );
}
export function Automations() {
  const { d, modal, change } = useM();
  return (
    <>
      <div className={k("note mb4")}>These rules run automatically. Thresholds, times and escalation can be changed here and take effect straight away.</div>
      <Card title="Rules" body="flush" actions={<Chip>{d.rules.filter((r) => r.on).length} of {d.rules.length} enabled</Chip>} foot={<>Every config change is audited (see the audit log: <span className={k("mono")}>record.updated</span>). Nothing is sent in this demo.</>}>
        {d.rules.map((r) => (
          <div key={r.id} style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
            <div className={k("between mb2")}><div className={k("f ac gap2 wrap")}><span className={k("rule-key")}>{r.key}</span><b>{r.name}</b><Chip>{r.fires} fires / 30d</Chip></div><Switch on={r.on} label={r.name} set={(on) => change((now) => ({ rules: now.rules.map((x) => (x.id === r.id ? { ...x, on } : x)) }), `${r.key} ${on ? "enabled" : "disabled"}`, { kind: "other", what: `${on ? "enabled" : "disabled"} ${r.key}`, before: on ? "Off" : "On", after: on ? "On" : "Off" })} /></div>
            <div className={k("grid g2")} style={{ gap: 8 }}><div><div className={k("xsmall mut3 b")}>TRIGGER</div><div className={k("small")}>{r.trigger}</div></div><div><div className={k("xsmall mut3 b")}>ACTION &amp; ESCALATION</div><div className={k("small")}>{r.action}</div></div></div>
            <div className={k("f wrap gap2 mt2")}>{r.settings.map((s) => <button key={s.label} type="button" className={k("chip rule-cfg")} onClick={() => modal(<RuleForm rule={r} />)}><span className={k("mono")}>{s.label}</span>: <b>{s.value}</b> ✎</button>)}</div>
          </div>
        ))}
      </Card>
    </>
  );
}
function RuleForm({ rule }: { rule: Rule }) {
  const { change, closeModal } = useM();
  const [values, setValues] = useState(rule.settings.map((s) => s.value)), show = (list: string[]) => rule.settings.map((s, i) => `${s.label}: ${list[i]}`).join(", ");
  const save = () => { closeModal(); change((now) => ({ rules: now.rules.map((r) => (r.id === rule.id ? { ...r, settings: r.settings.map((s, i) => ({ ...s, value: values[i].trim() || s.value })) } : r)) }), `${rule.key} saved`, { kind: "other", what: `changed the settings of ${rule.key}`, before: show(rule.settings.map((s) => s.value)), after: show(values) }); };
  return (
    <Dialog title={`${rule.key} — ${rule.name}`} sub="Thresholds, times and escalation chains are data, not code." foot={<B cls="primary" onClick={save}>Save</B>}>
      {rule.settings.map((s, i) => <Field key={s.label} label={s.label}><input className={k("inp")} value={values[i]} onChange={(e) => setValues(values.map((v, x) => (x === i ? e.target.value : v)))} /></Field>)}
      <div className={k("note")}>Every change is written to the audit log with its values before and after.</div>
    </Dialog>
  );
}
