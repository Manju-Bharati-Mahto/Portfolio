"use client";

import { useEffect, useRef } from "react";
import { k, useM } from "../../media-context";
import { B, Denied } from "../../ui";
import { Audit, Automations } from "./audit";
import { Inspection } from "./inspection";
import { Lists } from "./lists";
import { Settings } from "./settings";
import { Permissions, Users } from "./users";
import { WhatsApp } from "./whatsapp";

const sections = [["lookups", "Lookups & categories", "⚙"], ["types", "Deliverable types", "◆"], ["templates", "Project templates", "▤"], ["automations", "Automation rules", "⚡"], ["inspection", "Inspection policy", "◷"], ["users", "Users, roles & duties", "⚇"], ["permissions", "Permission matrix", "⛨"], ["audit", "Audit logs", "⛨"], ["whatsapp", "WhatsApp", "✆"], ["settings", "Settings", "◧"]] as const;
export default function AdminPages({ path }: { path: string }) {
  const { me, go } = useM();
  const at = path.split("?")[0].split("/")[3] || "lookups", on = sections.find(([key]) => key === at)?.[0];
  const bar = useRef<HTMLDivElement>(null);
  // On a narrow window the tabs scroll sideways, so bring the open one into view
  useEffect(() => { const t = bar.current?.querySelector<HTMLElement>("[aria-selected=true]"); if (t && bar.current) bar.current.scrollLeft = t.offsetLeft - 80; }, [on]);
  if (me.role !== "admin") return <Denied>Only a Media Ops Admin can open the Admin pages.</Denied>;
  return (
    <>
      <div className={k("page-head")}><div><div className={k("crumb")}>Administration</div><h1 className={k("page-title")}>Admin</h1><div className={k("page-sub")}>Categories, types, templates and rules, editable without a deployment.</div></div></div>
      <div ref={bar} className={k("tabs")} style={{ position: "relative" }} role="tablist">{sections.map(([key, l, mark]) => <button key={key} type="button" role="tab" aria-selected={on === key} className={k(on === key ? "on" : "")} onClick={() => go(`/media/admin/${key}`)}>{mark} {l}</button>)}</div>
      {on ? { lookups: <Lists />, types: <Lists only="deliverable_types" />, templates: <Lists only="project_templates" />, automations: <Automations />, inspection: <Inspection />, users: <Users />, permissions: <Permissions />, audit: <Audit />, whatsapp: <WhatsApp />, settings: <Settings /> }[on]
        : <div className={k("empty")}><div className={k("e-ico")}>◌</div><h4>This admin screen is not available</h4><p>There is no <span className={k("mono")}>{at}</span> screen here any more.</p><B cls="primary" onClick={() => go("/media/admin")}>Back to Admin</B></div>}
    </>
  );
}
